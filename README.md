# Calorcio 🔥

Cotizador de sistemas de calefacción (losa radiante o radiadores, con bomba de calor o caldera, y ACS opcional). Se sube el plano en PDF, la IA identifica los ambientes y sectores, el sistema dimensiona la instalación siguiendo el **procedimiento de trabajo** (`content/procedimiento.md`, visible en la app como **Procedimiento**), arma el presupuesto con los precios del catálogo y genera el PDF y el mail.

## Cómo funciona: 5 pasos, cada uno con su guía "Cómo se hace"

1. **Plano**: se sube el PDF. pdf.js genera las miniaturas, saca el texto y arma imágenes de las hojas elegidas.
2. **Ambientes** (§2): cada hoja se sube a OpenAI (`/api/upload`). `gpt-5.5` devuelve ambientes, m², perímetro, uso, sector térmico, colector y distancia estimada, más colectores propuestos con su ubicación (§3.5). Todo es editable.
3. **Diseño** (§3–§6): `lib/calc.ts` → `calcularDiseno` calcula circuitos de losa (caño = superficie ÷ separación + ida y vuelta, 80–100 m por circuito) o radiadores (secciones = potencia ÷ W por sección, divididos si pasan de 12), colectores, termostatos, potencia y el generador y acumulador más chicos que alcanzan.
4. **Presupuesto** (§7–§8): `generarMateriales` aplica las reglas (con su condición: solo losa, solo radiadores, etc.) y suma los equipos elegidos. Se agrupa por categoría: sistema, generador, ACS, complementarios, mano de obra y servicios.
5. **Revisión** (§9–§10): checklist de los puntos de verificación (los automáticos se tildan solos), PDF del presupuesto con resumen técnico, y mail.

La IA solo lee el plano; las cantidades las calcula código determinístico y cada línea explica su cuenta.

## Dónde se carga cada cosa cuando tengamos la info real

| Qué | Dónde |
|---|---|
| Directrices de cálculo (reglas, parámetros) | En la app: **Directrices**. Valores iniciales en `lib/defaults.ts` |
| Procedimiento (manual) | `content/procedimiento.md` |
| Criterios propios para la IA | En la app: **Directrices → Criterios propios**. Prompt base (procedimiento §2 y §3.5) en `lib/prompt.ts` |
| Datos técnicos de equipos (W por sección, kW, litros) | En la app: **Catálogo → editar ítem → Tipo de equipo** |
| Catálogo y precios | En la app: **Catálogo** (se puede importar desde Excel). Valores iniciales en `lib/defaults.ts` |
| Actualización automática desde las webs | `app/api/prices/sync/route.ts`: un adaptador por distribuidor |
| Formato del PDF | `components/report/QuoteDocument.tsx` |
| Texto del mail, datos de la empresa, condiciones | En la app: **Ajustes** |

## Desarrollo local

```bash
npm install
cp .env.example .env.local   # y completar OPENAI_API_KEY
npm run dev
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
