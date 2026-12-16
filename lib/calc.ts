import type {
  Ambiente,
  Analisis,
  BaseRegla,
  CatalogItem,
  Cotizacion,
  LineaMaterial,
  ParametrosCalculo,
  Regla,
} from "./types";
import { uid } from "./util";

export interface Metricas {
  m2: number;
  perimetro: number;
  ambientes: number;
  circuitos: number;
  colectores: number;
  fijo: number;
}

export const BASE_LABEL: Record<BaseRegla, { label: string; unidad: string; ayuda: string }> = {
  m2: { label: "por m² calefaccionado", unidad: "m²", ayuda: "Superficie total de los ambientes a calefaccionar." },
  perimetro: { label: "por metro de perímetro", unidad: "m", ayuda: "Suma de perímetros de los ambientes a calefaccionar." },
  ambientes: { label: "por ambiente", unidad: "amb.", ayuda: "Cantidad de ambientes a calefaccionar." },
  circuitos: { label: "por circuito", unidad: "circ.", ayuda: "Cada ambiente se divide en circuitos según los m² máximos por circuito." },
  colectores: { label: "por colector", unidad: "col.", ayuda: "Circuitos totales ÷ salidas máximas por colector." },
  fijo: { label: "fijo por obra", unidad: "obra", ayuda: "Una cantidad fija por cada obra." },
};

export function ambientesActivos(ambientes: Ambiente[]) {
  return ambientes.filter((a) => a.calefaccionar && a.area > 0);
}

export function calcularMetricas(ambientes: Ambiente[], p: ParametrosCalculo): Metricas {
  const act = ambientesActivos(ambientes);
  const m2 = act.reduce((s, a) => s + a.area, 0);
  const perimetro = act.reduce((s, a) => s + (a.perimetro || 0), 0);
  const circuitos = act.reduce(
    (s, a) => s + Math.max(1, Math.ceil(a.area / Math.max(1, p.m2PorCircuito))),
    0,
  );
  const colectores = circuitos > 0 ? Math.ceil(circuitos / Math.max(1, p.salidasPorColector)) : 0;
  return { m2, perimetro, ambientes: act.length, circuitos, colectores, fijo: 1 };
}

export function precioEfectivo(item: CatalogItem): number {
  const base =
    item.fuente === "manual" && item.precioManual != null
      ? item.precioManual
      : item.precios[item.fuente] ?? Math.min(...Object.values(item.precios).filter((v) => v > 0), Infinity);
  const b = Number.isFinite(base) ? base : 0;
  return round2(b * (1 - (item.descuento || 0) / 100));
}

const fmtN = (n: number) =>
  n.toLocaleString("es-AR", { maximumFractionDigits: n < 10 ? 2 : 1 });

/** Genera las líneas de materiales a partir de las reglas activas y lo detectado por la IA. */
export function generarMateriales(
  analisis: Analisis | null,
  reglas: Regla[],
  catalogo: CatalogItem[],
  p: ParametrosCalculo,
): LineaMaterial[] {
  const ambientes = analisis?.ambientes ?? [];
  const m = calcularMetricas(ambientes, p);
  const porItem = new Map<string, LineaMaterial>();
  const lineas: LineaMaterial[] = [];

  for (const r of reglas) {
    if (!r.activa) continue;
    const item = catalogo.find((c) => c.id === r.itemId);
    if (!item) continue;
    const baseVal = m[r.base];
    if (!baseVal) continue;
    const bruto = baseVal * r.factor * (1 + (r.desperdicio || 0) / 100);
    const contenido = item.contenido > 0 ? item.contenido : 1;
    const cantidad = Math.ceil(round2(bruto / contenido));
    const bl = BASE_LABEL[r.base];
    let detalle =
      r.base === "fijo"
        ? `${fmtN(r.factor)} ${item.unidadBase} por obra`
        : `${fmtN(baseVal)} ${bl.unidad} × ${fmtN(r.factor)}`;
    if (r.desperdicio) detalle += ` + ${r.desperdicio}%`;
    if (contenido !== 1 || r.base !== "fijo") detalle += ` = ${fmtN(bruto)} ${item.unidadBase}`;
    if (contenido !== 1) detalle += ` → ${cantidad} × ${item.unidadVenta}`;

    const prev = porItem.get(item.id);
    if (prev) {
      prev.cantidad += cantidad;
      prev.detalle += ` · ${detalle}`;
      continue;
    }
    const linea: LineaMaterial = {
      id: uid(),
      itemId: item.id,
      descripcion: item.nombre,
      unidad: item.unidadVenta,
      detalle,
      cantidad,
      precioUnitario: precioEfectivo(item),
      descuento: 0,
      origen: "regla",
    };
    porItem.set(item.id, linea);
    lineas.push(linea);
  }

  // Elementos que detectó la IA y que mapean a un ítem del catálogo no cubierto por reglas.
  for (const el of analisis?.elementos ?? []) {
    if (!el.sku || !el.cantidad) continue;
    const item = catalogo.find((c) => c.sku.toLowerCase() === el.sku.toLowerCase());
    if (!item || porItem.has(item.id)) continue;
    const linea: LineaMaterial = {
      id: uid(),
      itemId: item.id,
      descripcion: item.nombre,
      unidad: item.unidadVenta,
      detalle: `Detectado en el plano: ${el.descripcion || el.tipo}${el.ubicacion ? ` (${el.ubicacion})` : ""}`,
      cantidad: el.cantidad,
      precioUnitario: precioEfectivo(item),
      descuento: 0,
      origen: "ia",
    };
    porItem.set(item.id, linea);
    lineas.push(linea);
  }

  return lineas;
}

export interface Totales {
  materiales: number;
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
  const materiales = c.materiales.reduce((s, l) => s + lineaTotal(l), 0);
  const manoObra = c.manoObra.reduce((s, l) => s + lineaTotal(l), 0);
  const subtotal = materiales + manoObra;
  const descuento = round2(subtotal * ((c.descuentoGlobal || 0) / 100));
  const neto = subtotal - descuento;
  const iva = c.aplicarIva ? round2(neto * (ivaPct / 100)) : 0;
  return { materiales, manoObra, subtotal, descuento, neto, iva, total: neto + iva };
}

export function round2(n: number) {
  return Math.round(n * 100) / 100;
}
