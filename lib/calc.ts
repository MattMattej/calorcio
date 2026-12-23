import { CONFIG_DEFAULT } from "./defaults";
import type {
  Ajustes,
  Ambiente,
  BaseRegla,
  CatalogItem,
  Condicion,
  ConfigInstalacion,
  Cotizacion,
  GrupoPresupuesto,
  LineaMaterial,
  ParametrosCalculo,
  Regla,
  Sistema,
  TipoEquipo,
  Trabajo,
} from "./types";
import { uid } from "./util";

// ============================================================================
//  MOTOR DE CÁLCULO — sigue el "Procedimiento integral para el dimensionamiento
//  y presupuestación de sistemas de calefacción". Los números de sección
//  (§3.2, §4.3…) refieren a ese documento.
// ============================================================================

export const BASE_LABEL: Record<BaseRegla, { label: string; unidad: string; ayuda: string }> = {
  m2: { label: "por m² de losa radiante", unidad: "m²", ayuda: "Superficie de los ambientes con losa radiante." },
  perimetro: { label: "por metro de perímetro de losa", unidad: "m", ayuda: "Suma de perímetros de los ambientes con losa." },
  metrosCano: { label: "por metro de caño de losa", unidad: "m", ayuda: "Metros de caño de todos los circuitos, con la ida y vuelta al colector (§3.2)." },
  circuitos: { label: "por circuito de losa", unidad: "circ.", ayuda: "Circuitos calculados por largo (§3.3)." },
  colectores: { label: "por colector", unidad: "col.", ayuda: "Colectores definidos en el diseño (§3.5)." },
  termostatos: { label: "por termostato", unidad: "term.", ayuda: "Uno por planta o uno por sector, según el control elegido (§3.6)." },
  sectores: { label: "por sector térmico", unidad: "sect.", ayuda: "Sectores térmicos definidos en los ambientes (§2.1)." },
  radiadores: { label: "por radiador", unidad: "rad.", ayuda: "Cantidad de radiadores, ya divididos los grandes (§4.4)." },
  secciones: { label: "por sección de radiador", unidad: "secc.", ayuda: "Secciones totales (§4.3)." },
  metrosMulticapa: { label: "por metro de multicapa", unidad: "m", ayuda: "Cañería de distribución a radiadores (§4.6)." },
  fijo: { label: "fijo por obra", unidad: "obra", ayuda: "Una cantidad fija por obra." },
};

export const CONDICION_LABEL: Record<Condicion, string> = {
  siempre: "Siempre",
  losa: "Si hay losa radiante",
  radiadores: "Si hay radiadores",
  "colector-radiadores": "Radiadores con colector",
  bomba: "Solo con bomba de calor",
  caldera: "Solo con caldera",
  acs: "Solo si lleva ACS",
  "acs-bomba": "ACS con bomba de calor",
  "acs-split": "ACS split con acumulador",
  "acs-anillo": "ACS con anillo sanitario",
  sectorizado: "Control por sector",
  "sectorizado-bomba": "Por sector y con bomba de calor",
  espuma: "Si se cotiza la espuma",
};

export const GRUPO_LABEL: Record<GrupoPresupuesto, string> = {
  sistema: "Sistema de calefacción",
  generador: "Equipo generador",
  acs: "Agua caliente sanitaria",
  complementarios: "Materiales complementarios",
  aislacion: "Aislación (espuma y malla)",
};
export const GRUPOS: GrupoPresupuesto[] = ["sistema", "generador", "complementarios", "aislacion", "acs"];

// ---------- Normalización (cotizaciones viejas o datos incompletos) ----------

export function normalizarAmbiente(a: Partial<Ambiente>): Ambiente {
  return {
    id: a.id ?? uid(),
    nombre: a.nombre ?? "",
    nivel: a.nivel || "Planta baja",
    uso: a.uso ?? "",
    area: a.area ?? 0,
    perimetro: a.perimetro ?? 0,
    calefaccionar: a.calefaccionar ?? true,
    sector: a.sector ?? "",
    colector: a.colector ?? "",
    distanciaColector: a.distanciaColector ?? 0,
    separacionCm: a.separacionCm ?? 0,
    sistema: a.sistema ?? "",
    tipoPiso: a.tipoPiso ?? "",
    notas: a.notas ?? "",
    confianza: a.confianza ?? "alta",
  };
}

export function normalizarCotizacion(c: Cotizacion): Cotizacion {
  return {
    ...c,
    config: { ...CONFIG_DEFAULT, ...(c.config ?? {}) },
    analisis: c.analisis
      ? {
          ...c.analisis,
          colectores: c.analisis.colectores ?? [],
          ambientes: (c.analisis.ambientes ?? []).map(normalizarAmbiente),
        }
      : null,
    ubicaciones: c.ubicaciones ?? {},
    revision: c.revision ?? {},
    trabajos: c.trabajos ?? [],
    textos: c.textos ?? [],
    materiales: (c.materiales ?? []).map((l) => ({ ...l, grupo: l.grupo ?? "sistema" })),
  };
}

// ---------- Helpers ----------

export function ambientesActivos(ambientes: Ambiente[]) {
  return ambientes.filter((a) => a.calefaccionar && a.area > 0);
}

