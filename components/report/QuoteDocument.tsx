import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import { GRUPO_LABEL, GRUPOS, precioTrabajo, type Diseno } from "@/lib/calc";
import { capitalizar, numeroALetras } from "@/lib/textos";
import type { Ajustes, Cotizacion, SeccionTexto, Trabajo } from "@/lib/types";

// ============================================================================
//  PRESUPUESTO PDF — con el formato de los presupuestos que manda la empresa:
//  membrete, textos por sistema, "Precios de los trabajos" en USD + IVA con el
//  importe en letras, plazo, condiciones de pago y notas.
//  Ojo: la fuente Helvetica no tiene flechas ni algunos símbolos (→, ≈, ÷).
// ============================================================================

export interface OpcionesReporte {
  /** Anexo con circuitos / radiadores por ambiente, colectores y termostatos. */
  anexoTecnico: boolean;
  /** Anexo con la lista de materiales (sin precios). */
  anexoMateriales: boolean;
}

const ACENTO = "#b5371b";
const INK = "#1f1a17";
const MUTED = "#6f6660";
const LINE = "#d9d2cb";

const s = StyleSheet.create({
  page: { paddingTop: 36, paddingBottom: 56, paddingHorizontal: 48, fontSize: 10, color: INK, fontFamily: "Helvetica", lineHeight: 1.45 },
  membrete: { borderBottomWidth: 1.5, borderBottomColor: ACENTO, paddingBottom: 8, flexDirection: "row", justifyContent: "space-between" },
  empresa: { fontSize: 15, fontFamily: "Helvetica-Bold", color: ACENTO },
  encab: { fontSize: 7.5, color: MUTED, lineHeight: 1.35 },
  contacto: { fontSize: 8, color: MUTED, textAlign: "right", lineHeight: 1.35 },
  fecha: { marginTop: 18, textAlign: "right" },
  dato: { flexDirection: "row", marginTop: 2 },
  datoL: { width: 70, fontFamily: "Helvetica-Bold" },
  intro: { marginTop: 16 },
  h2: { fontSize: 10.5, fontFamily: "Helvetica-Bold", marginTop: 16, marginBottom: 5, textTransform: "uppercase", color: ACENTO },
  p: { marginBottom: 6, textAlign: "justify" },
  ficha: { marginTop: 2, marginBottom: 4, marginLeft: 12 },
  fichaL: { fontSize: 9.5 },
  trabajo: { marginTop: 7 },
  trabajoRow: { flexDirection: "row", alignItems: "flex-end" },
  trabajoTit: { fontFamily: "Helvetica-Bold", textTransform: "uppercase" },
  puntos: { flex: 1, borderBottomWidth: 0.7, borderBottomColor: LINE, borderStyle: "dotted", marginHorizontal: 6, marginBottom: 3 },
  trabajoPrecio: { fontFamily: "Helvetica-Bold" },
  letras: { fontSize: 9, color: MUTED },
  etiqueta: { fontSize: 7.5, color: ACENTO, fontFamily: "Helvetica-Bold", letterSpacing: 0.6, marginTop: 10 },
  nota: { flexDirection: "row", marginBottom: 2 },
  notaBullet: { width: 12 },
  firma: { marginTop: 26 },
  // anexo
  th: { flexDirection: "row", borderBottomWidth: 1, borderBottomColor: INK, paddingBottom: 3, fontSize: 8, color: MUTED },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: LINE, paddingVertical: 3, fontSize: 9 },
  c1: { flex: 1, paddingRight: 6 },
  cN: { width: 62, textAlign: "right" },
  cU: { width: 50, textAlign: "center", color: MUTED },
  grupo: { fontFamily: "Helvetica-Bold", fontSize: 9, marginTop: 8, marginBottom: 2 },
  footer: { position: "absolute", bottom: 24, left: 48, right: 48, flexDirection: "row", justifyContent: "space-between", fontSize: 7.5, color: MUTED, borderTopWidth: 0.5, borderTopColor: LINE, paddingTop: 5 },
});

const num = (n: number, d = 1) => (n || 0).toLocaleString("es-AR", { maximumFractionDigits: d });
const MONEDA_LETRAS: Record<string, string> = { USD: "Dólares americanos", UYU: "Pesos uruguayos", ARS: "Pesos" };
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

