# Calorcio 🔥

Cotizador de sistemas de calefacción (losa radiante): se sube el plano en PDF, la IA mide los ambientes, un motor de reglas calcula los materiales con los precios del catálogo, y sale el reporte en PDF listo para mandar por mail.

## Cómo funciona

1. **Plano**: se sube el PDF. Se procesa en el navegador con pdf.js, que genera las miniaturas, saca el texto de cotas y superficies, y arma imágenes de las hojas elegidas.
2. **Ambientes**: cada hoja se sube a OpenAI (`/api/upload`, una por request, para no pasar el límite de 4,5 MB de Vercel). `gpt-5.5` devuelve un JSON estructurado (`/api/analyze`) con ambientes, m², perímetros, elementos detectados, advertencias y preguntas. Todo es editable, y se le pueden pedir correcciones a la IA.
3. **Cotización**: los materiales **no los calcula la IA**. Los calcula `lib/calc.ts` con las reglas editables (en la sección Directrices) y los precios del catálogo. Después se ajustan cantidades, precios y descuentos de esa obra, y se carga la mano de obra.
4. **Reporte**: el PDF se genera con `@react-pdf/renderer` en el navegador, junto con el mail armado desde una plantilla. En el celular se puede compartir directo a WhatsApp o Gmail.

## Dónde se carga cada cosa cuando tengamos la info real

| Qué | Dónde |
|---|---|
| Directrices de cálculo (reglas, parámetros) | En la app: **Directrices**. Valores iniciales en `lib/defaults.ts` |
| Instrucciones para la IA | En la app: **Directrices → Instrucciones para la IA**. Prompt base fijo en `lib/prompt.ts` |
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