export const sectorDe = (a: Ambiente) => a.sector.trim() || a.nombre.trim() || "Sin nombre";
export const colectorDe = (a: Ambiente) => a.colector.trim() || `Colector ${a.nivel || "PB"}`;
/** Sistema de un ambiente: el de la obra, o el suyo si la obra es mixta. */
export const sistemaDe = (a: Ambiente, cfg: ConfigInstalacion): Sistema => (cfg.sistema === "mixto" ? a.sistema || "losa" : cfg.sistema);

export function precioEfectivo(item: CatalogItem): number {
  const base =
    item.fuente === "manual" && item.precioManual != null
      ? item.precioManual
      : item.precios[item.fuente] ?? Math.min(...Object.values(item.precios).filter((v) => v > 0), Infinity);
  const b = Number.isFinite(base) ? base : 0;
  return round2(b * (1 - (item.descuento || 0) / 100));
}

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}

const fmtN = (n: number) => n.toLocaleString("es-AR", { maximumFractionDigits: n < 10 ? 2 : 1 });

// ---------- Diseño ----------

export interface CircuitoLosa {
  ambienteId: string;
  nombre: string;
  nivel: string;
  sector: string;
  colector: string;
  area: number;
  separacionCm: number;
  distancia: number;
  distanciaEstimada: boolean;
  /** Caño dentro del ambiente: superficie ÷ separación (§3.2). */
  canoActivo: number;
  circuitos: number;
  /** Largo de cada circuito, con ida y vuelta al colector. */
  largoCircuito: number;
  largoTotal: number;
  potenciaW: number;
  alerta: string;
}

export interface RadiadorAmbiente {
  ambienteId: string;
  nombre: string;
  nivel: string;
  sector: string;
  colector: string;
  area: number;
  potenciaW: number;
  secciones: number;
  unidades: number;
  seccionesPorUnidad: number;
  potenciaInstaladaW: number;
  distancia: number;
  metrosMulticapa: number;
}

export interface ColectorResumen {
  nombre: string;
  nivel: string;
  sistema: Sistema;
  salidas: number;
  ambientes: string[];
  excede: boolean;
}

export interface TermostatoResumen {
  nombre: string;
  ambientes: string[];
}

export interface GeneradorElegido {
  /** Para qué sistema es (en obras mixtas va uno por sistema, porque trabajan a distinta temperatura). */
  sistema: Sistema | "todo";
  requeridoKw: number;
  item: CatalogItem | null;
  cantidad: number;
  alcanza: boolean;
}

export interface Diseno {
  config: ConfigInstalacion;
  activos: Ambiente[];
  m2: number;
  m2Losa: number;
  m2Radiadores: number;
  hayLosa: boolean;
  hayRadiadores: boolean;
  losa: CircuitoLosa[];
  radiadores: RadiadorAmbiente[];
  colectores: ColectorResumen[];
  termostatos: TermostatoResumen[];
  potenciaW: number;
  requeridoKw: number;
  generadores: GeneradorElegido[];
  /** El primer generador (atajo para pantallas que muestran uno). */
  generador: CatalogItem | null;
  generadorAuto: boolean;
  generadorAlcanza: boolean;
  candidatosGenerador: CatalogItem[];
  /** ACS (§6). */
  acsTipo: "monobloc" | "split" | "caldera" | null;
  litrosAcs: number;
  equipoAcs: CatalogItem | null;
  acumulador: CatalogItem | null;
  acumuladorAlcanza: boolean;
  modeloRadiador: CatalogItem | null;
  metricas: Record<BaseRegla, number>;
}

/** §3.2–3.3: largo activo = superficie ÷ separación; se divide en circuitos hasta que cada uno (con ida y vuelta al colector) no pase el máximo. */
export function calcularCircuitos(area: number, sepCm: number, distancia: number, p: ParametrosCalculo) {
  const canoActivo = area / Math.max(0.05, sepCm / 100);
  const conexion = 2 * distancia;
  let n = 1;
  while (canoActivo / n + conexion > p.largoMaximo && n < 40) n++;
  const largoCircuito = canoActivo / n + conexion;
  let alerta = "";
  if (conexion >= p.largoMaximo) alerta = "El colector está demasiado lejos: solo la ida y vuelta supera el largo máximo.";
  else if (largoCircuito > p.largoMaximo) alerta = "No se pudo dividir respetando el largo máximo.";
  return { canoActivo, circuitos: n, largoCircuito, largoTotal: largoCircuito * n, alerta };
}

function elegirMinimo<T>(items: T[], valor: (t: T) => number, requerido: number) {
  const orden = [...items].sort((a, b) => valor(a) - valor(b));
  const ok = orden.find((t) => valor(t) >= requerido);
  return { item: ok ?? orden.at(-1) ?? null, alcanza: !!ok };
}

/** El equipo más chico que alcanza; si ninguno alcanza solo, se usan 2, 3 o 4 iguales. */
function elegirEquipos(candidatos: CatalogItem[], requeridoKw: number) {
  if (!candidatos.length) return { item: null, cantidad: 0, alcanza: false };
  for (let n = 1; n <= 4; n++) {
    const r = elegirMinimo(candidatos, (i) => i.potenciaKw ?? 0, requeridoKw / n);
    if (r.alcanza) return { item: r.item, cantidad: n, alcanza: true };
  }
  const max = elegirMinimo(candidatos, (i) => i.potenciaKw ?? 0, Infinity).item;
  return { item: max, cantidad: 4, alcanza: false };
}

