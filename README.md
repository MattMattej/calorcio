# Calorcio 🔥

Cotizador de sistemas de calefacción (losa radiante o radiadores, con bomba de calor o caldera, y ACS opcional). Se sube el plano en PDF, la IA identifica los ambientes y sectores, el sistema dimensiona la instalación siguiendo el **procedimiento de trabajo** (`content/procedimiento.md`, visible en la app como **Procedimiento**), arma el presupuesto con los precios del catálogo y genera el PDF y el mail.

## Cómo funciona: 5 pasos, cada uno con su guía "Cómo se hace"

1. **Plano**: se suben uno o varios PDF (ej: planta baja y planta alta en archivos separados); se toman como una sola obra. pdf.js genera las miniaturas, saca el texto y arma imágenes de las hojas elegidas.
2. **Ambientes** (§2): cada hoja se sube a OpenAI (`/api/upload`). `gpt-5.5` devuelve ambientes, m², perímetro, uso, sector térmico, colector y distancia estimada, más colectores propuestos con su ubicación (§3.5). Todo es editable.
3. **Diseño** (§3–§6): `lib/calc.ts` → `calcularDiseno` calcula circuitos de losa (caño = superficie ÷ separación + ida y vuelta, 80–100 m por circuito) o radiadores (secciones = potencia ÷ W por sección, divididos si pasan de 12), colectores físicos por vías, termostatos, potencia y los equipos que alcanzan. Una obra puede ser **mixta** (losa en una planta, radiadores en otra, con una bomba por sistema).
4. **Presupuesto** (§7–§8): `generarMateriales` aplica las reglas y suma los equipos. Después `generarTrabajos` arma los **precios de los trabajos** como en los presupuestos de la empresa: costo de materiales × (1 + margen) + mano de obra, redondeado. Las alternativas (monofásica / trifásica, ACS sin o con anillo) y los opcionales (sectorización, espuma) se calculan rearmando el diseño con esa variante.
5. **Revisión** (§9–§10): checklist, textos del presupuesto (`lib/textos.ts`, editables) y PDF con el formato de la empresa: membrete, textos por sistema, precios en USD + IVA con el importe en letras, plazo, forma de pago y notas. Anexos técnico y de materiales opcionales.

La IA solo lee el plano; las cantidades las calcula código determinístico y cada línea explica su cuenta.

## Dónde se carga cada cosa cuando tengamos la info real

| Qué | Dónde |
|---|---|
| Directrices de cálculo (reglas, parámetros) | En la app: **Directrices**. Valores iniciales en `lib/defaults.ts` |
| Procedimiento (manual) | `content/procedimiento.md` |
| Criterios propios para la IA | En la app: **Directrices → Criterios propios**. Prompt base (procedimiento §2 y §3.5) en `lib/prompt.ts` |
| Datos técnicos de equipos (W por sección, kW, litros) | En la app: **Catálogo → editar ítem → Tipo de equipo** |
| Catálogo (productos reales y su código en cada distribuidor) | `lib/catalogo-base.ts`. En la app: **Catálogo** |
| Precios iniciales | `lib/precios-iniciales.json`, generado con `npm run precios` + `npm run catalogo` |
| Actualización desde las webs | Botón **Actualizar precios** del Catálogo → `app/api/prices/sync/route.ts` → lectores en `lib/distribuidores.ts` |
| Margen, redondeo, notas y forma de pago | En la app: **Ajustes** |
| Formato del PDF | `components/report/QuoteDocument.tsx` |
| Texto del mail, datos de la empresa, condiciones | En la app: **Ajustes** |

## Desarrollo local

```bash
npm install
cp .env.example .env.local   # y completar OPENAI_API_KEY
npm run dev
```

## Precios de los distribuidores

- **Climatización Integral** (climatizacion.com.uy): WooCommerce; se lee la Store API pública (productos y variantes).
- **CIR** (tienda.circalefaccion.com): se lee el HTML de cada categoría.

```bash
npm run precios      # baja las dos tiendas completas a data/distribuidores/*.json (~40 s cada una)
npm run catalogo     # cruza esos precios con lib/catalogo-base.ts y escribe lib/precios-iniciales.json
```

## Deploy en Vercel

1. Importar el repo en Vercel (framework Next.js, sin cambiar nada).
2. En **Settings → Environment Variables**:
   - `OPENAI_API_KEY`: obligatoria.
   - `APP_PASSWORD`: **obligatoria en producción**. Sin ella, cualquiera que tenga el link puede usar la app y gastar crédito de OpenAI.
   - `OPENAI_MODEL` (opcional, por defecto `gpt-5.5`).
3. Opcional, para que el celular y la compu compartan los mismos datos: **Storage → Upstash Redis** (Marketplace), conectado al proyecto. Vercel agrega `KV_REST_API_URL` y `KV_REST_API_TOKEN` solas. Sin esto, cada dispositivo guarda sus datos localmente (hay respaldo/restauración en Ajustes).

## Stack

Next.js 16 (App Router) · React 19 · Tailwind 4 · Zustand · pdf.js · @react-pdf/renderer · OpenAI Responses API.
