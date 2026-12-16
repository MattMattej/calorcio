import type {
  Ajustes,
  CatalogItem,
  Distribuidor,
  ParametrosCalculo,
  Pendiente,
  Regla,
} from "./types";

// IMPORTANTE: todo lo de este archivo son valores DE EJEMPLO para que la app funcione
// de punta a punta. Hay que reemplazarlos por los datos reales (ver "Pendientes").

const hoy = new Date().toISOString();

export const DISTRIBUIDORES: Distribuidor[] = [
  { id: "dist-a", nombre: "Distribuidor A", url: "" },
  { id: "dist-b", nombre: "Distribuidor B", url: "" },
];

function item(
  id: string,
  sku: string,
  nombre: string,
  categoria: string,
  unidadBase: string,
  unidadVenta: string,
  contenido: number,
  a: number,
  b: number,
): CatalogItem {
  return {
    id,
    sku,
    nombre,
    categoria,
    unidadBase,
    unidadVenta,
    contenido,
    precios: { "dist-a": a, "dist-b": b },
    fuente: a <= b ? "dist-a" : "dist-b",
    precioManual: null,
    descuento: 0,
    actualizado: hoy,
  };
}

export const CATALOGO: CatalogItem[] = [
  item("caño-pert-16", "PERT-16", "Caño PE-RT 16 mm con barrera de oxígeno", "Cañería", "m", "rollo 200 m", 200, 260000, 248000),
  item("aislante-eps", "EPS-20", "Placa aislante EPS 20 kg/m³ · 1 m²", "Aislación", "m²", "placa", 1, 5200, 5400),
  item("film-200", "FILM-200", "Film de polietileno 200 µ", "Aislación", "m²", "rollo 100 m²", 100, 68000, 71000),
  item("zocalo-perimetral", "ZOC-PER", "Banda perimetral de dilatación", "Aislación", "m", "rollo 50 m", 50, 32000, 30500),
  item("malla-sima", "MALLA-15", "Malla sima 15×15 · 4,2 mm", "Estructura", "m²", "panel 12 m²", 12, 38000, 39500),
  item("grampa", "GRAMPA", "Grampas de fijación para caño", "Fijación", "u", "bolsa 100 u", 100, 9500, 9900),
  item("colector-acero", "COL-INOX", "Colector inox con caudalímetros (por salida)", "Distribución", "u", "salida", 1, 42000, 44000),
  item("gabinete-colector", "GAB-COL", "Gabinete para colector", "Distribución", "u", "u", 1, 85000, 82000),
  item("cabezal-electro", "CAB-ET", "Cabezal electrotérmico", "Control", "u", "u", 1, 36000, 34500),
  item("termostato", "TERM-AMB", "Termostato de ambiente programable", "Control", "u", "u", 1, 78000, 81000),
  item("caldera", "CALD-24", "Caldera mural doble servicio 24.000 kcal/h", "Generación", "u", "u", 1, 1450000, 1490000),
  item("aditivo", "ADIT-PL", "Aditivo fluidificante para carpeta", "Carpeta", "m²", "bidón (40 m²)", 40, 21000, 22500),
];

export const PARAMETROS: ParametrosCalculo = {
  m2PorCircuito: 15,
  salidasPorColector: 12,
  pasoCm: 20,
};

export const REGLAS: Regla[] = [
  { id: "r-caño", nombre: "Caño por m² (paso 20 cm)", itemId: "caño-pert-16", base: "m2", factor: 5, desperdicio: 10, activa: true, nota: "Con paso 20 cm ≈ 5 m de caño por m². Más las conexiones al colector." },
  { id: "r-eps", nombre: "Aislante bajo losa", itemId: "aislante-eps", base: "m2", factor: 1, desperdicio: 5, activa: true },
  { id: "r-film", nombre: "Film de polietileno", itemId: "film-200", base: "m2", factor: 1.1, desperdicio: 0, activa: true },
  { id: "r-zocalo", nombre: "Banda perimetral", itemId: "zocalo-perimetral", base: "perimetro", factor: 1, desperdicio: 5, activa: true },
  { id: "r-malla", nombre: "Malla de refuerzo", itemId: "malla-sima", base: "m2", factor: 1, desperdicio: 10, activa: true },
  { id: "r-grampa", nombre: "Grampas", itemId: "grampa", base: "m2", factor: 8, desperdicio: 0, activa: true },
  { id: "r-colector", nombre: "Salidas de colector", itemId: "colector-acero", base: "circuitos", factor: 1, desperdicio: 0, activa: true },
  { id: "r-gabinete", nombre: "Gabinete por colector", itemId: "gabinete-colector", base: "colectores", factor: 1, desperdicio: 0, activa: true },
  { id: "r-cabezal", nombre: "Cabezal por circuito", itemId: "cabezal-electro", base: "circuitos", factor: 1, desperdicio: 0, activa: true },
  { id: "r-termo", nombre: "Termostato por ambiente", itemId: "termostato", base: "ambientes", factor: 1, desperdicio: 0, activa: true },
  { id: "r-caldera", nombre: "Caldera", itemId: "caldera", base: "fijo", factor: 1, desperdicio: 0, activa: true },
  { id: "r-aditivo", nombre: "Aditivo para carpeta", itemId: "aditivo", base: "m2", factor: 1, desperdicio: 0, activa: false },
];