/** Colectores físicos para un colector de N salidas: el más chico que alcanza, o varios si hace falta. */
export function elegirColectores(catalogo: CatalogItem[], tipo: TipoEquipo, salidas: number) {
  const cands = catalogo.filter((i) => i.tipoEquipo === tipo && (i.salidas ?? 0) > 0).sort((a, b) => (a.salidas ?? 0) - (b.salidas ?? 0));
  const out: CatalogItem[] = [];
  if (!cands.length || salidas <= 0) return out;
  let resto = salidas;
  const max = cands.at(-1)!;
  while (resto > (max.salidas ?? 0)) {
    out.push(max);
    resto -= max.salidas ?? 0;
  }
  out.push(cands.find((c) => (c.salidas ?? 0) >= resto) ?? max);
  return out;
}

export function calcularDiseno(c: Cotizacion, p: ParametrosCalculo, catalogo: CatalogItem[]): Diseno {
  const cfg = { ...CONFIG_DEFAULT, ...(c.config ?? {}) };
  const activos = ambientesActivos((c.analisis?.ambientes ?? []).map(normalizarAmbiente));
  const conLosa = activos.filter((a) => sistemaDe(a, cfg) === "losa");
  const conRad = activos.filter((a) => sistemaDe(a, cfg) === "radiadores");
  const m2 = activos.reduce((s, a) => s + a.area, 0);
  const m2Losa = conLosa.reduce((s, a) => s + a.area, 0);
  const m2Radiadores = conRad.reduce((s, a) => s + a.area, 0);
  const perimetroLosa = conLosa.reduce((s, a) => s + (a.perimetro || 0), 0);

  const dist = (a: Ambiente) => (a.distanciaColector > 0 ? a.distanciaColector : p.distanciaColectorDefault);

  // Losa (§3)
  const losa: CircuitoLosa[] = conLosa.map((a) => {
    const sep = a.separacionCm || cfg.separacionCm;
    const d = dist(a);
    const r = calcularCircuitos(a.area, sep, d, p);
    return {
      ambienteId: a.id,
      nombre: a.nombre || "Sin nombre",
      nivel: a.nivel,
      sector: sectorDe(a),
      colector: colectorDe(a),
      area: a.area,
      separacionCm: sep,
      distancia: d,
      distanciaEstimada: !(a.distanciaColector > 0),
      ...r,
      potenciaW: a.area * cfg.demandaWm2,
    };
  });

  // Radiadores (§4)
  const modeloRadiador = catalogo.find((i) => i.id === cfg.modeloRadiador && i.tipoEquipo === "radiador") ?? catalogo.find((i) => i.tipoEquipo === "radiador") ?? null;
  const wSecc = modeloRadiador?.wPorSeccion || 0;
  const radiadores: RadiadorAmbiente[] = conRad.map((a) => {
    const potenciaW = a.area * cfg.demandaRadiadoresWm2;
    const secciones = wSecc > 0 ? Math.ceil(potenciaW / wSecc) : 0;
    const unidades = secciones > p.maxSecciones ? Math.ceil(secciones / p.maxSecciones) : secciones > 0 ? 1 : 0;
    const seccionesPorUnidad = unidades ? Math.ceil(secciones / unidades) : 0;
    const d = dist(a);
    const puntoAPunto = 2 * d * unidades;
    return {
      ambienteId: a.id,
      nombre: a.nombre || "Sin nombre",
      nivel: a.nivel,
      sector: sectorDe(a),
      colector: colectorDe(a),
      area: a.area,
      potenciaW,
      secciones: seccionesPorUnidad * unidades,
      unidades,
      seccionesPorUnidad,
      potenciaInstaladaW: seccionesPorUnidad * unidades * wSecc,
      distancia: d,
      metrosMulticapa: cfg.distribucion === "colector" ? puntoAPunto : puntoAPunto * p.factorRamificado,
    };
  });

  // Colectores (§3.5 / §4.6)
  const mapaCol = new Map<string, ColectorResumen>();
  const filas = [
    ...losa.map((l) => ({ col: l.colector, nivel: l.nivel, salidas: l.circuitos, nombre: l.nombre, sistema: "losa" as Sistema })),
    ...(cfg.distribucion === "colector" ? radiadores.map((r) => ({ col: r.colector, nivel: r.nivel, salidas: r.unidades, nombre: r.nombre, sistema: "radiadores" as Sistema })) : []),
  ];
  for (const f of filas) {
    const k = `${f.sistema}|${f.col}`;
    const cur = mapaCol.get(k) ?? { nombre: f.col, nivel: f.nivel, sistema: f.sistema, salidas: 0, ambientes: [], excede: false };
    cur.salidas += f.salidas;
    cur.ambientes.push(f.nombre);
    mapaCol.set(k, cur);
  }
  const colectores = [...mapaCol.values()].map((col) => ({ ...col, excede: col.salidas > p.salidasPorColector }));

  // Termostatos (§3.6)
  const mapaTerm = new Map<string, string[]>();
  for (const a of activos) {
    const k = cfg.control === "planta" ? a.nivel || "Planta baja" : sectorDe(a);
    mapaTerm.set(k, [...(mapaTerm.get(k) ?? []), a.nombre || "Sin nombre"]);
  }
  const termostatos = [...mapaTerm.entries()].map(([nombre, ambientes]) => ({ nombre, ambientes }));
  const sectores = new Set(activos.map(sectorDe)).size;

  // Potencia y generador (§3.7, §4.1, §5)
  const wLosa = m2Losa * cfg.demandaWm2;
  const wRad = m2Radiadores * cfg.demandaRadiadoresWm2;
  const potenciaW = wLosa + wRad;
  const conMargen = (w: number) => (w / 1000) * (1 + (p.margenGenerador || 0) / 100);
  const requeridoKw = conMargen(potenciaW);
  const fase = cfg.fase === "ambas" ? "mono" : cfg.fase;
  const tipos: TipoEquipo[] =
    cfg.generador === "bomba" ? ["bomba"] : cfg.acs ? ["caldera-mixta"] : ["caldera", "caldera-mixta"];
  let candidatosGenerador = catalogo.filter((i) => tipos.includes(i.tipoEquipo ?? "") && (i.potenciaKw ?? 0) > 0);
  if (cfg.generador === "bomba") {
    const deFase = candidatosGenerador.filter((i) => !i.fase || i.fase === fase);
    if (deFase.length) candidatosGenerador = deFase;
  }
  const manual = cfg.generadorElegido ? catalogo.find((i) => i.id === cfg.generadorElegido) ?? null : null;
  // En obras mixtas con bomba de calor: un equipo por sistema (la losa trabaja a 35–40 °C y los radiadores a 55–65 °C).
  const porSistema = cfg.generador === "bomba" && m2Losa > 0 && m2Radiadores > 0;
  const tramos: { sistema: GeneradorElegido["sistema"]; kw: number }[] = porSistema
    ? [
        { sistema: "losa", kw: conMargen(wLosa) },
        { sistema: "radiadores", kw: conMargen(wRad) },
      ]
    : [{ sistema: "todo", kw: requeridoKw }];
  const generadores: GeneradorElegido[] = activos.length
    ? tramos.map((t) => {
        if (manual) {
          const n = Math.max(1, Math.ceil(t.kw / Math.max(0.1, manual.potenciaKw ?? 0)));
          return { sistema: t.sistema, requeridoKw: t.kw, item: manual, cantidad: n, alcanza: (manual.potenciaKw ?? 0) * n >= t.kw };
        }
        const e = elegirEquipos(candidatosGenerador, t.kw);
        return { sistema: t.sistema, requeridoKw: t.kw, ...e };
      })
    : [];

  // ACS (§6)
  let acsTipo: Diseno["acsTipo"] = null;
  let equipoAcs: CatalogItem | null = null;
  let acumulador: CatalogItem | null = null;
  let acumuladorAlcanza = true;
  const litrosAcs = cfg.acs ? cfg.acsPersonas * p.litrosPorPersona : 0;
  if (cfg.acs) {
    if (cfg.generador === "caldera") acsTipo = "caldera";
    else {
      acsTipo = cfg.acsTipo === "split" ? "split" : "monobloc";
      if (acsTipo === "monobloc") {
        const r = elegirMinimo(catalogo.filter((i) => i.tipoEquipo === "acs-monobloc" && (i.litros ?? 0) > 0), (i) => i.litros ?? 0, litrosAcs);
        equipoAcs = r.item;
        acumuladorAlcanza = r.alcanza;
      } else {
        const a = elegirMinimo(catalogo.filter((i) => i.tipoEquipo === "acumulador" && (i.litros ?? 0) > 0), (i) => i.litros ?? 0, litrosAcs);
        acumulador = a.item;
        acumuladorAlcanza = a.alcanza;
        const litrosTanque = acumulador?.litros ?? litrosAcs;
        equipoAcs = elegirMinimo(catalogo.filter((i) => i.tipoEquipo === "acs-bomba"), (i) => i.litros ?? 0, litrosTanque).item;
      }
    }
  }

  const metricas: Record<BaseRegla, number> = {
    m2: m2Losa,
    perimetro: perimetroLosa,
    metrosCano: losa.reduce((s, l) => s + l.largoTotal, 0),
    circuitos: losa.reduce((s, l) => s + l.circuitos, 0),
    colectores: colectores.length,
    termostatos: termostatos.length,
    sectores,
    radiadores: radiadores.reduce((s, r) => s + r.unidades, 0),
    secciones: radiadores.reduce((s, r) => s + r.secciones, 0),
    metrosMulticapa: radiadores.reduce((s, r) => s + r.metrosMulticapa, 0),
    fijo: activos.length ? 1 : 0,
  };

  return {
    config: cfg,
    activos,
    m2,
    m2Losa,
    m2Radiadores,
    hayLosa: losa.length > 0,
    hayRadiadores: radiadores.length > 0,
    losa,
    radiadores,
    colectores,
    termostatos,
    potenciaW,
    requeridoKw,
    generadores,
    generador: generadores[0]?.item ?? null,
    generadorAuto: !manual,
    generadorAlcanza: generadores.length > 0 && generadores.every((g) => g.alcanza),
    candidatosGenerador,
    acsTipo,
    litrosAcs,
    equipoAcs,
    acumulador,
    acumuladorAlcanza,
    modeloRadiador,
    metricas,
  };
}

