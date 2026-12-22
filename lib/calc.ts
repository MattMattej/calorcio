import { CONFIG_DEFAULT } from "./defaults";
import type {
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
} from "./types";
import { uid } from "./util";

// ============================================================================
//  MOTOR DE CÁLCULO — sigue el "Procedimiento integral para el dimensionamiento
//  y presupuestación de sistemas de calefacción". Los números de sección
//  (§3.2, §4.3…) refieren a ese documento.
// ============================================================================

export const BASE_LABEL: Record<BaseRegla, { label: string; unidad: string; ayuda: string }> = {
  m2: { label: "por m² calefaccionado", unidad: "m²", ayuda: "Superficie total calefaccionada." },
  perimetro: { label: "por metro de perímetro", unidad: "m", ayuda: "Suma de perímetros de los ambientes calefaccionados." },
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
  losa: "Solo losa radiante",
  radiadores: "Solo radiadores",
  "colector-radiadores": "Radiadores con colector",
  bomba: "Solo con bomba de calor",
  caldera: "Solo con caldera",
  acs: "Solo si lleva ACS",
  "acs-bomba": "ACS con bomba de calor",
};

export const GRUPO_LABEL: Record<GrupoPresupuesto, string> = {
  sistema: "Sistema de calefacción",
  generador: "Equipo generador",
  acs: "Agua caliente sanitaria",
  complementarios: "Materiales complementarios",
};
export const GRUPOS: GrupoPresupuesto[] = ["sistema", "generador", "acs", "complementarios"];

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
    materiales: (c.materiales ?? []).map((l) => ({ ...l, grupo: l.grupo ?? "sistema" })),
  };
}

// ---------- Helpers ----------

export function ambientesActivos(ambientes: Ambiente[]) {
  return ambientes.filter((a) => a.calefaccionar && a.area > 0);
}

export const sectorDe = (a: Ambiente) => a.sector.trim() || a.nombre.trim() || "Sin nombre";
export const colectorDe = (a: Ambiente) => a.colector.trim() || `Colector ${a.nivel || "PB"}`;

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
  salidas: number;
  ambientes: string[];
  excede: boolean;
}

export interface TermostatoResumen {
  nombre: string;
  ambientes: string[];
}