function Parrafos({ texto }: { texto: string }) {
  return (
    <>
      {texto
        .split(/\n\s*\n/)
        .map((x) => x.trim())
        .filter(Boolean)
        .map((x, i) => (
          <Text key={i} style={s.p}>
            {x}
          </Text>
        ))}
    </>
  );
}

function Seccion({ t }: { t: SeccionTexto }) {
  const ficha = t.ficha.filter((x) => x.trim());
  return (
    <View>
      <Text style={s.h2} minPresenceAhead={40}>
        {t.titulo}
      </Text>
      <Parrafos texto={t.texto} />
      {ficha.length > 0 && (
        <View style={s.ficha} wrap={false}>
          {ficha.map((l, i) => (
            <Text key={i} style={s.fichaL}>
              • {l}
            </Text>
          ))}
        </View>
      )}
    </View>
  );
}

export function QuoteDocument({
  c,
  ajustes,
  diseno: d,
  trabajos,
  textos,
  opciones,
}: {
  c: Cotizacion;
  ajustes: Ajustes;
  diseno: Diseno;
  trabajos: Trabajo[];
  textos: SeccionTexto[];
  opciones: OpcionesReporte;
}) {
  const e = ajustes.empresa;
  const mon = ajustes.moneda || "USD";
  const conIva = c.aplicarIva;
  const fecha = new Date(c.actualizada || Date.now());
  const fechaLarga = `${ajustes.ciudad ? `${ajustes.ciudad}, ` : ""}${fecha.getDate()} de ${MESES[fecha.getMonth()]} de ${fecha.getFullYear()}`;
  const ubic = (k: string) => c.ubicaciones?.[k]?.trim();

  const precioFinal = (t: Trabajo) => {
    const p = precioTrabajo(t);
    return conIva ? Math.round(p * (1 + ajustes.iva / 100)) : p;
  };
  const sufijo = conIva ? "IVA incluido" : "+ IVA";
  const sufijoLetras = conIva ? "IVA incluido" : "más IVA";
  const visibles = trabajos.filter((t) => t.incluir && precioTrabajo(t) > 0);
  const principales = visibles.filter((t) => t.tipo !== "opcional");
  const opcionales = visibles.filter((t) => t.tipo === "opcional");
  const hayAlternativas = principales.some((t) => t.tipo === "alternativa");

  const conAcs = d.config.acs;
  const intro = `De acuerdo a lo solicitado, tenemos el agrado de presentarle nuestra propuesta para el suministro e instalación del sistema de calefacción${conAcs ? " y agua caliente sanitaria" : ""}${c.obra ? ` para ${c.obra}` : ""}, según el siguiente detalle.`;

  const notas = (ajustes.condiciones || "")
    .split("\n")
    .map((x) => x.trimEnd())
    .filter((x) => x.trim());

  const Renglon = ({ t }: { t: Trabajo }) => {
    const p = precioFinal(t);
    return (
      <View style={s.trabajo} wrap={false}>
        <View style={s.trabajoRow}>
          <Text style={s.trabajoTit}>{t.titulo}</Text>
          <View style={s.puntos} />
          <Text style={s.trabajoPrecio}>
            {mon} {num(p, 0)} {sufijo}
          </Text>
        </View>
        <Text style={s.letras}>
          ({MONEDA_LETRAS[mon] ?? mon}, {numeroALetras(p)} {sufijoLetras})
        </Text>
      </View>
    );
  };

  const anexo = (opciones.anexoTecnico && d.activos.length > 0) || (opciones.anexoMateriales && c.materiales.length > 0);

  return (
    <Document title={`Presupuesto ${c.numero}${c.obra ? ` - ${c.obra}` : ""}`} author={e.nombre}>
      <Page size="A4" style={s.page}>
        {/* Membrete */}
        <View style={s.membrete}>
          <View style={{ flex: 1, paddingRight: 12 }}>
            <Text style={s.empresa}>{e.nombre || "Presupuesto"}</Text>
            {(ajustes.encabezado || "")
              .split("\n")
              .filter((x) => x.trim())
              .map((x, i) => (
                <Text key={i} style={s.encab}>
                  {x}
                </Text>
              ))}
          </View>
          <View style={s.contacto}>
            {e.direccion ? <Text>{e.direccion}</Text> : null}
            {e.telefono
              ? e.telefono.split("·").map((x, i) => <Text key={i}>{x.trim()}</Text>)
              : null}
            {e.email ? <Text>{e.email}</Text> : null}
            {e.web ? <Text>{e.web}</Text> : null}
            {e.cuit ? <Text>RUT {e.cuit}</Text> : null}
          </View>
        </View>

        <Text style={s.fecha}>{fechaLarga}</Text>

        <View style={{ marginTop: 10 }}>
          <View style={s.dato}>
            <Text style={s.datoL}>Cliente:</Text>
            <Text style={{ flex: 1 }}>{c.cliente || "-"}</Text>
          </View>
          {c.obra ? (
            <View style={s.dato}>
              <Text style={s.datoL}>Obra:</Text>
              <Text style={{ flex: 1 }}>{c.obra}</Text>
            </View>
          ) : null}
          {c.direccion ? (
            <View style={s.dato}>
              <Text style={s.datoL}>Dirección:</Text>
              <Text style={{ flex: 1 }}>{c.direccion}</Text>
            </View>
          ) : null}
          <View style={s.dato}>
            <Text style={s.datoL}>Presupuesto:</Text>
            <Text style={{ flex: 1 }}>N° {c.numero}</Text>
          </View>
        </View>

        <Text style={[s.intro, s.p]}>{intro}</Text>

        {textos.map((t) => (
          <Seccion key={t.clave} t={t} />
        ))}

        {/* Precios */}
        {visibles.length > 0 && (
          <View>
            <Text style={s.h2} minPresenceAhead={60}>
              Precios de los trabajos
            </Text>
            {hayAlternativas && (
              <Text style={[s.letras, { marginBottom: 2 }]}>Las opciones marcadas como alternativas son excluyentes entre sí: se elige una.</Text>
            )}
            {principales.map((t) => (
              <Renglon key={t.clave} t={t} />
            ))}
            {opcionales.length > 0 && (
              <>
                <Text style={s.etiqueta}>OPCIONALES</Text>
                {opcionales.map((t) => (
                  <Renglon key={t.clave} t={t} />
                ))}
              </>
            )}
          </View>
        )}

        <View wrap={false} style={{ marginTop: 14 }}>
          <Text>
            <Text style={{ fontFamily: "Helvetica-Bold" }}>Plazo de mantenimiento de oferta: </Text>
            {ajustes.validezDias} días.
          </Text>
          {ajustes.condicionesPago ? (
            <Text>
              <Text style={{ fontFamily: "Helvetica-Bold" }}>Condiciones de pago: </Text>
              {ajustes.condicionesPago}.
            </Text>
          ) : null}
        </View>

        {c.notas ? (
          <View wrap={false}>
            <Text style={s.h2}>Observaciones</Text>
            <Parrafos texto={c.notas} />
          </View>
        ) : null}

        {notas.length > 0 && (
          <View>
            <Text style={s.h2} minPresenceAhead={40}>
              Notas al presupuesto
            </Text>
            {notas.map((n, i) => {
              const sub = /^\s*-\s*/.test(n);
              return (
                <View key={i} style={[s.nota, sub ? { marginLeft: 14 } : {}]} wrap={false}>
                  <Text style={s.notaBullet}>{sub ? "–" : "•"}</Text>
                  <Text style={{ flex: 1 }}>{n.replace(/^\s*-\s*/, "")}</Text>
                </View>
              );
            })}
          </View>
        )}

        <View style={s.firma} wrap={false}>
          <Text>Sin otro particular, saluda atentamente,</Text>
          <Text style={{ marginTop: 22, fontFamily: "Helvetica-Bold" }}>{e.responsable}</Text>
          <Text style={{ color: MUTED }}>{e.nombre}</Text>
        </View>

        <View style={s.footer} fixed>
          <Text>
            {e.nombre}
            {e.email ? ` · ${e.email}` : ""}
          </Text>
          <Text render={({ pageNumber, totalPages }) => `Presupuesto ${c.numero} · ${pageNumber}/${totalPages}`} />
        </View>
      </Page>

      {anexo && (
        <Page size="A4" style={s.page}>
          <Text style={[s.h2, { marginTop: 0 }]}>Anexo · Detalle técnico</Text>

          {opciones.anexoTecnico && d.losa.length > 0 && (
            <>
              <Text style={s.grupo}>Losa radiante: circuitos por ambiente</Text>
              <View style={s.th}>
                <Text style={s.c1}>Ambiente</Text>
                <Text style={{ width: 70 }}>Colector</Text>
                <Text style={s.cN}>Superficie</Text>
                <Text style={s.cN}>Separación</Text>
                <Text style={s.cN}>Circuitos</Text>
                <Text style={s.cN}>Largo c/u</Text>
              </View>
              {d.losa.map((l) => (
                <View key={l.ambienteId} style={s.tr} wrap={false}>
                  <Text style={s.c1}>
                    {l.nombre} <Text style={{ color: MUTED }}>· {l.nivel}</Text>
                  </Text>
                  <Text style={{ width: 70, color: MUTED }}>{l.colector}</Text>
                  <Text style={s.cN}>{num(l.area)} m²</Text>
                  <Text style={s.cN}>{l.separacionCm} cm</Text>
                  <Text style={s.cN}>{l.circuitos}</Text>
                  <Text style={s.cN}>{num(l.largoCircuito, 0)} m</Text>
                </View>
              ))}
            </>
          )}

          {opciones.anexoTecnico && d.radiadores.length > 0 && (
            <>
              <Text style={s.grupo}>Radiadores por ambiente</Text>
              <View style={s.th}>
                <Text style={s.c1}>Ambiente</Text>
                <Text style={s.cN}>Superficie</Text>
                <Text style={s.cN}>Potencia</Text>
                <Text style={{ width: 120, textAlign: "right" }}>Radiadores</Text>
              </View>
              {d.radiadores.map((r) => (
                <View key={r.ambienteId} style={s.tr} wrap={false}>
                  <Text style={s.c1}>
                    {r.nombre} <Text style={{ color: MUTED }}>· {r.nivel}</Text>
                  </Text>
                  <Text style={s.cN}>{num(r.area)} m²</Text>
                  <Text style={s.cN}>{num(r.potenciaW, 0)} W</Text>
                  <Text style={{ width: 120, textAlign: "right" }}>
                    {r.unidades} × {r.seccionesPorUnidad} secciones
                  </Text>
                </View>
              ))}
            </>
          )}

          {opciones.anexoTecnico && (d.colectores.length > 0 || d.termostatos.length > 0) && (
            <View wrap={false}>
              {d.colectores.length > 0 && <Text style={s.grupo}>Colectores</Text>}
              {d.colectores.map((col) => (
                <Text key={col.nombre} style={{ fontSize: 9 }}>
                  {col.nombre}: {col.salidas} salidas{ubic(`col:${col.nombre}`) ? ` · ${ubic(`col:${col.nombre}`)}` : ""}
                </Text>
              ))}
              {d.termostatos.length > 0 && <Text style={s.grupo}>Termostatos</Text>}
              {d.termostatos.map((x) => (
                <Text key={x.nombre} style={{ fontSize: 9 }}>
                  {x.nombre}
                  {ubic(`term:${x.nombre}`) ? ` · ${ubic(`term:${x.nombre}`)}` : ""} <Text style={{ color: MUTED }}>({x.ambientes.join(", ")})</Text>
                </Text>
              ))}
              {d.generadores.some((g) => g.item) && <Text style={s.grupo}>Equipos</Text>}
              {d.generadores
                .filter((g) => g.item)
                .map((g, i) => (
                  <Text key={i} style={{ fontSize: 9 }}>
                    {g.cantidad > 1 ? `${g.cantidad} × ` : ""}
                    {g.item!.nombre} · requerido {num(g.requeridoKw)} kW
                    {g.sistema !== "todo" ? ` (${g.sistema})` : ""}
                  </Text>
                ))}
            </View>
          )}

          {opciones.anexoMateriales && c.materiales.length > 0 && (
            <>
              <Text style={[s.grupo, { marginTop: 14, fontSize: 10 }]}>Materiales y equipos</Text>
              {GRUPOS.filter((g) => c.materiales.some((l) => l.grupo === g)).map((g) => (
                <View key={g}>
                  <Text style={s.grupo}>{capitalizar(GRUPO_LABEL[g])}</Text>
                  {c.materiales
                    .filter((l) => l.grupo === g)
                    .map((l) => (
                      <View key={l.id} style={s.tr} wrap={false}>
                        <Text style={s.c1}>{l.descripcion}</Text>
                        <Text style={s.cN}>{num(l.cantidad, 2)}</Text>
                        <Text style={s.cU}>{l.unidad}</Text>
                      </View>
                    ))}
                </View>
              ))}
            </>
          )}

          <View style={s.footer} fixed>
            <Text>{e.nombre}</Text>
            <Text render={({ pageNumber, totalPages }) => `Presupuesto ${c.numero} · ${pageNumber}/${totalPages}`} />
          </View>
        </Page>
      )}
    </Document>
  );
}
