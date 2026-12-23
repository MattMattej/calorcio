import type { CatalogItem, GrupoPresupuesto } from "./types";

// ============================================================================
//  CATÁLOGO BASE: productos reales de los dos distribuidores.
//  - cl  = Climatización Integral (climatizacion.com.uy)
//  - cir = CIR Calefacción (tienda.circalefaccion.com)
//  Cada producto dice su código en cada tienda y, si hace falta, un factor:
//  "vende por metro y nosotros compramos rollo de 200 m" → factor 200.
//  Los precios iniciales salen de lib/precios-iniciales.json, que arma
//  `npm run precios` (baja las webs) + `npm run catalogo` (filtra estos códigos).
//  Los W por sección de radiadores son APROXIMADOS: verificar con la tabla del fabricante.
// ============================================================================

export const DIST_CL = "climatizacion";
export const DIST_CIR = "cir";

type Cod = string | [codigo: string, factor: number];

export interface ItemBase extends Omit<CatalogItem, "precios" | "fuente" | "precioManual" | "descuento" | "actualizado" | "codigos" | "factores"> {
  cl?: Cod;
  cir?: Cod;
}

const it = (
  id: string,
  nombre: string,
  categoria: string,
  grupo: GrupoPresupuesto,
  unidadBase: string,
  unidadVenta: string,
  contenido: number,
  cods: { cl?: Cod; cir?: Cod },
  extra: Partial<ItemBase> = {},
): ItemBase => ({ id, sku: id.toUpperCase(), nombre, categoria, grupo, unidadBase, unidadVenta, contenido, ...cods, ...extra });

const u = (id: string, nombre: string, categoria: string, grupo: GrupoPresupuesto, cods: { cl?: Cod; cir?: Cod }, extra: Partial<ItemBase> = {}) =>
  it(id, nombre, categoria, grupo, "u", "u", 1, cods, extra);

/** Colectores de losa con caudalímetros, por cantidad de vías. */
const COL_CL: Record<number, string> = {
  2: "RIFN16S1F234",
  3: "RIFN16S1F334",
  4: "RIFN16S1F434",
  5: "RIFN161F345C",
  6: "RIFN16S1F634",
  7: "RIFN16S1F734",
};
const colectoresLosa = Array.from({ length: 11 }, (_, i) => i + 2).map((n) =>
  u(`col-losa-${n}`, `Colector con caudalímetros de ${n} vías`, "Colectores", "sistema", { cl: COL_CL[n], cir: n >= 3 ? `NCACPC${n}` : undefined }, {
    tipoEquipo: "colector",
    salidas: n,
    marca: COL_CL[n] ? "Rifeng" : "Caleffi",
  }),
);

/** Colectores para radiadores (con detentor), por vías. */
const colectoresRad = [2, 3, 4, 5, 6, 7, 8].map((n) =>
  u(`col-rad-${n}`, `Colector con detentores de ${n} vías (radiadores)`, "Colectores", "sistema", { cl: `RIFN16S1F34${n}` }, {
    tipoEquipo: "colector-rad",
    salidas: n,
    marca: "Rifeng",
  }),
);