/** Huella del diseño: si cambia, los materiales generados quedaron desactualizados. */
export function firmaDiseno(d: Diseno) {
  const c = d.config;
  return JSON.stringify([
    c.sistema,
    c.generador,
    c.fase,
    c.acs,
    c.acsTipo,
    c.acsAnillo,
    c.espuma,
    c.control,
    c.distribucion,
    d.modeloRadiador?.id,
    d.generadores.map((g) => `${g.item?.id}x${g.cantidad}`),
    d.equipoAcs?.id,
    d.acumulador?.id,
    d.colectores.map((x) => x.salidas),
    Object.values(d.metricas).map((v) => Math.round(v * 10)),
  ]);
}

export function cumpleCondicion(cond: Condicion, d: Diseno) {
  const cfg = d.config;
  switch (cond) {
    case "siempre":
      return true;
    case "losa":
      return d.hayLosa;
    case "radiadores":
      return d.hayRadiadores;
    case "colector-radiadores":
      return d.hayRadiadores && cfg.distribucion === "colector";
    case "bomba":
      return cfg.generador === "bomba";
    case "caldera":
      return cfg.generador === "caldera";
    case "acs":
      return cfg.acs;
    case "acs-bomba":
      return cfg.acs && cfg.generador === "bomba";
    case "acs-split":
      return d.acsTipo === "split";
    case "acs-anillo":
      return d.acsTipo === "split" && cfg.acsAnillo;
    case "sectorizado":
      return cfg.control === "sector";
    case "sectorizado-bomba":
      return cfg.control === "sector" && cfg.generador === "bomba";
    case "espuma":
      return d.hayLosa && cfg.espuma !== "no";
  }
}

