import { armarItem, CATALOGO_BASE, DIST_CIR, DIST_CL } from "./catalogo-base";
import inicial from "./precios-iniciales.json";
import type { Ajustes, BaseRegla, CatalogItem, Condicion, ConfigInstalacion, Distribuidor, ParametrosCalculo, Pendiente, Regla } from "./types";

// Productos y precios reales de los dos distribuidores (ver lib/catalogo-base.ts).
// Los criterios de cálculo salen del procedimiento de trabajo; el formato del
// presupuesto y las condiciones, de los presupuestos que manda la empresa.

export const DISTRIBUIDORES: Distribuidor[] = [
  { id: DIST_CL, nombre: "Climatización Integral", url: "https://www.climatizacion.com.uy/tienda/" },
  { id: DIST_CIR, nombre: "CIR Calefacción", url: "https://tienda.circalefaccion.com/" },
];

export const CATALOGO: CatalogItem[] = CATALOGO_BASE.map((b) => armarItem(b, inicial.precios, inicial.fecha));

export const PARAMETROS: ParametrosCalculo = {
  largoObjetivo: 90,
  largoMaximo: 100,
  distanciaColectorDefault: 6,
  salidasPorColector: 12,
  maxSecciones: 12,
  factorRamificado: 0.6,
  litrosPorPersona: 60,
  margenGenerador: 0,
};