export const AJUSTES: Ajustes = {
  empresa: {
    nombre: "Calorcio",
    razonSocial: "",
    cuit: "",
    condicionIva: "Responsable Inscripto",
    telefono: "",
    email: "",
    web: "",
    direccion: "",
    responsable: "",
  },
  moneda: "ARS",
  iva: 21,
  validezDias: 15,
  condiciones:
    "Precios sujetos a variación según lista de proveedores al momento de la compra.\nForma de pago: 50% de anticipo, saldo contra avance de obra.\nNo incluye trabajos de albañilería ni carpeta de cemento salvo indicación expresa.",
  asuntoMail: "Cotización {{numero}} · {{obra}}",
  plantillaMail:
    "Hola {{cliente}}, ¿cómo estás?\n\nTe envío adjunta la cotización {{numero}} del sistema de calefacción para {{obra}}.\n\nEl total es de {{total}} ({{iva}}). La cotización tiene una validez de {{validez}} días.\n\nCualquier duda, quedo a disposición.\n\nSaludos,\n{{responsable}}\n{{empresa}}",
  directricesIA:
    "Sistema: losa radiante por agua.\n- Calefaccionar todos los ambientes habitables (dormitorios, living, comedor, cocina, baños, pasillos interiores).\n- NO calefaccionar: garage, galerías abiertas, lavadero exterior, placares, escaleras y espacios abiertos, salvo que el plano o las instrucciones digan lo contrario.\n- Descontar de la superficie calefaccionable los muebles fijos de cocina y bajo mesadas si se pueden identificar.\n- Si hay zonas marcadas/sombreadas como 'a cotizar', considerar SOLO esas zonas.\n(Estas directrices son de ejemplo: reemplazar por las reales.)",
  manoObraSugerida: [
    { descripcion: "Instalación de losa radiante", unidad: "m²", precioUnitario: 0 },
    { descripcion: "Instalación y conexión de caldera", unidad: "gl", precioUnitario: 0 },
    { descripcion: "Armado de colector y puesta en marcha", unidad: "u", precioUnitario: 0 },
    { descripcion: "Prueba hidráulica", unidad: "gl", precioUnitario: 0 },
    { descripcion: "Traslados / viáticos", unidad: "gl", precioUnitario: 0 },
  ],
};

let n = 0;
const p = (grupo: string, texto: string, detalle?: string): Pendiente => ({
  id: `p${++n}`,
  grupo,
  texto,
  detalle,
  hecho: false,
});

export const PENDIENTES: Pendiente[] = [
  p("Cálculo", "Directrices de cálculo que usa a mano", "Paso del caño según tipo de ambiente, m² máximos por circuito, largo máximo de circuito, salidas por colector, % de desperdicio, cómo calcula aislante, film, banda, malla, grampas, etc."),
  p("Cálculo", "Qué ambientes calefacciona y cuáles no", "Baños, cocina (descuenta muebles?), garage, galerías, pasillos, placares. Excepciones típicas."),
  p("Cálculo", "Cómo elige caldera / generador", "Potencia según m² o kcal/h, marcas y modelos habituales, si a veces usa bomba de calor o termotanque."),
  p("Cálculo", "2 o 3 planos reales ya cotizados con su cotización final", "Son la mejor manera de calibrar y probar que la IA da lo mismo que él."),
  p("Planos", "Cómo vienen marcadas las zonas a cotizar en el plano", "Color, sombreado, capa, leyenda, nota escrita. ¿Siempre igual o cambia según el arquitecto?"),
  p("Planos", "Tipo de PDF habitual", "¿Exportados de CAD (vectoriales, con texto seleccionable) o escaneados? ¿Traen las superficies escritas o hay que medirlas con escala?"),
  p("Catálogo", "Lista completa de materiales que cotiza", "Nombre, código, unidad de compra (rollo, placa, unidad) y presentación (ej: rollo de 200 m)."),
  p("Catálogo", "Los 2 distribuidores: nombre y web", "¿Los precios se ven sin usuario? ¿Tienen lista de precios en PDF o Excel que se pueda importar?"),
  p("Catálogo", "Lista de precios actual de cada distribuidor", "Ideal en Excel/CSV con código y precio."),
  p("Catálogo", "Cómo maneja descuentos", "Por volumen, por distribuidor, por obra. ¿Porcentaje fijo o negociado cada vez?"),
  p("Cotización", "Cómo cotiza la mano de obra", "Por m², por día, global. Ítems típicos (instalación, caldera, prueba hidráulica, viáticos)."),
  p("Cotización", "Condiciones comerciales", "Moneda (ARS o USD), IVA incluido o discriminado, validez, forma de pago, plazos de obra, qué NO incluye."),
  p("Reporte", "Un ejemplo de la cotización en PDF que manda hoy", "Para copiar el formato: orden de secciones, qué detalla y qué no le muestra al cliente."),
  p("Reporte", "Logo y datos de la empresa", "Razón social, CUIT, condición IVA, teléfono, mail, dirección."),
  p("Reporte", "El texto del mail que suele mandar con la cotización", undefined),
  p("Uso", "Quiénes van a usar la app", "¿Solo él o también un socio/equipo? Para definir contraseña y si sincronizamos entre dispositivos."),
  p("Técnico", "Cargar variables de entorno en Vercel", "OPENAI_API_KEY, APP_PASSWORD y (opcional) base Upstash Redis para sincronizar celular y compu."),
  p("Técnico", "Conectar la actualización automática de precios", "Una vez que sepamos qué distribuidores son y cómo publican sus precios."),
];