// ---------- Materiales (§7) ----------

function lineaDeItem(item: CatalogItem, cantidad: number, detalle: string, origen: LineaMaterial["origen"]): LineaMaterial {
  return {
    id: uid(),
    itemId: item.id,
    grupo: item.grupo ?? "sistema",
    descripcion: item.nombre,
    unidad: item.unidadVenta,
    detalle,
    cantidad,
    precioUnitario: precioEfectivo(item),
    descuento: 0,
    origen,
  };
}

export function generarMateriales(c: Cotizacion, reglas: Regla[], catalogo: CatalogItem[], p: ParametrosCalculo): LineaMaterial[] {
  const d = calcularDiseno(c, p, catalogo);
  if (!d.activos.length) return [];
  const m = d.metricas;
  const porItem = new Map<string, LineaMaterial>();
  const lineas: LineaMaterial[] = [];
  const sumar = (item: CatalogItem, cantidad: number, detalle: string, origen: LineaMaterial["origen"]) => {
    const prev = porItem.get(item.id);
    if (prev) {
      prev.cantidad += cantidad;
      prev.detalle += ` · ${detalle}`;
      return;
    }
    const l = lineaDeItem(item, cantidad, detalle, origen);
    porItem.set(item.id, l);
    lineas.push(l);
  };

  for (const r of reglas) {
    if (!r.activa || !cumpleCondicion(r.cuando ?? "siempre", d)) continue;
    const item = catalogo.find((x) => x.id === r.itemId);
    if (!item) continue;
    const baseVal = m[r.base];
    if (!baseVal) continue;
    const bruto = baseVal * r.factor * (1 + (r.desperdicio || 0) / 100);
    const contenido = item.contenido > 0 ? item.contenido : 1;
    const cantidad = Math.ceil(round2(bruto / contenido));
    const bl = BASE_LABEL[r.base];
    let detalle = r.base === "fijo" ? `${fmtN(r.factor)} ${item.unidadBase} por obra` : `${fmtN(baseVal)} ${bl.unidad} × ${fmtN(r.factor)}`;
    if (r.desperdicio) detalle += ` + ${r.desperdicio}%`;
    if (contenido !== 1 || r.base !== "fijo") detalle += ` = ${fmtN(bruto)} ${item.unidadBase}`;
    if (contenido !== 1) detalle += ` → ${cantidad} × ${item.unidadVenta}`;
    sumar(item, cantidad, detalle, "regla");
  }

  // Equipos elegidos por el cálculo
  for (const col of d.colectores) {
    for (const item of elegirColectores(catalogo, col.sistema === "losa" ? "colector" : "colector-rad", col.salidas)) {
      sumar(item, 1, `${col.nombre}: ${col.salidas} salidas`, "equipo");
    }
  }
  if (d.hayRadiadores && d.modeloRadiador && m.secciones) {
    sumar(d.modeloRadiador, m.secciones, `${m.radiadores} radiadores · ${m.secciones} secciones de ${d.modeloRadiador.wPorSeccion} W`, "equipo");
  }
  for (const g of d.generadores) {
    if (!g.item) continue;
    const para = g.sistema === "todo" ? "" : ` (${g.sistema === "losa" ? "losa radiante" : "radiadores"})`;
    sumar(g.item, g.cantidad, `Necesario${para}: ${fmtN(g.requeridoKw)} kW · ${g.cantidad > 1 ? `${g.cantidad} equipos` : "equipo"} de ${fmtN(g.item.potenciaKw ?? 0)} kW`, "equipo");
  }
  if (d.equipoAcs) {
    sumar(d.equipoAcs, 1, `${d.config.acsPersonas} personas × ${p.litrosPorPersona} L = ${d.litrosAcs} L`, "equipo");
  }
  if (d.acumulador) {
    sumar(d.acumulador, 1, `${d.litrosAcs} L necesarios → tanque de ${d.acumulador.litros} L`, "equipo");
  }

  // Elementos que detectó la IA, asociados a un ítem que no está ya incluido
  for (const el of c.analisis?.elementos ?? []) {
    if (!el.sku || !el.cantidad) continue;
    const item = catalogo.find((x) => x.sku.toLowerCase() === el.sku.toLowerCase());
    if (!item || porItem.has(item.id)) continue;
    sumar(item, el.cantidad, `Detectado en el plano: ${el.descripcion || el.tipo}${el.ubicacion ? ` (${el.ubicacion})` : ""}`, "ia");
  }

  const orden = (g: GrupoPresupuesto) => GRUPOS.indexOf(g);
  return lineas.sort((a, b) => orden(a.grupo) - orden(b.grupo));
}

