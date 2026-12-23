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
- [x] **2 planos reales ya cotizados, con la cotización final** (dos obras de ejemplo). Con ellos se calibró: 75 W/m² en losa, Versati 16, dos colectores.
- [ ] **Termostatos "por planta"**: en el presupuesto de una planta con 2 colectores puso 2 termostatos. ¿Es uno por colector?

### Planos
- [ ] **Cómo vienen marcadas las zonas a cotizar**: color, sombreado, capa, leyenda.
- [ ] **Tipo de PDF habitual**: exportado de CAD (con texto seleccionable) o escaneado.

### Catálogo y precios
- [x] **Los 2 distribuidores**: Climatización Integral y CIR. Sus precios se leen de las webs (botón Actualizar precios).
- [ ] **Revisar el catálogo armado** (`lib/catalogo-base.ts`): ¿son esos los productos que usa? (Gree Versati, Fondital Master, colectores Rifeng, PE-RT, etc.)
- [ ] **¿Los precios de las webs incluyen IVA?** ¿Tiene descuento de instalador sobre esos precios?
- [ ] **Precio de la malla electrosoldada**: no está en ninguna de las dos webs.

### Presupuesto y reporte
- [ ] **Mano de obra y margen** (lo más importante que falta). Con los materiales a precio de web, sus presupuestos reales salen a unas **2,1–2,3 veces el costo de materiales** (obra 1: costo ≈ USD 6.700 → cobró 15.000; obra 2: ≈ 14.500 → 30.000). Hay que saber cuánto de eso es mano de obra y cuánto margen. Hoy la app usa margen 40% y mano de obra 0.
- [x] **Condiciones comerciales y formato del PDF**: copiados de sus presupuestos (USD + IVA, 30 días, seña 60%, notas).
- [ ] **Logo y RUT de la empresa.**
- [ ] **El texto del mail que suele mandar.**

## Técnicos (nuestros)
- [ ] Elegir y cargar `APP_PASSWORD` en Vercel: hoy la app es pública.
- [ ] Rotar la API key de OpenAI. Se compartió en un chat; conviene crear una nueva solo para este proyecto.
- [ ] (Opcional) Conectar Upstash Redis para sincronizar el celular y la compu.
- [x] Lectores de precios de los dos distribuidores (`lib/distribuidores.ts`).
- [x] Formato del PDF como sus presupuestos.
- [ ] Probar el botón "Actualizar precios" en Vercel (lee ~3.000 productos; si el plan corta a los 60 s, pasar a una tarea programada).
