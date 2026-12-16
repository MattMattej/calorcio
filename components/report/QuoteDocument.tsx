import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { ambientesActivos, calcularMetricas, calcularTotales, lineaTotal } from "@/lib/calc";
import type { Ajustes, Cotizacion, ParametrosCalculo } from "@/lib/types";

// ============================================================================
//  FORMATO DEL REPORTE PDF
//  Cuando tengamos el modelo de cotización que usa hoy, se ajusta acá.
// ============================================================================

export interface OpcionesReporte {
  detalleAmbientes: boolean;
  preciosUnitarios: boolean;
}

const EMBER = "#e4572e";
const INK = "#2a1f1a";
const MUTED = "#8a7a70";
const LINE = "#ebe1d6";
const CREAM = "#fbf7f2";

const s = StyleSheet.create({
  page: { paddingTop: 40, paddingBottom: 60, paddingHorizontal: 40, fontSize: 9.5, color: INK, fontFamily: "Helvetica" },
  bar: { position: "absolute", top: 0, left: 0, right: 0, height: 6, backgroundColor: EMBER },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  brand: { fontSize: 22, fontFamily: "Helvetica-Bold", color: INK },
  brandSub: { fontSize: 8.5, color: MUTED, marginTop: 3 },
  contact: { textAlign: "right", fontSize: 8.5, color: MUTED, lineHeight: 1.45 },
  titleBox: { marginTop: 26, flexDirection: "row", justifyContent: "space-between", alignItems: "flex-end", borderBottomWidth: 1, borderBottomColor: LINE, paddingBottom: 10 },
  title: { fontSize: 15, fontFamily: "Helvetica-Bold", color: EMBER, letterSpacing: 1 },
  meta: { fontSize: 9, color: MUTED, textAlign: "right", lineHeight: 1.5 },
  grid: { flexDirection: "row", gap: 12, marginTop: 16 },
  box: { flex: 1, backgroundColor: CREAM, borderRadius: 6, padding: 10 },
  label: { fontSize: 7.5, color: MUTED, textTransform: "uppercase", letterSpacing: 0.6, marginBottom: 3 },
  value: { fontSize: 10, lineHeight: 1.4 },
  h2: { fontSize: 11, fontFamily: "Helvetica-Bold", marginTop: 20, marginBottom: 6 },
  kpis: { flexDirection: "row", gap: 8, marginTop: 4 },
  kpi: { flex: 1, borderWidth: 1, borderColor: LINE, borderRadius: 6, padding: 8 },
  kpiV: { fontSize: 13, fontFamily: "Helvetica-Bold", marginTop: 2 },
  th: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: INK, paddingBottom: 4, fontSize: 8, color: MUTED, textTransform: "uppercase" },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: LINE, paddingVertical: 5 },
  c1: { flex: 1, paddingRight: 6 },
  cQ: { width: 56, textAlign: "right" },
  cU: { width: 62, textAlign: "center", color: MUTED },
  cP: { width: 74, textAlign: "right" },
  cT: { width: 80, textAlign: "right" },
  subt: { flexDirection: "row", justifyContent: "flex-end", paddingTop: 6, fontSize: 9.5 },
  totals: { marginTop: 18, alignSelf: "flex-end", width: 240 },
  tRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 },
  totalBox: { flexDirection: "row", justifyContent: "space-between", backgroundColor: EMBER, color: "#fff", borderRadius: 6, padding: 10, marginTop: 6 },
  totalTxt: { fontSize: 13, fontFamily: "Helvetica-Bold", color: "#fff" },
  notes: { marginTop: 22, fontSize: 8.5, color: MUTED, lineHeight: 1.5 },
  footer: { position: "absolute", bottom: 26, left: 40, right: 40, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: MUTED, borderTopWidth: 0.5, borderTopColor: LINE, paddingTop: 6 },
});

function money(n: number, moneda: string) {
  try {
    return new Intl.NumberFormat("es-AR", { style: "currency", currency: moneda, maximumFractionDigits: 0 }).format(n || 0);
  } catch {
    return `$ ${Math.round(n || 0).toLocaleString("es-AR")}`;
  }
}
const num = (n: number, d = 1) => (n || 0).toLocaleString("es-AR", { maximumFractionDigits: d });