// ---------- Totales ----------

export interface Totales {
  materiales: number;
  porGrupo: Record<GrupoPresupuesto, number>;
  manoObra: number;
  subtotal: number;
  descuento: number;
  neto: number;
  iva: number;
  total: number;
}

export function lineaTotal(l: { cantidad: number; precioUnitario: number; descuento?: number }) {
  return round2(l.cantidad * l.precioUnitario * (1 - (l.descuento || 0) / 100));
}

export function costoPorGrupo(lineas: LineaMaterial[]) {
  const porGrupo: Record<GrupoPresupuesto, number> = { sistema: 0, generador: 0, acs: 0, complementarios: 0, aislacion: 0 };
  for (const l of lineas) porGrupo[l.grupo ?? "sistema"] += lineaTotal(l);
  return porGrupo;
}

/** Costos internos (materiales a precio de proveedor + mano de obra). */
export function calcularTotales(c: Cotizacion, ivaPct: number): Totales {
  const porGrupo = costoPorGrupo(c.materiales);
  const materiales = Object.values(porGrupo).reduce((s, v) => s + v, 0);
  const manoObra = c.manoObra.reduce((s, l) => s + lineaTotal(l), 0);
  const subtotal = materiales + manoObra;
  const descuento = round2(subtotal * ((c.descuentoGlobal || 0) / 100));
  const neto = subtotal - descuento;
  const iva = c.aplicarIva ? round2(neto * (ivaPct / 100)) : 0;
  return { materiales, porGrupo, manoObra, subtotal, descuento, neto, iva, total: neto + iva };
}

// ---------- Precios de los trabajos (lo que ve el cliente) ----------

/** Grupos de materiales que forman cada trabajo. */
const GRUPOS_CALEF = (espumaIncluida: boolean): GrupoPresupuesto[] =>
  espumaIncluida ? ["sistema", "generador", "complementarios", "aislacion"] : ["sistema", "generador", "complementarios"];

export const precioTrabajo = (t: Trabajo) => (t.precio ?? t.sugerido);

/** Precio sugerido: costo × (1 + margen) + mano de obra, redondeado para arriba. */
export function sugerirPrecio(costo: number, manoObra: number, a: Pick<Ajustes, "margen" | "redondeo">) {
  const bruto = costo * (1 + (a.margen || 0) / 100) + manoObra;
  const r = a.redondeo > 0 ? a.redondeo : 1;
  return bruto > 0 ? Math.ceil(bruto / r - 1e-9) * r : 0;
}

const sumaGrupos = (pg: Record<GrupoPresupuesto, number>, gs: GrupoPresupuesto[]) => gs.reduce((s, g) => s + pg[g], 0);

/**
 * Arma los renglones de "Precios de los trabajos".
 * - El trabajo base usa los materiales tal como quedaron en el presupuesto (con lo que se haya editado).
 * - Las alternativas (trifásica, ACS con anillo) y los opcionales (sectorización) se calculan
 *   rearmando el diseño con esa variante y sumando la diferencia de costo.
 * - Se respetan los precios y tildes que el usuario ya cambió.
 */
