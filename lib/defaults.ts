import type {
  Ajustes,
  CatalogItem,
  Condicion,
  ConfigInstalacion,
  Distribuidor,
  GrupoPresupuesto,
  ParametrosCalculo,
  Pendiente,
  Regla,
  BaseRegla,
  TipoEquipo,
} from "./types";

// IMPORTANTE: los precios y datos técnicos de los productos son DE EJEMPLO.
// Los criterios de cálculo (parámetros) salen del procedimiento de trabajo.
// Reemplazar productos, precios, potencias y W por sección por los reales.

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
  grupo: GrupoPresupuesto,
  unidadBase: string,
  unidadVenta: string,
  contenido: number,
  a: number,
  b: number,
  tecnico: Partial<Pick<CatalogItem, "tipoEquipo" | "potenciaKw" | "wPorSeccion" | "alturaCm" | "litros" | "notas">> = {},
): CatalogItem {
  return {
    id,
    sku,
    nombre,
    categoria,
    grupo,
    unidadBase,
    unidadVenta,
    contenido,
    precios: { "dist-a": a, "dist-b": b },
    fuente: a <= b ? "dist-a" : "dist-b",
    precioManual: null,
    descuento: 0,
    actualizado: hoy,
    ...tecnico,
  };
}

const eq = (tipoEquipo: TipoEquipo, extra: Partial<CatalogItem>) => ({ tipoEquipo, ...extra });

