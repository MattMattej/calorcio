import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { calcularDiseno, calcularTotales, GRUPO_LABEL, GRUPOS, lineaTotal } from "@/lib/calc";
import type { Ajustes, CatalogItem, Cotizacion, ParametrosCalculo } from "@/lib/types";

// ============================================================================
//  FORMATO DEL PRESUPUESTO PDF (procedimiento §8 y §10)
//  Cuando tengamos el modelo que se usa hoy, se ajusta acá.
//  Ojo: la fuente Helvetica no tiene flechas ni algunos símbolos (→, ≈, ÷).
// ============================================================================

export interface OpcionesReporte {
  detalleAmbientes: boolean;
  preciosUnitarios: boolean;
  detalleTecnico: boolean;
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
  h3: { fontSize: 9.5, fontFamily: "Helvetica-Bold", marginTop: 10, marginBottom: 4, color: EMBER },
  kpis: { flexDirection: "row", gap: 8, marginTop: 4 },
  kpi: { flex: 1, borderWidth: 1, borderColor: LINE, borderRadius: 6, padding: 8 },
  kpiV: { fontSize: 11.5, fontFamily: "Helvetica-Bold", marginTop: 2 },
  th: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: INK, paddingBottom: 4, fontSize: 8, color: MUTED, textTransform: "uppercase" },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: LINE, paddingVertical: 4.5 },
  c1: { flex: 1, paddingRight: 6 },
  cQ: { width: 52, textAlign: "right" },
  cU: { width: 66, textAlign: "center", color: MUTED },
  cP: { width: 72, textAlign: "right" },
  cT: { width: 78, textAlign: "right" },
  cS: { width: 70, textAlign: "right" },
  grupoRow: { flexDirection: "row", justifyContent: "space-between", backgroundColor: CREAM, paddingVertical: 4, paddingHorizontal: 6, marginTop: 8, borderRadius: 3 },
  grupoTxt: { fontFamily: "Helvetica-Bold", fontSize: 9 },
  totals: { marginTop: 18, alignSelf: "flex-end", width: 250 },
  tRow: { flexDirection: "row", justifyContent: "space-between", paddingVertical: 3 },
  totalBox: { flexDirection: "row", justifyContent: "space-between", backgroundColor: EMBER, borderRadius: 6, padding: 10, marginTop: 6 },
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
  catalogo,
  opciones,
}: {
  c: Cotizacion;
  ajustes: Ajustes;
  parametros: ParametrosCalculo;
  catalogo: CatalogItem[];
  opciones: OpcionesReporte;
}) {
  const e = ajustes.empresa;
  const mon = ajustes.moneda;
  const t = calcularTotales(c, ajustes.iva);
  const d = calcularDiseno(c, parametros, catalogo);
  const esLosa = d.config.sistema === "losa";
  const fecha = new Date(c.actualizada);
  const vence = new Date(fecha.getTime() + ajustes.validezDias * 86400000);
  const f = (x: Date) => x.toLocaleDateString("es-AR", { day: "2-digit", month: "2-digit", year: "numeric" });
  const ubic = (k: string) => c.ubicaciones?.[k]?.trim();

  return (
    <Document title={`Presupuesto ${c.numero}`} author={e.nombre}>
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
          <Text style={s.title}>PRESUPUESTO</Text>
          <View style={s.meta}>
            <Text>N° {c.numero}</Text>
            <Text>Fecha: {f(fecha)}</Text>
            <Text>Válido hasta: {f(vence)}</Text>
          </View>
        </View>

        <View style={s.grid}>
          <View style={s.box}>
            <Text style={s.label}>Cliente</Text>
            <Text style={s.value}>{c.cliente || "-"}</Text>
            {c.email ? <Text style={[s.value, { color: MUTED }]}>{c.email}</Text> : null}
            {c.telefono ? <Text style={[s.value, { color: MUTED }]}>{c.telefono}</Text> : null}
          </View>
          <View style={s.box}>
            <Text style={s.label}>Obra</Text>
            <Text style={s.value}>{c.obra || "-"}</Text>
            {c.direccion ? <Text style={[s.value, { color: MUTED }]}>{c.direccion}</Text> : null}
          </View>
        </View>

        {d.m2 > 0 && (
          <>
            <Text style={s.h2}>Resumen de la instalación</Text>
            <View style={s.kpis}>
              <View style={s.kpi}>
                <Text style={s.label}>Sistema</Text>
                <Text style={s.kpiV}>{esLosa ? "Losa radiante" : "Radiadores"}</Text>
              </View>
              <View style={s.kpi}>
                <Text style={s.label}>Superficie</Text>
                <Text style={s.kpiV}>{num(d.m2)} m²</Text>
              </View>
              <View style={s.kpi}>
                <Text style={s.label}>Potencia estimada</Text>
                <Text style={s.kpiV}>{num(d.requeridoKw)} kW</Text>
              </View>
              <View style={s.kpi}>
                <Text style={s.label}>{esLosa ? "Circuitos" : "Radiadores"}</Text>
                <Text style={s.kpiV}>{esLosa ? d.metricas.circuitos : d.metricas.radiadores}</Text>
              </View>
            </View>
            <View style={[s.kpis, { marginTop: 8 }]}>
              <View style={[s.kpi, { flex: 2 }]}>
                <Text style={s.label}>Equipo generador</Text>
                <Text style={[s.kpiV, { fontSize: 10 }]}>{d.generador?.nombre ?? "-"}</Text>
              </View>
              <View style={s.kpi}>
                <Text style={s.label}>Agua caliente sanitaria</Text>
                <Text style={[s.kpiV, { fontSize: 10 }]}>{d.config.acs ? (d.config.generador === "caldera" ? "Caldera mixta" : `Acumulador ${d.acumulador?.litros ?? ""} L`) : "No incluida"}</Text>
              </View>
              <View style={s.kpi}>
                <Text style={s.label}>Termostatos</Text>
                <Text style={[s.kpiV, { fontSize: 10 }]}>
                  {d.termostatos.length} ({d.config.control === "planta" ? "por planta" : "por sector"})
                </Text>
              </View>
            </View>
          </>
        )}

        {opciones.detalleTecnico && d.activos.length > 0 ? (
          <>
            <Text style={s.h2}>{esLosa ? "Circuitos por ambiente" : "Radiadores por ambiente"}</Text>
            {esLosa ? (
              <>
                <View style={s.th}>
                  <Text style={s.c1}>Ambiente</Text>
                  <Text style={{ width: 70 }}>Colector</Text>
                  <Text style={s.cS}>Superficie</Text>
                  <Text style={s.cS}>Separación</Text>
                  <Text style={s.cS}>Circuitos</Text>
                  <Text style={s.cS}>Largo c/u</Text>
                </View>
                {d.losa.map((l) => (
                  <View key={l.ambienteId} style={s.tr} wrap={false}>
                    <Text style={s.c1}>
                      {l.nombre} <Text style={{ color: MUTED }}>· {l.nivel}</Text>
                    </Text>
                    <Text style={{ width: 70, color: MUTED }}>{l.colector}</Text>
                    <Text style={s.cS}>{num(l.area)} m²</Text>
                    <Text style={s.cS}>{l.separacionCm} cm</Text>
                    <Text style={s.cS}>{l.circuitos}</Text>
                    <Text style={s.cS}>{num(l.largoCircuito, 0)} m</Text>
                  </View>
                ))}
              </>
            ) : (
              <>
                <View style={s.th}>
                  <Text style={s.c1}>Ambiente</Text>
                  <Text style={s.cS}>Superficie</Text>
                  <Text style={s.cS}>Potencia</Text>
                  <Text style={{ width: 120, textAlign: "right" }}>Radiadores</Text>
                </View>
                {d.radiadores.map((r) => (
                  <View key={r.ambienteId} style={s.tr} wrap={false}>
                    <Text style={s.c1}>
                      {r.nombre} <Text style={{ color: MUTED }}>· {r.nivel}</Text>
                    </Text>
                    <Text style={s.cS}>{num(r.area)} m²</Text>
                    <Text style={s.cS}>{num(r.potenciaW, 0)} W</Text>
                    <Text style={{ width: 120, textAlign: "right" }}>
                      {r.unidades} × {r.seccionesPorUnidad} secciones
                    </Text>
                  </View>
                ))}
                {d.modeloRadiador && (
                  <Text style={{ fontSize: 8, color: MUTED, marginTop: 4 }}>
                    Modelo: {d.modeloRadiador.nombre} · {d.modeloRadiador.wPorSeccion} W por sección. Distribución {d.config.distribucion === "colector" ? "con colector (punto a punto)" : "ramificada"}.
                  </Text>
                )}
              </>
            )}
            {(d.colectores.length > 0 || d.termostatos.length > 0) && (
              <View wrap={false}>
                {d.colectores.length > 0 && <Text style={s.h3}>Colectores</Text>}
                {d.colectores.map((col) => (
                  <Text key={col.nombre} style={{ marginBottom: 2 }}>
                    {col.nombre}: {col.salidas} salidas{ubic(`col:${col.nombre}`) ? ` · ${ubic(`col:${col.nombre}`)}` : ""}
                  </Text>
                ))}
                <Text style={s.h3}>Termostatos</Text>
                {d.termostatos.map((x) => (
                  <Text key={x.nombre} style={{ marginBottom: 2 }}>
                    {x.nombre}
                    {ubic(`term:${x.nombre}`) ? ` · ${ubic(`term:${x.nombre}`)}` : ""} <Text style={{ color: MUTED }}>({x.ambientes.join(", ")})</Text>
                  </Text>
                ))}
              </View>
            )}
          </>
        ) : (
          opciones.detalleAmbientes &&
          d.activos.length > 0 && (
            <>
              <Text style={s.h2}>Ambientes a calefaccionar</Text>
              <View style={s.th}>
                <Text style={s.c1}>Ambiente</Text>
                <Text style={{ width: 120 }}>Planta</Text>
                <Text style={s.cT}>Superficie</Text>
              </View>
              {d.activos.map((a) => (
                <View key={a.id} style={s.tr} wrap={false}>
                  <Text style={s.c1}>{a.nombre}</Text>
                  <Text style={{ width: 120, color: MUTED }}>{a.nivel}</Text>
                  <Text style={s.cT}>{num(a.area)} m²</Text>
                </View>
              ))}
            </>
          )
        )}

        {c.materiales.length > 0 && (
          <>
            <Text style={s.h2}>Materiales y equipos</Text>
            <View style={s.th}>
              <Text style={s.c1}>Descripción</Text>
              <Text style={s.cQ}>Cant.</Text>
              <Text style={s.cU}>Unidad</Text>
              {opciones.preciosUnitarios && <Text style={s.cP}>P. unit.</Text>}
              {opciones.preciosUnitarios && <Text style={s.cT}>Subtotal</Text>}
            </View>
            {GRUPOS.filter((g) => c.materiales.some((l) => l.grupo === g)).map((g) => (
              <View key={g}>
                <View style={s.grupoRow} wrap={false}>
                  <Text style={s.grupoTxt}>{GRUPO_LABEL[g]}</Text>
                  <Text style={s.grupoTxt}>{money(t.porGrupo[g], mon)}</Text>
                </View>
                {c.materiales
                  .filter((l) => l.grupo === g)
                  .map((l) => (
                    <View key={l.id} style={s.tr} wrap={false}>
                      <Text style={s.c1}>{l.descripcion}</Text>
                      <Text style={s.cQ}>{num(l.cantidad, 2)}</Text>
                      <Text style={s.cU}>{l.unidad}</Text>
                      {opciones.preciosUnitarios && <Text style={s.cP}>{money(l.precioUnitario * (1 - (l.descuento || 0) / 100), mon)}</Text>}
                      {opciones.preciosUnitarios && <Text style={s.cT}>{money(lineaTotal(l), mon)}</Text>}
                    </View>
                  ))}
              </View>
            ))}
          </>
        )}

        {c.manoObra.length > 0 && (
          <>
            <Text style={s.h2}>Mano de obra y servicios</Text>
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
          {GRUPOS.filter((g) => t.porGrupo[g] > 0).map((g) => (
            <View key={g} style={s.tRow}>
              <Text style={{ color: MUTED }}>{GRUPO_LABEL[g]}</Text>
              <Text>{money(t.porGrupo[g], mon)}</Text>
            </View>
          ))}
          {t.manoObra > 0 && (
            <View style={s.tRow}>
              <Text style={{ color: MUTED }}>Mano de obra y servicios</Text>
              <Text>{money(t.manoObra, mon)}</Text>
            </View>
          )}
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
                <Text style={s.label}>Observaciones</Text>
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
          <Text render={({ pageNumber, totalPages }) => `Presupuesto ${c.numero} · ${pageNumber}/${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