export const CATALOGO_BASE: ItemBase[] = [
  // --- Losa radiante ---
  it("cano-pert-20", "Caño PE-RT 20 × 2 mm con barrera de oxígeno", "Losa radiante", "sistema", "m", "rollo 200 m", 200, { cl: ["RIPERT20", 200], cir: ["NMATLB20", 200 / 300] }, { marca: "Rifeng" }),
  it("banda-perimetral", "Banda aislante perimetral adhesiva", "Losa radiante", "sistema", "m", "rollo 50 m", 50, { cl: "KT1583216411" }),
  it("grampas-losa", "Grampas para fijar el caño a la plancha", "Losa radiante", "sistema", "u", "caja 500 u", 500, { cl: "KT1583218576" }),
  ...colectoresLosa,
  u("caja-colector", "Caja metálica para colector (715 × 120 × 665 mm)", "Colectores", "sistema", { cl: "ZHCAJAMETMED", cir: "NTIACM530" }),
  u("esferica-colector", 'Válvula esférica recta desmontable 1" (colector)', "Colectores", "sistema", { cl: "RIESFERICAR" }),
  u("racor-colector", 'Racor 20 × 3/4" para colector', "Colectores", "sistema", { cl: "RIF1C162034", cir: "NCAAD3/4PPE20" }),

  // --- Aislación (se cotiza aparte como "espuma de alta densidad") ---
  it("eps-20", "Plancha de espuma EPS alta densidad 20 mm (10 m²)", "Aislación", "aislacion", "m²", "paquete 10 m²", 10, { cl: "KT1583213199", cir: "NMARA20" }),
  it("cinta-plancha", "Cinta adhesiva para unión de planchas (60 m)", "Aislación", "aislacion", "m²", "rollo", 30, { cl: "KT1583219016" }),
  it("malla", "Malla electrosoldada 15 × 15 cm", "Aislación", "aislacion", "m²", "m²", 1, {}, { notas: "No está en las webs de los distribuidores: cargar el precio a mano." }),

  // --- Regulación ---
  u("termostato", "Termostato de ambiente digital", "Regulación", "sistema", { cl: "SCRT310", cir: "NGLTAHT250C" }),
  u("actuador", "Actuador electrotérmico 230 V para colector", "Regulación", "sistema", { cl: "WA22C230NC2" }),
  u("barra-potencia", "Barra de potencia para zonas (6 zonas)", "Regulación", "sistema", { cir: "NGLBPZ6" }, { marca: "General Life" }),

  // --- Radiadores ---
  u("rad-350", "Radiador de aluminio Fondital Master 350 (por sección)", "Radiadores", "sistema", { cl: "FOV686014", cir: "NNFRAD350" }, { tipoEquipo: "radiador", alturaCm: 35, wPorSeccion: 90, unidadBase: "sección", unidadVenta: "sección", marca: "Fondital" }),
  u("rad-500", "Radiador de aluminio Fondital Master 500 (por sección)", "Radiadores", "sistema", { cl: "FOV715034", cir: "NNFRAD500" }, { tipoEquipo: "radiador", alturaCm: 50, wPorSeccion: 120, unidadBase: "sección", unidadVenta: "sección", marca: "Fondital" }),
  u("rad-600", "Radiador de aluminio Fondital Master 600 (por sección)", "Radiadores", "sistema", { cl: "FOV715044", cir: "NNFRAD600" }, { tipoEquipo: "radiador", alturaCm: 60, wPorSeccion: 140, unidadBase: "sección", unidadVenta: "sección", marca: "Fondital" }),
  u("rad-700", "Radiador de aluminio Fondital Master 700 (por sección)", "Radiadores", "sistema", { cl: "FOV662054", cir: "NNFRAD700" }, { tipoEquipo: "radiador", alturaCm: 70, wPorSeccion: 160, unidadBase: "sección", unidadVenta: "sección", marca: "Fondital" }),
  u("valvula-rad", 'Válvula termostatizable en escuadra 1/2"', "Radiadores", "sistema", { cl: "TM3300108" }),
  u("detentor", 'Detentor 1/2" en ángulo', "Radiadores", "sistema", { cir: "NCADR1/2PAN" }, { marca: "Caleffi" }),
  u("purgador-rad", 'Purgador manual 1/2"', "Radiadores", "sistema", { cl: "TM1980016" }),
  u("tapones-rad", "Juego de tapones para radiador", "Radiadores", "sistema", { cl: "OT01B212145", cir: "NNFKTRA" }),
  u("mensula", "Ménsula de atornillar para radiador", "Radiadores", "sistema", { cl: "FO550035" }),
  it("multicapa-20", "Caño multicapa 20 mm", "Cañería", "sistema", "m", "m", 1, { cl: "RIB11620" }),
  u("racor-multicapa", "Racor multicapa 20 mm", "Cañería", "sistema", { cl: "TM1440077" }),
  ...colectoresRad,

  // --- Equipos generadores (el sistema elige el más chico que alcanza) ---
  u("bdc-versati-100", "Bomba de calor Gree Versati 100 · 10 kW monofásica", "Bombas de calor", "generador", { cl: "GRSCQ10NG4EL" }, { tipoEquipo: "bomba", potenciaKw: 10, fase: "mono", marca: "Gree" }),
  u("bdc-versati-160", "Bomba de calor Gree Versati 160 · 16 kW monofásica", "Bombas de calor", "generador", { cl: "GRSCQ16PSG4E" }, { tipoEquipo: "bomba", potenciaKw: 16, fase: "mono", marca: "Gree" }),
  u("bdc-versati-160t", "Bomba de calor Gree Versati 160T · 16 kW trifásica", "Bombas de calor", "generador", { cl: "GRSCQ16PSG4M" }, { tipoEquipo: "bomba", potenciaKw: 16, fase: "tri", marca: "Gree" }),
  u("bdc-versati-max-23", "Bomba de calor Gree Versati Max · 23 kW", "Bombas de calor", "generador", { cl: "GRSCQ22PDHAM" }, { tipoEquipo: "bomba", potenciaKw: 23, marca: "Gree" }),
  u("bdc-versati-max-31", "Bomba de calor Gree Versati Max · 31 kW", "Bombas de calor", "generador", { cl: "GRSCQ30PDHAM" }, { tipoEquipo: "bomba", potenciaKw: 31, marca: "Gree" }),
  u("cald-clasone-24", "Caldera mixta de condensación Ariston Clas One 24 kW", "Calderas", "generador", { cl: "AI3301017" }, { tipoEquipo: "caldera-mixta", potenciaKw: 24, marca: "Ariston" }),
  u("cald-clasone-35", "Caldera mixta de condensación Ariston Clas One 35 kW", "Calderas", "generador", { cl: "AI3301037" }, { tipoEquipo: "caldera-mixta", potenciaKw: 35, marca: "Ariston" }),
  u("cald-duotec-24", "Caldera mixta de condensación Baxi Duo-Tec HT 24 kW", "Calderas", "generador", { cir: "NBAXCAMUDT24" }, { tipoEquipo: "caldera-mixta", potenciaKw: 24, marca: "Baxi" }),
  u("cald-duotec-28", "Caldera mixta de condensación Baxi Duo-Tec HT 28 kW", "Calderas", "generador", { cir: "NBAXCAMUDT28" }, { tipoEquipo: "caldera-mixta", potenciaKw: 28, marca: "Baxi" }),

  // --- Agua caliente sanitaria ---
  u("acs-hombask-270", "Bomba de calor ACS monobloc Gree Hombask 270 L", "ACS", "acs", { cl: "GRS15TD270AK" }, { tipoEquipo: "acs-monobloc", litros: 270, potenciaKw: 1.5, marca: "Gree" }),
  u("acs-gree-300", "Bomba de calor ACS monobloc Gree 300 L · 5 kW", "ACS", "acs", { cl: "GRS5TD300BK" }, { tipoEquipo: "acs-monobloc", litros: 300, potenciaKw: 5, marca: "Gree" }),
  u("acs-aquamaster-58", "Bomba de calor ACS split Aqua Master 5,8 kW", "ACS", "acs", { cl: "GNENEF60HWR3" }, { tipoEquipo: "acs-bomba", potenciaKw: 5.8, litros: 300, marca: "Water Split" }),
  u("acs-aquamaster-85", "Bomba de calor ACS split Aqua Master 8,5 kW", "ACS", "acs", { cl: "GNENEF85HWR3" }, { tipoEquipo: "acs-bomba", potenciaKw: 8.5, litros: 500, marca: "Water Split" }),
  u("acu-200", "Tanque acumulador de ACS 200 L", "ACS", "acs", { cl: "HWT20011002", cir: "NAWKOTI200" }, { tipoEquipo: "acumulador", litros: 200 }),
  u("acu-300", "Tanque acumulador de ACS 300 L", "ACS", "acs", { cl: "HWT30011002", cir: "NAWKOTI300" }, { tipoEquipo: "acumulador", litros: 300 }),
  u("acu-500", "Tanque acumulador de ACS 500 L", "ACS", "acs", { cl: "HWT50011002", cir: "NAWKOTI500" }, { tipoEquipo: "acumulador", litros: 500 }),
  u("bomba-sanitaria", "Bomba de recirculación sanitaria (anillo)", "ACS", "acs", { cl: "HXGPD257SB18" }),

  // --- Complementarios ---
  u("inercial-100", "Tanque inercial 100 L", "Hidráulica", "complementarios", { cl: "WEWBFHT100", cir: "NAWKOTI100" }),
  u("vaso-exp-18", "Vaso de expansión calefacción 18 L", "Hidráulica", "complementarios", { cl: "ZM130G01800" }),
  u("valv-seg", "Válvula de seguridad 3 bar", "Hidráulica", "complementarios", { cl: "TM1920005", cir: "NCAVS1/2P3B" }),
  u("filtro-mag", 'Filtro magnético 3/4" con esférica', "Hidráulica", "complementarios", { cl: "TM3150003", cir: "NCADFF1/2" }),
  u("valv-vaciado", 'Válvula de vaciado 1/2"', "Hidráulica", "complementarios", { cl: "TM2950001" }),
  u("valv-corte", 'Válvula esférica desmontable 1"', "Hidráulica", "complementarios", { cl: "RIESFERICAA" }),
  u("circuladora", "Bomba circuladora 25-6", "Hidráulica", "complementarios", { cl: "HXGPD256S180", cir: "NWIBCSRS256" }),
];