export const CATALOGO: CatalogItem[] = [
  // --- Losa radiante ---
  item("caño-pert-16", "PERT-16", "Caño PE-RT 16 mm con barrera de oxígeno", "Losa radiante", "sistema", "m", "rollo 200 m", 200, 260000, 248000),
  item("aislante-eps", "EPS-20", "Placa aislante EPS 20 kg/m³ · 1 m²", "Losa radiante", "sistema", "m²", "placa", 1, 5200, 5400),
  item("film-200", "FILM-200", "Film de polietileno 200 µ", "Losa radiante", "sistema", "m²", "rollo 100 m²", 100, 68000, 71000),
  item("zocalo-perimetral", "ZOC-PER", "Banda perimetral de dilatación", "Losa radiante", "sistema", "m", "rollo 50 m", 50, 32000, 30500),
  item("malla-sima", "MALLA-15", "Malla sima 15×15 · 4,2 mm", "Losa radiante", "sistema", "m²", "panel 12 m²", 12, 38000, 39500),
  item("grampa", "GRAMPA", "Grampas de fijación para caño", "Losa radiante", "sistema", "u", "bolsa 100 u", 100, 9500, 9900),
  item("colector-salida", "COL-INOX", "Colector inox con caudalímetros (por salida)", "Colectores", "sistema", "u", "salida", 1, 42000, 44000),
  item("kit-colector", "COL-KIT", "Kit de colector: válvulas de corte, purgador y termómetros", "Colectores", "sistema", "u", "kit", 1, 95000, 98000),
  item("gabinete-colector", "GAB-COL", "Gabinete para colector (prof. 12–18 cm)", "Colectores", "sistema", "u", "u", 1, 85000, 82000),
  item("actuador", "ACT-ET", "Actuador electrotérmico para colector", "Regulación", "sistema", "u", "u", 1, 36000, 34500),
  item("centralita", "CENT-8", "Centralita de control (hasta 8 zonas)", "Regulación", "sistema", "u", "u", 1, 160000, 155000),
  item("termostato", "TERM-AMB", "Termostato de ambiente programable", "Regulación", "sistema", "u", "u", 1, 78000, 81000),

  // --- Radiadores ---
  item("rad-350", "RAD-350", "Radiador de aluminio 350 mm (por sección)", "Radiadores", "sistema", "sección", "sección", 1, 14500, 15200, eq("radiador", { alturaCm: 35, wPorSeccion: 90 })),
  item("rad-500", "RAD-500", "Radiador de aluminio 500 mm (por sección)", "Radiadores", "sistema", "sección", "sección", 1, 17000, 17800, eq("radiador", { alturaCm: 50, wPorSeccion: 125 })),
  item("rad-600", "RAD-600", "Radiador de aluminio 600 mm (por sección)", "Radiadores", "sistema", "sección", "sección", 1, 19500, 20100, eq("radiador", { alturaCm: 60, wPorSeccion: 145 })),
  item("rad-700", "RAD-700", "Radiador de aluminio 700 mm (por sección)", "Radiadores", "sistema", "sección", "sección", 1, 22000, 22900, eq("radiador", { alturaCm: 70, wPorSeccion: 165 })),
  item("valvula-rad", "VAL-RAD", "Válvula de alimentación para radiador", "Radiadores", "sistema", "u", "u", 1, 18000, 17500),
  item("detentor", "DET-RAD", "Detentor", "Radiadores", "sistema", "u", "u", 1, 15000, 15500),
  item("mensula", "MEN-RAD", "Ménsula de fijación", "Radiadores", "sistema", "u", "u", 1, 3500, 3700),
  item("purgador-rad", "PUR-RAD", "Kit purgador y tapones para radiador", "Radiadores", "sistema", "u", "kit", 1, 9000, 9400),
  item("multicapa-20", "MC-20", "Caño multicapa 20 mm", "Cañería", "sistema", "m", "rollo 100 m", 100, 180000, 176000),
  item("acc-multicapa", "MC-ACC", "Accesorios multicapa (codos, tes, uniones)", "Cañería", "sistema", "u", "u", 1, 6500, 6800),
  item("colector-rad", "COL-RAD", "Colector para radiadores (por salida)", "Colectores", "sistema", "u", "salida", 1, 28000, 29500),

  // --- Generadores (el sistema elige según la potencia) ---
  item("bdc-6", "BDC-6", "Bomba de calor aire-agua 6 kW", "Bombas de calor", "generador", "u", "u", 1, 4200000, 4350000, eq("bomba", { potenciaKw: 6 })),
  item("bdc-9", "BDC-9", "Bomba de calor aire-agua 9 kW", "Bombas de calor", "generador", "u", "u", 1, 5300000, 5450000, eq("bomba", { potenciaKw: 9 })),
  item("bdc-12", "BDC-12", "Bomba de calor aire-agua 12 kW", "Bombas de calor", "generador", "u", "u", 1, 6600000, 6750000, eq("bomba", { potenciaKw: 12 })),
  item("bdc-16", "BDC-16", "Bomba de calor aire-agua 16 kW", "Bombas de calor", "generador", "u", "u", 1, 8100000, 8300000, eq("bomba", { potenciaKw: 16 })),
  item("cald-24", "CALD-C24", "Caldera de condensación 24 kW (solo calefacción)", "Calderas", "generador", "u", "u", 1, 1900000, 1950000, eq("caldera", { potenciaKw: 24 })),
  item("cald-35", "CALD-C35", "Caldera de condensación 35 kW (solo calefacción)", "Calderas", "generador", "u", "u", 1, 2600000, 2650000, eq("caldera", { potenciaKw: 35 })),
  item("cald-mix-24", "CALD-M24", "Caldera mixta de condensación 24 kW (calefacción + ACS)", "Calderas", "generador", "u", "u", 1, 2150000, 2200000, eq("caldera-mixta", { potenciaKw: 24 })),
  item("cald-mix-35", "CALD-M35", "Caldera mixta de condensación 35 kW (calefacción + ACS)", "Calderas", "generador", "u", "u", 1, 2900000, 2950000, eq("caldera-mixta", { potenciaKw: 35 })),

  // --- Agua caliente sanitaria ---
  item("acu-150", "ACU-150", "Acumulador de ACS 150 L para bomba de calor", "ACS", "acs", "u", "u", 1, 1250000, 1290000, eq("acumulador", { litros: 150 })),
  item("acu-200", "ACU-200", "Acumulador de ACS 200 L para bomba de calor", "ACS", "acs", "u", "u", 1, 1480000, 1520000, eq("acumulador", { litros: 200 })),
  item("acu-300", "ACU-300", "Acumulador de ACS 300 L para bomba de calor", "ACS", "acs", "u", "u", 1, 1890000, 1940000, eq("acumulador", { litros: 300 })),
  item("valvula-3v", "V3V-ACS", "Válvula de 3 vías para ACS", "ACS", "acs", "u", "u", 1, 120000, 118000),
  item("mezcladora", "MEZ-TERM", "Válvula mezcladora termostática", "ACS", "acs", "u", "u", 1, 85000, 87000),

  // --- Complementarios de la instalación ---
  item("vaso-exp", "VASO-18", "Vaso de expansión 18 L", "Hidráulica", "complementarios", "u", "u", 1, 70000, 72000),
  item("valv-seg", "VSEG-3", "Válvula de seguridad 3 bar", "Hidráulica", "complementarios", "u", "u", 1, 22000, 21500),
  item("filtro-sep", "FILT-MAG", "Filtro separador de impurezas magnético", "Hidráulica", "complementarios", "u", "u", 1, 98000, 101000),
  item("purgador-auto", "PUR-AUT", "Purgador automático de aire", "Hidráulica", "complementarios", "u", "u", 1, 14000, 14500),
  item("llenado", "LLEN-KIT", "Kit de llenado y vaciado", "Hidráulica", "complementarios", "u", "kit", 1, 45000, 46500),
  item("valv-corte", "VCORTE", "Válvula de corte esférica", "Hidráulica", "complementarios", "u", "u", 1, 12000, 12500),
  item("circuladora", "CIRC-25", "Bomba circuladora electrónica", "Hidráulica", "complementarios", "u", "u", 1, 260000, 255000),
];