export function generarTrabajos(c: Cotizacion, reglas: Regla[], catalogo: CatalogItem[], p: ParametrosCalculo, ajustes: Ajustes): Trabajo[] {
  const cfg = { ...CONFIG_DEFAULT, ...c.config };
  const d = calcularDiseno(c, p, catalogo);
  if (!d.activos.length) return [];
  const previos = new Map((c.trabajos ?? []).map((t) => [t.clave, t]));
  const mo = (clave: string) =>
    c.manoObra.filter((l) => (l.trabajo || "calefaccion") === clave).reduce((s, l) => s + lineaTotal(l), 0);
  const base = costoPorGrupo(c.materiales);
  const auto = costoPorGrupo(generarMateriales(c, reglas, catalogo, p));
  const variante = (patch: Partial<ConfigInstalacion>) => costoPorGrupo(generarMateriales({ ...c, config: { ...cfg, ...patch } }, reglas, catalogo, p));
  const calef = GRUPOS_CALEF(cfg.espuma === "incluida" && d.hayLosa);
  const out: Trabajo[] = [];
  const add = (clave: string, titulo: string, tipo: Trabajo["tipo"], costo: number, manoObra: number, detalle: string) => {
    const prev = previos.get(clave);
    const sugerido = sugerirPrecio(costo, manoObra, ajustes);
    out.push({ clave, titulo, tipo, costo: round2(costo), manoObra: round2(manoObra), sugerido, precio: prev?.precio ?? null, detalle, incluir: prev?.incluir ?? true });
  };
  const nGen = d.generadores.reduce((s, g) => s + g.cantidad, 0);

  // Calefacción (y su alternativa trifásica)
  const costoCalef = sumaGrupos(base, calef);
  const dobleFase = cfg.generador === "bomba" && cfg.fase === "ambas";
  add("calefaccion", dobleFase ? "Calefacción monofásica" : "Sistema de calefacción", "incluido", costoCalef, mo("calefaccion"),
    `Materiales y equipos ${money0(costoCalef)} + ${ajustes.margen}% + mano de obra`);
  if (dobleFase) {
    const tri = variante({ fase: "tri" });
    const delta = sumaGrupos(tri, calef) - sumaGrupos(auto, calef);
    add("calefaccion-tri", "Calefacción trifásica", "alternativa", costoCalef + delta, mo("calefaccion") + mo("calefaccion-tri"),
      `Igual que la monofásica, con ${nGen > 1 ? `${nGen} bombas trifásicas` : "bomba trifásica"} (${delta >= 0 ? "+" : ""}${money0(delta)} de costo)`);
  }

  // Sectorización por ambiente como opcional
  if (cfg.control === "planta" && cfg.ofrecerSectorizacion) {
    const sec = variante({ control: "sector" });
    const delta = Math.max(0, sumaGrupos(sec, calef) - sumaGrupos(auto, calef));
    const dSec = calcularDiseno({ ...c, config: { ...cfg, control: "sector" } }, p, catalogo);
    add("sectorizacion", "Sectorización de calefacción", "opcional", delta, mo("sectorizacion"),
      `${dSec.termostatos.length} termostatos (uno por sector) en lugar de ${d.termostatos.length}, con actuadores${cfg.generador === "bomba" ? " y tanque inercial" : ""}`);
  }

  // Espuma de alta densidad aparte
  if (d.hayLosa && cfg.espuma === "opcional") {
    add("espuma", "Instalación de espuma de alta densidad", "opcional", base.aislacion, mo("espuma"), `${fmtN(d.m2Losa)} m² de espuma y malla`);
  }

  // Agua caliente sanitaria
  if (cfg.acs && cfg.generador === "bomba") {
    if (cfg.acsTipo === "ambas") {
      add("acs-monobloc", "Agua caliente sin anillo sanitario", "alternativa", base.acs, mo("acs") + mo("acs-monobloc"), "Bomba de calor de ACS con tanque incorporado");
      const sp = variante({ acsTipo: "split", acsAnillo: true });
      add("acs-split", "Agua caliente compatible con anillo sanitario", "alternativa", sp.acs, mo("acs") + mo("acs-split"), "Bomba de calor split, tanque acumulador y bomba del anillo");
    } else {
      add("acs", "Agua caliente sanitaria", "incluido", base.acs, mo("acs"), d.acsTipo === "split" ? "Bomba de calor split con tanque acumulador" : "Bomba de calor de ACS con tanque incorporado");
    }
  }

  // Renglones agregados a mano que ya estaban
  for (const t of c.trabajos ?? []) if (t.clave.startsWith("manual-")) out.push(t);
  return out;
}

const money0 = (n: number) => `USD ${Math.round(n).toLocaleString("es-AR")}`;

/** Total de los trabajos incluidos (sin alternativas ni opcionales). */
export function totalTrabajos(c: Cotizacion) {
  return (c.trabajos ?? []).filter((t) => t.incluir && t.tipo === "incluido").reduce((s, t) => s + precioTrabajo(t), 0);
}

// ---------- Revisión final (§9) ----------

export type EstadoCheck = "ok" | "alerta" | "manual";
export interface Check {
  id: string;
  texto: string;
  estado: EstadoCheck;
  detalle: string;
}