export function QuoteDocument({
  c,
  ajustes,
  parametros,
  opciones,
}: {
  c: Cotizacion;
  ajustes: Ajustes;
  parametros: ParametrosCalculo;
  opciones: OpcionesReporte;
}) {
  const e = ajustes.empresa;
  const mon = ajustes.moneda;
  const t = calcularTotales(c, ajustes.iva);
  const m = calcularMetricas(c.analisis?.ambientes ?? [], parametros);
  const ambientes = ambientesActivos(c.analisis?.ambientes ?? []);
  const fecha = new Date(c.actualizada);
  const vence = new Date(fecha.getTime() + ajustes.validezDias * 86400000);
  const f = (d: Date) => d.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });

  return (
    <Document title={`Cotización ${c.numero}`} author={e.nombre}>
      <Page size="A4" style={s.page}>
        <View style={s.bar} fixed />
        <View style={s.header}>
          <View>
            <Text style={s.brand}>{e.nombre || "Calorcio"}</Text>
            <Text style={s.brandSub}>Sistemas de calefacción</Text>
          </View>
          <View style={s.contact}>
            {e.razonSocial ? <Text>{e.razonSocial}</Text> : null}
            {e.cuit ? <Text>CUIT {e.cuit} · {e.condicionIva}</Text> : null}
            {e.telefono ? <Text>{e.telefono}</Text> : null}
            {e.email ? <Text>{e.email}</Text> : null}
            {e.web ? <Text>{e.web}</Text> : null}
            {e.direccion ? <Text>{e.direccion}</Text> : null}
          </View>
        </View>

        <View style={s.titleBox}>
          <Text style={s.title}>COTIZACIÓN</Text>
          <View style={s.meta}>
            <Text>N° {c.numero}</Text>
            <Text>Fecha: {f(fecha)}</Text>
            <Text>Válida hasta: {f(vence)}</Text>
          </View>
        </View>

        <View style={s.grid}>
          <View style={s.box}>
            <Text style={s.label}>Cliente</Text>
            <Text style={s.value}>{c.cliente || "—"}</Text>
            {c.email ? <Text style={[s.value, { color: MUTED }]}>{c.email}</Text> : null}
            {c.telefono ? <Text style={[s.value, { color: MUTED }]}>{c.telefono}</Text> : null}
          </View>
          <View style={s.box}>
            <Text style={s.label}>Obra</Text>
            <Text style={s.value}>{c.obra || "—"}</Text>
            {c.direccion ? <Text style={[s.value, { color: MUTED }]}>{c.direccion}</Text> : null}
          </View>
        </View>

        {m.m2 > 0 && (
          <>
            <Text style={s.h2}>Resumen de la instalación</Text>
            <View style={s.kpis}>
              <View style={s.kpi}>
                <Text style={s.label}>m² calefaccionados</Text>
                <Text style={s.kpiV}>{num(m.m2)} m²</Text>
              </View>
              <View style={s.kpi}>
                <Text style={s.label}>Ambientes</Text>
                <Text style={s.kpiV}>{m.ambientes}</Text>
              </View>
              <View style={s.kpi}>
                <Text style={s.label}>Circuitos</Text>
                <Text style={s.kpiV}>{m.circuitos}</Text>
              </View>
              <View style={s.kpi}>
                <Text style={s.label}>Colectores</Text>
                <Text style={s.kpiV}>{m.colectores}</Text>
              </View>
            </View>
          </>
        )}

        {opciones.detalleAmbientes && ambientes.length > 0 && (
          <>
            <Text style={s.h2}>Ambientes a calefaccionar</Text>
            <View style={s.th}>
              <Text style={s.c1}>Ambiente</Text>
              <Text style={{ width: 120 }}>Nivel</Text>
              <Text style={s.cT}>Superficie</Text>
            </View>
            {ambientes.map((a) => (
              <View key={a.id} style={s.tr} wrap={false}>
                <Text style={s.c1}>{a.nombre}</Text>
                <Text style={{ width: 120, color: MUTED }}>{a.nivel}</Text>
                <Text style={s.cT}>{num(a.area)} m²</Text>
              </View>
            ))}
          </>
        )}

        {c.materiales.length > 0 && (
          <>
            <Text style={s.h2}>Materiales</Text>
            <View style={s.th}>
              <Text style={s.c1}>Descripción</Text>
              <Text style={s.cQ}>Cant.</Text>
              <Text style={s.cU}>Unidad</Text>
              {opciones.preciosUnitarios && <Text style={s.cP}>P. unit.</Text>}
              {opciones.preciosUnitarios && <Text style={s.cT}>Subtotal</Text>}
            </View>
            {c.materiales.map((l) => (
              <View key={l.id} style={s.tr} wrap={false}>
                <Text style={s.c1}>{l.descripcion}</Text>
                <Text style={s.cQ}>{num(l.cantidad, 2)}</Text>
                <Text style={s.cU}>{l.unidad}</Text>
                {opciones.preciosUnitarios && (
                  <Text style={s.cP}>{money(l.precioUnitario * (1 - (l.descuento || 0) / 100), mon)}</Text>
                )}
                {opciones.preciosUnitarios && <Text style={s.cT}>{money(lineaTotal(l), mon)}</Text>}
              </View>
            ))}
            <View style={s.subt}>
              <Text style={{ color: MUTED, marginRight: 10 }}>Subtotal materiales</Text>
              <Text style={{ fontFamily: "Helvetica-Bold", width: 80, textAlign: "right" }}>{money(t.materiales, mon)}</Text>
            </View>
          </>
        )}

        {c.manoObra.length > 0 && (
          <>
            <Text style={s.h2}>Mano de obra</Text>
            <View style={s.th}>
              <Text style={s.c1}>Descripción</Text>
              <Text style={s.cQ}>Cant.</Text>
              <Text style={s.cU}>Unidad</Text>
              <Text style={s.cP}>P. unit.</Text>
              <Text style={s.cT}>Subtotal</Text>
            </View>
            {c.manoObra.map((l) => (
              <View key={l.id} style={s.tr} wrap={false}>
                <Text style={s.c1}>{l.descripcion}</Text>
                <Text style={s.cQ}>{num(l.cantidad, 2)}</Text>
                <Text style={s.cU}>{l.unidad}</Text>
                <Text style={s.cP}>{money(l.precioUnitario, mon)}</Text>
                <Text style={s.cT}>{money(lineaTotal(l), mon)}</Text>
              </View>
            ))}
          </>
        )}

        <View style={s.totals} wrap={false}>
          <View style={s.tRow}>
            <Text style={{ color: MUTED }}>Subtotal</Text>
            <Text>{money(t.subtotal, mon)}</Text>
          </View>
          {t.descuento > 0 && (
            <View style={s.tRow}>
              <Text style={{ color: MUTED }}>Descuento ({num(c.descuentoGlobal)}%)</Text>
              <Text>- {money(t.descuento, mon)}</Text>
            </View>
          )}
          {c.aplicarIva && (
            <View style={s.tRow}>
              <Text style={{ color: MUTED }}>IVA {ajustes.iva}%</Text>
              <Text>{money(t.iva, mon)}</Text>
            </View>
          )}
          <View style={s.totalBox}>
            <Text style={s.totalTxt}>TOTAL</Text>
            <Text style={s.totalTxt}>{money(t.total, mon)}</Text>
          </View>
          {!c.aplicarIva && <Text style={{ fontSize: 8, color: MUTED, marginTop: 4, textAlign: "right" }}>Precios sin IVA</Text>}
        </View>

        {(c.notas || ajustes.condiciones) && (
          <View style={s.notes} wrap={false}>
            {c.notas ? (
              <>
                <Text style={[s.label, { marginTop: 0 }]}>Observaciones</Text>
                <Text style={{ color: INK, marginBottom: 10 }}>{c.notas}</Text>
              </>
            ) : null}
            {ajustes.condiciones ? (
              <>
                <Text style={s.label}>Condiciones</Text>
                <Text>{ajustes.condiciones}</Text>
              </>
            ) : null}
          </View>
        )}

        <View style={s.footer} fixed>
          <Text>
            {e.nombre} {e.responsable ? `· ${e.responsable}` : ""} {e.telefono ? `· ${e.telefono}` : ""}
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Cotización ${c.numero} · ${pageNumber}/${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