export interface Diseno {
  config: ConfigInstalacion;
  activos: Ambiente[];
  m2: number;
  losa: CircuitoLosa[];
  radiadores: RadiadorAmbiente[];
  colectores: ColectorResumen[];
  termostatos: TermostatoResumen[];
  potenciaW: number;
  requeridoKw: number;
  generador: CatalogItem | null;
  generadorAuto: boolean;
  generadorAlcanza: boolean;
  candidatosGenerador: CatalogItem[];
  litrosAcs: number;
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

export function calcularDiseno(c: Cotizacion, p: ParametrosCalculo, catalogo: CatalogItem[]): Diseno {
  const cfg = { ...CONFIG_DEFAULT, ...(c.config ?? {}) };
  const activos = ambientesActivos((c.analisis?.ambientes ?? []).map(normalizarAmbiente));
  const m2 = activos.reduce((s, a) => s + a.area, 0);
  const perimetro = activos.reduce((s, a) => s + (a.perimetro || 0), 0);
  const esLosa = cfg.sistema === "losa";

  const dist = (a: Ambiente) => (a.distanciaColector > 0 ? a.distanciaColector : p.distanciaColectorDefault);

  // Losa (§3)
  const losa: CircuitoLosa[] = esLosa
    ? activos.map((a) => {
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
      })
    : [];

  // Radiadores (§4)
  const modeloRadiador = catalogo.find((i) => i.id === cfg.modeloRadiador && i.tipoEquipo === "radiador") ?? catalogo.find((i) => i.tipoEquipo === "radiador") ?? null;
  const wSecc = modeloRadiador?.wPorSeccion || 0;
  const radiadores: RadiadorAmbiente[] = !esLosa
    ? activos.map((a) => {
        const potenciaW = a.area * cfg.demandaWm2;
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
      })
    : [];

  // Colectores (§3.5 / §4.6)
  const usaColectores = esLosa || cfg.distribucion === "colector";
  const mapaCol = new Map<string, ColectorResumen>();
  if (usaColectores) {
    const filas = esLosa
      ? losa.map((l) => ({ col: l.colector, nivel: l.nivel, salidas: l.circuitos, nombre: l.nombre }))
      : radiadores.map((r) => ({ col: r.colector, nivel: r.nivel, salidas: r.unidades, nombre: r.nombre }));
    for (const f of filas) {
      const cur = mapaCol.get(f.col) ?? { nombre: f.col, nivel: f.nivel, salidas: 0, ambientes: [], excede: false };
      cur.salidas += f.salidas;
      cur.ambientes.push(f.nombre);
      mapaCol.set(f.col, cur);
    }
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
  const potenciaW = m2 * cfg.demandaWm2;
  const requeridoKw = (potenciaW / 1000) * (1 + (p.margenGenerador || 0) / 100);
  const tipos =
    cfg.generador === "bomba"
      ? ["bomba"]
      : cfg.acs && catalogo.some((i) => i.tipoEquipo === "caldera-mixta")
        ? ["caldera-mixta"]
        : ["caldera"];
  const candidatosGenerador = catalogo.filter((i) => tipos.includes(i.tipoEquipo ?? "") && (i.potenciaKw ?? 0) > 0);
  const manual = cfg.generadorElegido ? catalogo.find((i) => i.id === cfg.generadorElegido) ?? null : null;
  const auto = elegirMinimo(candidatosGenerador, (i) => i.potenciaKw ?? 0, requeridoKw);
  const generador = manual ?? auto.item;
  const generadorAlcanza = !!generador && (generador.potenciaKw ?? 0) >= requeridoKw;

  // ACS (§6)
  const litrosAcs = cfg.acs && cfg.generador === "bomba" ? cfg.acsPersonas * p.litrosPorPersona : 0;
  const acu = litrosAcs
    ? elegirMinimo(catalogo.filter((i) => i.tipoEquipo === "acumulador" && (i.litros ?? 0) > 0), (i) => i.litros ?? 0, litrosAcs)
    : { item: null, alcanza: true };

  const metricas: Record<BaseRegla, number> = {
    m2: esLosa ? m2 : 0,
    perimetro: esLosa ? perimetro : 0,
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
    losa,
    radiadores,
    colectores,
    termostatos,
    potenciaW,
    requeridoKw,
    generador,
    generadorAuto: !manual,
    generadorAlcanza,
    candidatosGenerador,
    litrosAcs,
    acumulador: acu.item,
    acumuladorAlcanza: acu.alcanza,
    modeloRadiador,
    metricas,
  };
}

/** Huella del diseño: si cambia, los materiales generados quedaron desactualizados. */
export function firmaDiseno(d: Diseno) {
  return JSON.stringify([d.config.sistema, d.config.generador, d.config.acs, d.config.distribucion, d.modeloRadiador?.id, d.generador?.id, d.acumulador?.id, Object.values(d.metricas).map((v) => Math.round(v * 10))]);
}

export function cumpleCondicion(cond: Condicion, cfg: ConfigInstalacion) {
  switch (cond) {
    case "siempre":
      return true;
    case "losa":
      return cfg.sistema === "losa";
    case "radiadores":
      return cfg.sistema === "radiadores";
    case "colector-radiadores":
      return cfg.sistema === "radiadores" && cfg.distribucion === "colector";
    case "bomba":
      return cfg.generador === "bomba";
    case "caldera":
      return cfg.generador === "caldera";
    case "acs":
      return cfg.acs;
    case "acs-bomba":
      return cfg.acs && cfg.generador === "bomba";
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

export function generarMateriales(
  c: Cotizacion,
  reglas: Regla[],
  catalogo: CatalogItem[],
  p: ParametrosCalculo,
): LineaMaterial[] {
  const d = calcularDiseno(c, p, catalogo);
  if (!d.activos.length) return [];
  const m = d.metricas;
  const porItem = new Map<string, LineaMaterial>();
  const lineas: LineaMaterial[] = [];
  const push = (l: LineaMaterial) => {
    if (l.itemId) porItem.set(l.itemId, l);
    lineas.push(l);
  };

  for (const r of reglas) {
    if (!r.activa || !cumpleCondicion(r.cuando ?? "siempre", d.config)) continue;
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

    const prev = porItem.get(item.id);
    if (prev) {
      prev.cantidad += cantidad;
      prev.detalle += ` · ${detalle}`;
      continue;
    }
    push(lineaDeItem(item, cantidad, detalle, "regla"));
  }

  // Equipos elegidos por el cálculo
  if (d.config.sistema === "radiadores" && d.modeloRadiador && m.secciones) {
    push(lineaDeItem(d.modeloRadiador, m.secciones, `${m.radiadores} radiadores · ${m.secciones} secciones de ${d.modeloRadiador.wPorSeccion} W`, "equipo"));
  }
  if (d.generador) {
    push(lineaDeItem(d.generador, 1, `Necesario: ${fmtN(d.requeridoKw)} kW · equipo de ${fmtN(d.generador.potenciaKw ?? 0)} kW`, "equipo"));
  }
  if (d.acumulador) {
    push(lineaDeItem(d.acumulador, 1, `${d.config.acsPersonas} personas × ${p.litrosPorPersona} L = ${d.litrosAcs} L`, "equipo"));
  }

  // Elementos que detectó la IA, asociados a un ítem que no está ya incluido
  for (const el of c.analisis?.elementos ?? []) {
    if (!el.sku || !el.cantidad) continue;
    const item = catalogo.find((x) => x.sku.toLowerCase() === el.sku.toLowerCase());
    if (!item || porItem.has(item.id)) continue;
    push(lineaDeItem(item, el.cantidad, `Detectado en el plano: ${el.descripcion || el.tipo}${el.ubicacion ? ` (${el.ubicacion})` : ""}`, "ia"));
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

export function calcularTotales(c: Cotizacion, ivaPct: number): Totales {
  const porGrupo: Record<GrupoPresupuesto, number> = { sistema: 0, generador: 0, acs: 0, complementarios: 0 };
  for (const l of c.materiales) porGrupo[l.grupo ?? "sistema"] += lineaTotal(l);
  const materiales = Object.values(porGrupo).reduce((s, v) => s + v, 0);
  const manoObra = c.manoObra.reduce((s, l) => s + lineaTotal(l), 0);
  const subtotal = materiales + manoObra;
  const descuento = round2(subtotal * ((c.descuentoGlobal || 0) / 100));
  const neto = subtotal - descuento;
  const iva = c.aplicarIva ? round2(neto * (ivaPct / 100)) : 0;
  return { materiales, porGrupo, manoObra, subtotal, descuento, neto, iva, total: neto + iva };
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
  const esLosa = d.config.sistema === "losa";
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

  const rango = esLosa ? d.config.demandaWm2 >= 75 && d.config.demandaWm2 <= 100 : d.config.demandaWm2 >= 90 && d.config.demandaWm2 <= 120;
  add("potencias", "Las potencias son coherentes con las superficies", rango,
    `${d.config.demandaWm2} W/m² → ${fmtN(d.potenciaW / 1000)} kW. Referencia: ${esLosa ? "75–100" : "100"} W/m².`);

  if (esLosa) {
    const largos = d.losa.filter((l) => l.largoCircuito > p.largoMaximo || l.alerta);
    add("circuitos", "Los circuitos respetan el largo previsto", !largos.length,
      largos.length ? `Revisar: ${largos.map((l) => l.nombre).join(", ")}.` : `${d.metricas.circuitos} circuitos, todos de hasta ${p.largoMaximo} m.`);
    const estimadas = d.losa.filter((l) => l.distanciaEstimada).length;
    add("conexiones", "Las conexiones al colector están contempladas", !estimadas,
      estimadas ? `${estimadas} ambiente(s) usan la distancia por defecto (${p.distanciaColectorDefault} m). Cargá la distancia real.` : "Cada circuito incluye su ida y vuelta.");
  }

  if (esLosa || d.config.distribucion === "colector") {
    const excede = d.colectores.filter((x) => x.excede);
    const salidas = d.colectores.reduce((s, x) => s + x.salidas, 0);
    const esperado = esLosa ? d.metricas.circuitos : d.metricas.radiadores;
    add("salidas", "Las salidas de los colectores coinciden con los circuitos", !excede.length && salidas === esperado,
      excede.length ? `${excede.map((x) => x.nombre).join(", ")} supera(n) ${p.salidasPorColector} salidas: agregá otro colector.` : `${salidas} salidas en ${d.colectores.length} colector(es).`);
    const sinUbic = d.colectores.filter((x) => !c.ubicaciones?.[`col:${x.nombre}`]?.trim()).length;
    add("ubic-colector", "Los colectores tienen una ubicación accesible y central", sinUbic ? false : null,
      sinUbic ? `Falta definir la ubicación de ${sinUbic} colector(es).` : "Confirmá: accesible, fuera de dormitorios y baños, pared con espesor para la caja, lejos del tablero.");
  }

  add("termostatos", "Los termostatos controlan los sectores previstos", d.termostatos.length > 0,
    `${d.termostatos.length} termostato(s), control ${d.config.control === "planta" ? "por planta" : "por sector"}.`);

  if (!esLosa) {
    const falta = d.radiadores.filter((r) => r.potenciaInstaladaW < r.potenciaW).length;
    add("radiadores", "La potencia de los radiadores cubre la demanda de cada ambiente", !!d.modeloRadiador?.wPorSeccion && !falta,
      d.modeloRadiador?.wPorSeccion ? `${d.metricas.radiadores} radiadores, ${d.metricas.secciones} secciones de ${d.modeloRadiador.wPorSeccion} W.` : "El modelo de radiador no tiene W por sección cargados.");
    add("regimen", "Los radiadores son compatibles con el régimen de temperaturas", null,
      "Verificar en la tabla del fabricante las temperaturas de impulsión, retorno y ambiente de la potencia declarada.");
    add("diametros", "Los diámetros de cañería son adecuados para los caudales", null,
      d.config.distribucion === "ramificado" ? "En distribución ramificada, dimensionar cada tramo con las tablas de caudal." : "Verificar con las tablas de dimensionamiento.");
  }

  add("generador", "El equipo generador tiene capacidad suficiente", d.generadorAlcanza,
    d.generador ? `Necesario ${fmtN(d.requeridoKw)} kW · elegido: ${d.generador.nombre} (${fmtN(d.generador.potenciaKw ?? 0)} kW).` : "No hay equipos cargados en el catálogo para este tipo.");

  const tieneComplementarios = c.materiales.some((l) => l.grupo === "complementarios");
  add("hidraulica", "Están los componentes hidráulicos y de regulación", tieneComplementarios,
    tieneComplementarios ? "Revisá que no dupliquen elementos que el generador ya trae (vaso, válvula de seguridad, bomba)." : "No hay materiales complementarios en el presupuesto.");

  if (d.config.acs) {
    const ok = c.materiales.some((l) => l.grupo === "acs") || d.generador?.tipoEquipo === "caldera-mixta";
    add("acs", "Están los elementos de ACS", ok,
      d.config.generador === "bomba" ? `Acumulador de ${d.litrosAcs} L o más.` : "Caldera mixta para calefacción y ACS.");
  }

  const ids = c.materiales.map((l) => l.itemId).filter(Boolean);
  const dup = ids.length !== new Set(ids).size;
  add("duplicados", "No hay componentes duplicados ni faltantes", dup ? false : null,
    dup ? "Hay ítems repetidos en el presupuesto." : "Recorré el listado una vez más antes de enviar.");

  return out;
}