/** Todos los códigos de distribuidor que usa el catálogo base. */
export function codigosBase() {
  const out: Record<string, Set<string>> = { [DIST_CL]: new Set(), [DIST_CIR]: new Set() };
  const cod = (c: Cod | undefined) => (c == null ? undefined : typeof c === "string" ? c : c[0]);
  for (const i of CATALOGO_BASE) {
    const a = cod(i.cl);
    const b = cod(i.cir);
    if (a) out[DIST_CL].add(a);
    if (b) out[DIST_CIR].add(b);
  }
  return out;
}

export function armarItem(b: ItemBase, precios: Record<string, Record<string, number>>, fecha: string): CatalogItem {
  const { cl, cir, ...resto } = b;
  const codigos: Record<string, string> = {};
  const factores: Record<string, number> = {};
  const preciosItem: Record<string, number> = {};
  for (const [dist, c] of [[DIST_CL, cl], [DIST_CIR, cir]] as const) {
    if (c == null) continue;
    const [codigo, factor] = typeof c === "string" ? [c, 1] : c;
    codigos[dist] = codigo;
    if (factor !== 1) factores[dist] = factor;
    const p = precios[dist]?.[codigo];
    if (p) preciosItem[dist] = Math.round(p * factor * 100) / 100;
  }
  const disponibles = Object.entries(preciosItem).filter(([, v]) => v > 0);
  // Por defecto, Climatización (la que usa la empresa); si no lo tiene, el otro.
  const fuente = preciosItem[DIST_CL] ? DIST_CL : (disponibles[0]?.[0] ?? "manual");
  return {
    ...resto,
    codigos,
    factores,
    precios: preciosItem,
    fuente,
    precioManual: fuente === "manual" ? 0 : null,
    descuento: 0,
    actualizado: fecha,
  };
}
