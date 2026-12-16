# Pendientes para que el cotizador ande con datos reales

La app ya funciona de punta a punta con datos **de ejemplo**. Esto es lo que hay que conseguir y cargar (la misma lista está en la app, en **Pendientes**, con un botón para copiarla a WhatsApp).

## Para pedirle a él

### Cálculo
- [ ] **Directrices de cálculo que usa a mano**: paso del caño según el ambiente, m² máximos por circuito, largo máximo de circuito, salidas por colector, % de desperdicio, y cómo calcula aislante, film, banda perimetral, malla y grampas.
- [ ] **Qué ambientes calefacciona y cuáles no**: baños, cocina (¿descuenta los muebles?), garage, galerías, pasillos, placares.
- [ ] **Cómo elige la caldera o el generador**: potencia según m² o kcal/h, marcas y modelos habituales.
- [ ] **2 o 3 planos reales ya cotizados, con la cotización final.** Es lo más importante: sirven para comprobar que la app da lo mismo que él.

### Planos
- [ ] **Cómo vienen marcadas las zonas a cotizar**: color, sombreado, capa, leyenda.
- [ ] **Tipo de PDF habitual**: exportado de CAD (con texto seleccionable) o escaneado. ¿Traen las superficies escritas?

### Catálogo y precios
- [ ] **Lista completa de materiales que cotiza**: código, unidad de compra y presentación (ej: rollo de 200 m).
- [ ] **Los 2 distribuidores**: nombre, web, si los precios se ven sin usuario, si tienen lista en Excel o PDF.
- [ ] **Lista de precios actual de cada distribuidor**, idealmente en Excel.
- [ ] **Cómo maneja los descuentos**: por volumen, por distribuidor, por obra.

### Cotización y reporte
- [ ] **Cómo cotiza la mano de obra**: por m², por día o global, y los ítems típicos.
- [ ] **Condiciones comerciales**: moneda (ARS/USD), si el IVA va incluido o discriminado, validez, forma de pago, qué no incluye.
- [ ] **Un ejemplo de la cotización en PDF que manda hoy**, para copiar el formato.
- [ ] **Logo y datos de la empresa**: razón social, CUIT, condición frente al IVA, contacto.
- [ ] **El texto del mail que suele mandar.**
- [ ] **Quiénes van a usar la app**: solo él o también un equipo.

## Técnicos (nuestros)
- [ ] Crear el proyecto en Vercel y cargar `OPENAI_API_KEY` y `APP_PASSWORD`.
- [ ] (Opcional) Conectar Upstash Redis para sincronizar el celular y la compu.
- [ ] Programar los adaptadores de precios de cada distribuidor en `app/api/prices/sync/route.ts`.
- [ ] Calibrar el prompt (`lib/prompt.ts`) con los planos reales de ejemplo.
- [ ] Ajustar el formato del PDF (`components/report/QuoteDocument.tsx`) a su modelo.
- [ ] Rotar la API key de OpenAI. Se compartió en un chat; conviene crear una nueva solo para este proyecto.