export const PARAMETROS: ParametrosCalculo = {
  largoObjetivo: 90,
  largoMaximo: 100,
  distanciaColectorDefault: 6,
  salidasPorColector: 12,
  maxSecciones: 12,
  factorRamificado: 0.6,
  litrosPorPersona: 50,
  margenGenerador: 0,
};

export const CONFIG_DEFAULT: ConfigInstalacion = {
  sistema: "losa",
  separacionCm: 20,
  demandaWm2: 100,
  control: "planta",
  modeloRadiador: "rad-600",
  distribucion: "colector",
  generador: "bomba",
  generadorElegido: "",
  acs: false,
  acsPersonas: 4,
};

let r = 0;
const regla = (
  nombre: string,
  itemId: string,
  base: BaseRegla,
  factor: number,
  desperdicio: number,
  cuando: Condicion,
  nota?: string,
  activa = true,
): Regla => ({ id: `r${++r}`, nombre, itemId, base, factor, desperdicio, activa, cuando, nota });

export const REGLAS: Regla[] = [
  // Losa radiante
  regla("Caño de losa (incluye ida y vuelta al colector)", "caño-pert-16", "metrosCano", 1, 5, "losa", "Los metros salen del cálculo de circuitos: superficie ÷ separación + conexiones al colector."),
  regla("Aislante bajo losa", "aislante-eps", "m2", 1, 5, "losa"),
  regla("Film de polietileno", "film-200", "m2", 1.1, 0, "losa"),
  regla("Banda perimetral", "zocalo-perimetral", "perimetro", 1, 5, "losa"),
  regla("Malla de refuerzo", "malla-sima", "m2", 1, 10, "losa"),
  regla("Grampas (1 cada 50 cm de caño)", "grampa", "metrosCano", 2, 0, "losa"),
  regla("Salidas de colector (1 por circuito)", "colector-salida", "circuitos", 1, 0, "losa"),
  regla("Kit de colector", "kit-colector", "colectores", 1, 0, "losa"),
  regla("Gabinete por colector", "gabinete-colector", "colectores", 1, 0, "losa"),
  regla("Actuador por circuito", "actuador", "circuitos", 1, 0, "losa", "Depende de la configuración de control elegida."),
  regla("Centralita por colector", "centralita", "colectores", 1, 0, "losa"),
  // Radiadores
  regla("Válvula de alimentación por radiador", "valvula-rad", "radiadores", 1, 0, "radiadores", "Manual (más económica). Las termostatizables son una alternativa."),
  regla("Detentor por radiador", "detentor", "radiadores", 1, 0, "radiadores"),
  regla("Ménsulas (2 por radiador)", "mensula", "radiadores", 2, 0, "radiadores"),
  regla("Purgador por radiador", "purgador-rad", "radiadores", 1, 0, "radiadores"),
  regla("Caño multicapa", "multicapa-20", "metrosMulticapa", 1, 10, "radiadores"),
  regla("Accesorios multicapa (4 por radiador)", "acc-multicapa", "radiadores", 4, 0, "radiadores"),
  regla("Salidas de colector (1 por radiador)", "colector-rad", "radiadores", 1, 0, "colector-radiadores"),
  regla("Gabinete por colector", "gabinete-colector", "colectores", 1, 0, "colector-radiadores"),
  // Regulación (ambos sistemas)
  regla("Termostatos", "termostato", "termostatos", 1, 0, "siempre", "Uno por planta o uno por sector, según el control elegido."),
  // Complementarios
  regla("Vaso de expansión", "vaso-exp", "fijo", 1, 0, "siempre", "Verificar si el generador ya lo trae incorporado."),
  regla("Válvula de seguridad", "valv-seg", "fijo", 1, 0, "siempre", "Verificar si el generador ya la trae incorporada."),
  regla("Filtro separador", "filtro-sep", "fijo", 1, 0, "siempre"),
  regla("Purgador automático", "purgador-auto", "fijo", 1, 0, "siempre"),
  regla("Kit de llenado y vaciado", "llenado", "fijo", 1, 0, "siempre"),
  regla("Válvulas de corte del generador", "valv-corte", "fijo", 2, 0, "siempre"),
  regla("Bomba circuladora", "circuladora", "fijo", 1, 0, "bomba", "Solo si la bomba de calor no la incluye.", false),
  // ACS
  regla("Válvula de 3 vías para ACS", "valvula-3v", "fijo", 1, 0, "acs-bomba"),
  regla("Mezcladora termostática", "mezcladora", "fijo", 1, 0, "acs"),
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
    "Precios sujetos a variación según lista de proveedores al momento de la compra.\nForma de pago: 50% de anticipo, saldo contra avance de obra.\nNo incluye trabajos de albañilería ni carpeta de cemento salvo indicación expresa.\nDimensionamiento preliminar: la potencia definitiva se verifica con cálculo de carga térmica.",
  asuntoMail: "Presupuesto {{numero}} · {{obra}}",
  plantillaMail:
    "Hola {{cliente}}, ¿cómo estás?\n\nTe envío adjunto el presupuesto {{numero}} del sistema de calefacción para {{obra}}.\n\nEl total es de {{total}} ({{iva}}). El presupuesto tiene una validez de {{validez}} días.\n\nCualquier duda, quedo a disposición.\n\nSaludos,\n{{responsable}}\n{{empresa}}",
  directricesIA:
    "Criterios propios que se suman al procedimiento (opcional). Ejemplos:\n- No calefaccionar garage, galerías abiertas, lavadero exterior ni escaleras, salvo indicación.\n- Si hay zonas marcadas o sombreadas como 'a cotizar', considerar SOLO esas zonas.",
  manoObraSugerida: [
    { descripcion: "Instalación de losa radiante", unidad: "m²", precioUnitario: 0 },
    { descripcion: "Instalación de radiadores", unidad: "u", precioUnitario: 0 },
    { descripcion: "Montaje y conexión del equipo generador", unidad: "gl", precioUnitario: 0 },
    { descripcion: "Conexiones eléctricas y de control", unidad: "gl", precioUnitario: 0 },
    { descripcion: "Puesta en marcha, pruebas y verificaciones", unidad: "gl", precioUnitario: 0 },
    { descripcion: "Traslados / viáticos", unidad: "gl", precioUnitario: 0 },
  ],
};

// La lista de pendientes vive en PENDIENTES.md (ya no se muestra en la web).
export const PENDIENTES: Pendiente[] = [];