export function verificaciones(c: Cotizacion, d: Diseno, p: ParametrosCalculo): Check[] {
  const amb = (c.analisis?.ambientes ?? []).map(normalizarAmbiente);
  const out: Check[] = [];
  const add = (id: string, texto: string, ok: boolean | null, detalle: string) =>
    out.push({ id, texto, estado: ok == null ? "manual" : ok ? "ok" : "alerta", detalle });

  const sinNombre = d.activos.filter((a) => !a.nombre.trim()).length;
  add("ambientes", "Todos los ambientes calefaccionados están identificados", d.activos.length > 0 && !sinNombre,
    d.activos.length ? (sinNombre ? `${sinNombre} ambiente(s) sin nombre.` : `${d.activos.length} ambientes.`) : "No hay ambientes para calefaccionar.");

  const sinArea = amb.filter((a) => a.calefaccionar && !(a.area > 0)).length;
  const baja = d.activos.filter((a) => a.confianza === "baja").length;
  add("superficies", "Las superficies son correctas", !sinArea && !baja,
    sinArea ? `${sinArea} ambiente(s) sin superficie.` : baja ? `${baja} superficie(s) estimadas con confianza baja: revisalas.` : `Total: ${fmtN(d.m2)} m².`);

  const rangoLosa = !d.hayLosa || (d.config.demandaWm2 >= 75 && d.config.demandaWm2 <= 100);
  const rangoRad = !d.hayRadiadores || (d.config.demandaRadiadoresWm2 >= 90 && d.config.demandaRadiadoresWm2 <= 120);
  add("potencias", "Las potencias son coherentes con las superficies", rangoLosa && rangoRad,
    [
      d.hayLosa ? `Losa: ${d.config.demandaWm2} W/m² (referencia 75–100)` : "",
      d.hayRadiadores ? `Radiadores: ${d.config.demandaRadiadoresWm2} W/m² (referencia 100)` : "",
    ].filter(Boolean).join(" · ") + ` → ${fmtN(d.potenciaW / 1000)} kW.`);

  if (d.hayLosa) {
    const largos = d.losa.filter((l) => l.largoCircuito > p.largoMaximo || l.alerta);
    add("circuitos", "Los circuitos respetan el largo previsto", !largos.length,
      largos.length ? `Revisar: ${largos.map((l) => l.nombre).join(", ")}.` : `${d.metricas.circuitos} circuitos, todos de hasta ${p.largoMaximo} m.`);
    const estimadas = d.losa.filter((l) => l.distanciaEstimada).length;
    add("conexiones", "Las conexiones al colector están contempladas", !estimadas,
      estimadas ? `${estimadas} ambiente(s) usan la distancia por defecto (${p.distanciaColectorDefault} m). Cargá la distancia real.` : "Cada circuito incluye su ida y vuelta.");
  }

  if (d.colectores.length) {
    const excede = d.colectores.filter((x) => x.excede);
    const salidas = d.colectores.reduce((s, x) => s + x.salidas, 0);
    const esperado = d.metricas.circuitos + (d.config.distribucion === "colector" ? d.metricas.radiadores : 0);
    add("salidas", "Las salidas de los colectores coinciden con los circuitos", !excede.length && salidas === esperado,
      excede.length ? `${excede.map((x) => x.nombre).join(", ")} supera(n) ${p.salidasPorColector} salidas: agregá otro colector.` : `${salidas} salidas en ${d.colectores.length} colector(es).`);
    const sinUbic = d.colectores.filter((x) => !c.ubicaciones?.[`col:${x.nombre}`]?.trim()).length;
    add("ubic-colector", "Los colectores tienen una ubicación accesible y central", sinUbic ? false : null,
      sinUbic ? `Falta definir la ubicación de ${sinUbic} colector(es).` : "Confirmá: accesible, fuera de dormitorios y baños, pared con espesor para la caja, lejos del tablero.");
  }

  add("termostatos", "Los termostatos controlan los sectores previstos", d.termostatos.length > 0,
    `${d.termostatos.length} termostato(s), control ${d.config.control === "planta" ? "por planta" : "por sector"}.`);

  if (d.hayRadiadores) {
    const falta = d.radiadores.filter((r) => r.potenciaInstaladaW < r.potenciaW).length;
    add("radiadores", "La potencia de los radiadores cubre la demanda de cada ambiente", !!d.modeloRadiador?.wPorSeccion && !falta,
      d.modeloRadiador?.wPorSeccion ? `${d.metricas.radiadores} radiadores, ${d.metricas.secciones} secciones de ${d.modeloRadiador.wPorSeccion} W (valor aproximado: verificar con la tabla del fabricante).` : "El modelo de radiador no tiene W por sección cargados.");
    add("regimen", "Los radiadores son compatibles con el régimen de temperaturas", null,
      "Verificar en la tabla del fabricante las temperaturas de impulsión, retorno y ambiente de la potencia declarada.");
    add("diametros", "Los diámetros de cañería son adecuados para los caudales", null,
      d.config.distribucion === "ramificado" ? "En distribución ramificada, dimensionar cada tramo con las tablas de caudal." : "Verificar con las tablas de dimensionamiento.");
  }

  add("generador", "El equipo generador tiene capacidad suficiente", d.generadorAlcanza,
    d.generadores.length
      ? d.generadores
          .map((g) => `${g.sistema === "todo" ? "" : `${g.sistema === "losa" ? "Losa" : "Radiadores"}: `}necesario ${fmtN(g.requeridoKw)} kW · ${g.item ? `${g.cantidad > 1 ? `${g.cantidad} × ` : ""}${g.item.nombre}` : "sin equipo en el catálogo"}`)
          .join(" · ")
      : "No hay equipos cargados en el catálogo para este tipo.");

  const tieneComplementarios = c.materiales.some((l) => l.grupo === "complementarios");
  add("hidraulica", "Están los componentes hidráulicos y de regulación", tieneComplementarios,
    tieneComplementarios ? "Revisá que no dupliquen elementos que el generador ya trae (vaso, válvula de seguridad, bomba)." : "No hay materiales complementarios en el presupuesto.");

  if (d.config.acs) {
    const ok = c.materiales.some((l) => l.grupo === "acs") || d.generador?.tipoEquipo === "caldera-mixta";
    add("acs", "Están los elementos de ACS", ok && d.acumuladorAlcanza,
      d.acsTipo === "caldera" ? "Caldera mixta para calefacción y ACS." : `${d.litrosAcs} L necesarios · ${d.equipoAcs?.nombre ?? "sin equipo"}${d.acumulador ? ` + ${d.acumulador.nombre}` : ""}.`);
  }

  const ids = c.materiales.map((l) => l.itemId).filter(Boolean);
  const dup = ids.length !== new Set(ids).size;
  add("duplicados", "No hay componentes duplicados ni faltantes", dup ? false : null,
    dup ? "Hay ítems repetidos en el presupuesto." : "Recorré el listado una vez más antes de enviar.");

  const sinPrecio = c.materiales.filter((l) => !(l.precioUnitario > 0)).length;
  if (sinPrecio) add("precios", "Todos los materiales tienen precio", false, `${sinPrecio} ítem(s) sin precio (ej: la malla no está en las webs). Cargalos en el catálogo.`);

  return out;
}