export const CONFIG_DEFAULT: ConfigInstalacion = {
  sistema: "losa",
  separacionCm: 20,
  // 75 W/m² en losa coincide con los equipos que elige la empresa (ej: 210 m² → bomba de 16 kW).
  demandaWm2: 75,
  demandaRadiadoresWm2: 100,
  control: "planta",
  ofrecerSectorizacion: false,
  modeloRadiador: "rad-500",
  distribucion: "colector",
  generador: "bomba",
  generadorElegido: "",
  fase: "mono",
  acs: false,
  acsPersonas: 4,
  acsTipo: "monobloc",
  acsAnillo: false,
  espuma: "opcional",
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

// Los equipos (colectores, radiadores, bomba de calor, caldera, ACS) no van acá: los elige el cálculo.
export const REGLAS: Regla[] = [
  // Losa radiante
  regla("Caño de losa (incluye ida y vuelta al colector)", "cano-pert-20", "metrosCano", 1, 5, "losa", "Los metros salen del cálculo de circuitos: superficie ÷ separación + conexiones al colector."),
  regla("Banda perimetral", "banda-perimetral", "perimetro", 1, 5, "losa"),
  regla("Grampas (1 cada 50 cm de caño)", "grampas-losa", "metrosCano", 2, 0, "losa"),
  regla("Caja por colector", "caja-colector", "colectores", 1, 0, "losa"),
  regla("Esféricas de ida y vuelta por colector", "esferica-colector", "colectores", 2, 0, "losa"),
  regla("Racores (ida y vuelta de cada circuito)", "racor-colector", "circuitos", 2, 0, "losa"),
  // Aislación (espuma de alta densidad)
  regla("Espuma EPS bajo la losa", "eps-20", "m2", 1, 5, "espuma"),
  regla("Cinta para unir planchas", "cinta-plancha", "m2", 1, 0, "espuma"),
  regla("Malla electrosoldada", "malla", "m2", 1, 10, "espuma"),
  // Radiadores
  regla("Válvula termostatizable por radiador", "valvula-rad", "radiadores", 1, 0, "radiadores"),
  regla("Detentor por radiador", "detentor", "radiadores", 1, 0, "radiadores"),
  regla("Purgador por radiador", "purgador-rad", "radiadores", 1, 0, "radiadores"),
  regla("Tapones por radiador", "tapones-rad", "radiadores", 1, 0, "radiadores"),
  regla("Ménsulas (2 por radiador)", "mensula", "radiadores", 2, 0, "radiadores"),
  regla("Caño multicapa", "multicapa-20", "metrosMulticapa", 1, 10, "radiadores"),
  regla("Racores multicapa (2 por radiador)", "racor-multicapa", "radiadores", 2, 0, "radiadores"),
  regla("Caja por colector de radiadores", "caja-colector", "colectores", 1, 0, "colector-radiadores"),
  // Regulación
  regla("Termostatos", "termostato", "termostatos", 1, 0, "siempre", "Uno por planta o uno por sector, según el control elegido."),
  regla("Actuador por circuito (sectorizado)", "actuador", "circuitos", 1, 0, "sectorizado", "Solo con control por sector: cada circuito se abre o cierra con su termostato."),
  regla("Barra de potencia por colector (sectorizado)", "barra-potencia", "colectores", 1, 0, "sectorizado"),
  regla("Tanque inercial (sectorizado con bomba de calor)", "inercial-100", "fijo", 1, 0, "sectorizado-bomba", "Con muchas zonas, estabiliza la bomba de calor y evita arranques cortos."),
  // Complementarios
  regla("Vaso de expansión", "vaso-exp-18", "fijo", 1, 0, "siempre", "Verificar si el generador ya lo trae incorporado."),
  regla("Válvula de seguridad", "valv-seg", "fijo", 1, 0, "siempre", "Verificar si el generador ya la trae incorporada."),
  regla("Filtro magnético", "filtro-mag", "fijo", 1, 0, "siempre"),
  regla("Válvula de vaciado", "valv-vaciado", "fijo", 1, 0, "siempre"),
  regla("Válvulas de corte del generador", "valv-corte", "fijo", 2, 0, "siempre"),
  regla("Bomba circuladora", "circuladora", "fijo", 1, 0, "bomba", "Solo si la bomba de calor no la incluye.", false),
  // ACS
  regla("Bomba de recirculación del anillo sanitario", "bomba-sanitaria", "fijo", 1, 0, "acs-anillo"),
];

export const AJUSTES: Ajustes = {
  empresa: {
    nombre: "Buonafina Calefacción S.R.L.",
    razonSocial: "Buonafina Calefacción S.R.L.",
    cuit: "",
    condicionIva: "",
    telefono: "Tel.: 619 6800 · Tel/Fax: 613 4327 · Cel.: 099 681924",
    email: "info@buonafina.com.uy",
    web: "",
    direccion: "Av. Italia 4637, Montevideo",
    responsable: "Gustavo Buonafina",
  },
  ciudad: "Montevideo",
  encabezado:
    "Empresa afiliada a la Cámara de Calefacción y Aire Acondicionado\nInstalación y service · Quemadores automáticos – Agua caliente y anexos\nAutorizado por I.M.M. exp. NOS 8 26645/87",
  moneda: "USD",
  iva: 22,
  validezDias: 30,
  margen: 40,
  redondeo: 10,
  condicionesPago: "Seña 60%, saldo al finalizar",
  condiciones: [
    "Los precios aquí expresados son en dólares americanos y no incluyen IVA.",
    "El presupuesto no incluye leyes sociales.",
    "Los materiales destinados para las tareas anteriormente descritas, así como los procedimientos constructivos, serán los que determine la normativa vigente.",
    "El presupuesto no incluye:",
    "- Picadas de ninguna de las canalizaciones, ni reposición de pinturas o revestimientos que se vean afectados por el trabajo.",
    "- Suministro e instalación del poliestireno expandido de alta densidad de 2 cm de espesor ni malla electrosoldada de 15 × 15 cm, salvo que se cotice aparte.",
    "- Tendido eléctrico (se detallará en obra para que el electricista lo realice).",
    "- Base para la bomba de calor.",
    "- Desagüe en la zona de la bomba de calor.",
    "- Abastecimiento de agua fría en la zona de la bomba de calor.",
    "Los productos cotizados están sujetos a stock; de no contar con ellos al momento de la compra, se cotizará su alternativa.",
  ].join("\n"),
  asuntoMail: "Presupuesto de calefacción · {{obra}}",
  plantillaMail:
    "Hola {{cliente}}, ¿cómo estás?\n\nTe envío adjunta la cotización del sistema de calefacción para {{obra}}.\n\nEl precio de los trabajos es de {{total}} ({{iva}}). La oferta se mantiene por {{validez}} días.\n\nCualquier duda, quedo a disposición.\n\nSaludos,\n{{responsable}}\n{{empresa}}",
  directricesIA:
    "Criterios propios que se suman al procedimiento (opcional). Ejemplos:\n- No calefaccionar garage, cochera, galerías abiertas, terrazas, lavadero exterior ni escaleras, salvo indicación.\n- Si hay zonas marcadas o sombreadas como 'a cotizar', considerar SOLO esas zonas.",
  manoObraSugerida: [
    { descripcion: "Instalación de losa radiante", unidad: "m²", precioUnitario: 0 },
    { descripcion: "Instalación de radiadores", unidad: "u", precioUnitario: 0 },
    { descripcion: "Montaje de la bomba de calor y sala de máquinas", unidad: "gl", precioUnitario: 0 },
    { descripcion: "Instalación de agua caliente sanitaria", unidad: "gl", precioUnitario: 0 },
    { descripcion: "Colocación de espuma y malla", unidad: "m²", precioUnitario: 0 },
    { descripcion: "Puesta en marcha, pruebas y verificaciones", unidad: "gl", precioUnitario: 0 },
  ],
};

// La lista de pendientes vive en PENDIENTES.md (ya no se muestra en la web).
export const PENDIENTES: Pendiente[] = [];
