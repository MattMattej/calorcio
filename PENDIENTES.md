# Pendientes para que el cotizador ande con datos reales

El **procedimiento de dimensionamiento ya está cargado**: es el manual de la app (`content/procedimiento.md`) y el cálculo lo sigue paso a paso. Lo que falta son los **datos reales**: productos, precios, potencias y el formato final.

## Para pedirle a él

### Equipos y datos técnicos (los usa el cálculo)
- [ ] **Radiadores que usa**: marca, modelo, altura y **W por sección** según la tabla del fabricante.
- [ ] **Bombas de calor**: modelos habituales y **potencia útil** en las condiciones de diseño (tabla del fabricante, no la nominal).
- [ ] **Calderas de condensación** (solo calefacción y mixtas): modelos y potencias.
- [ ] **Acumuladores de ACS**: capacidades y qué criterio usa (¿50 L por persona está bien?).
- [ ] **Qué trae incluido cada equipo** (vaso de expansión, bomba, válvula de seguridad), para no duplicar materiales.
- [ ] **Separación de caños**: cuándo usa 15 cm y cuándo 20 cm.
- [ ] **2 o 3 planos reales ya cotizados, con la cotización final.** Es lo más importante: sirven para comprobar que la app da lo mismo que él.

### Planos
- [ ] **Cómo vienen marcadas las zonas a cotizar**: color, sombreado, capa, leyenda.
- [ ] **Tipo de PDF habitual**: exportado de CAD (con texto seleccionable) o escaneado.

### Catálogo y precios
- [ ] **Lista completa de materiales que cotiza**: código, unidad de compra y presentación (ej: rollo de 200 m).
- [ ] **Los 2 distribuidores**: nombre, web, si los precios se ven sin usuario, si tienen lista en Excel o PDF.
- [ ] **Lista de precios actual de cada distribuidor**, idealmente en Excel.
- [ ] **Cómo maneja los descuentos**: por volumen, por distribuidor, por obra.

### Presupuesto y reporte
- [ ] **Cómo cotiza la mano de obra y los servicios** (§8.5): por m², por día o global.
- [ ] **Condiciones comerciales**: moneda (ARS/USD), IVA incluido o discriminado, validez, forma de pago, qué no incluye.
- [ ] **Un ejemplo del presupuesto en PDF que manda hoy**, para copiar el formato.
- [ ] **Logo y datos de la empresa**: razón social, CUIT, condición frente al IVA, contacto.
- [ ] **El texto del mail que suele mandar.**

## Técnicos (nuestros)
- [ ] Elegir y cargar `APP_PASSWORD` en Vercel: hoy la app es pública.
- [ ] Rotar la API key de OpenAI. Se compartió en un chat; conviene crear una nueva solo para este proyecto.
- [ ] (Opcional) Conectar Upstash Redis para sincronizar el celular y la compu.
- [ ] Programar los adaptadores de precios de cada distribuidor en `app/api/prices/sync/route.ts`.
- [ ] Calibrar el prompt (`lib/prompt.ts`) con los planos reales de ejemplo.
- [ ] Ajustar el formato del PDF (`components/report/QuoteDocument.tsx`) a su modelo.
