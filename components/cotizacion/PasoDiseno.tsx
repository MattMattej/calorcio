"use client";

import { AlertTriangle, CheckCircle2, Droplets, Flame, Gauge, GitFork, Layers, MapPin, Thermometer } from "lucide-react";
import { useMemo } from "react";
import { Guia, GUIAS } from "@/components/Guia";
import { Badge, Card, CardHeader, Field, Input, NumberInput, Segmented, Select, Toggle } from "@/components/ui";
import { calcularDiseno, normalizarAmbiente } from "@/lib/calc";
import { useStore } from "@/lib/store";
import type { Ambiente, ConfigInstalacion, Cotizacion } from "@/lib/types";
import { cx, num } from "@/lib/util";

const CRITERIOS_COLECTOR = ["Central", "Accesible", "Fuera de dormitorios y baños", "Pared de 12–18 cm", "No debajo del tablero"];
const CRITERIOS_TERMOSTATO = ["Representativo", "Lejos de ventanas", "Sin sol directo", "Sin corrientes de aire", "Lejos de fuentes de calor", "Accesible"];

export function PasoDiseno({ c, update }: { c: Cotizacion; update: (p: Partial<Cotizacion>) => void }) {
  const { parametros: p, catalogo } = useStore();
  const d = useMemo(() => calcularDiseno(c, p, catalogo), [c, p, catalogo]);
  const cfg = d.config;
  const esLosa = cfg.sistema === "losa";

  const setCfg = (patch: Partial<ConfigInstalacion>) => update({ config: { ...cfg, ...patch } });
  const setUbic = (k: string, v: string) => update({ ubicaciones: { ...c.ubicaciones, [k]: v } });
  const setAmb = (id: string, patch: Partial<Ambiente>) => {
    if (!c.analisis) return;
    update({
      analisis: {
        ...c.analisis,
        ambientes: c.analisis.ambientes.map((a) => (a.id === id ? { ...normalizarAmbiente(a), ...patch } : a)),
      },
    });
  };
  const radiadores = catalogo.filter((i) => i.tipoEquipo === "radiador");
  const sugerencia = (nombre: string) => c.analisis?.colectores?.find((x) => x.nombre === nombre);

  if (!d.activos.length) {
    return (
      <Card className="p-8 text-center text-sm text-muted">
        No hay ambientes para calefaccionar. Volvé al paso de Ambientes y cargá al menos uno con su superficie.
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Guia g={esLosa ? GUIAS.losa : GUIAS.radiadores} />

      {/* Sistema y criterios */}
      <Card>
        <CardHeader icon={<Layers className="size-[18px]" />} title="Sistema de calefacción" subtitle="Elegí el sistema y los criterios de diseño. Todo lo de abajo se recalcula al instante." />
        <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-2">
          <div className="grid grid-cols-2 gap-3 lg:col-span-2">
            {(
              [
                { v: "losa", t: "Losa radiante", s: "Caños bajo el piso, circuitos desde colectores" },
                { v: "radiadores", t: "Radiadores", s: "Radiadores de agua caliente por ambiente" },
              ] as const
            ).map((o) => (
              <button
                key={o.v}
                onClick={() => setCfg({ sistema: o.v })}
                className={cx(
                  "rounded-2xl border-2 p-4 text-left transition",
                  cfg.sistema === o.v ? "border-ember-400 bg-ember-50/60 shadow-glow" : "border-line hover:border-ember-200",
                )}
              >
                <div className="font-display text-[16px] font-semibold">{o.t}</div>
                <div className="mt-0.5 text-xs text-muted">{o.s}</div>
              </button>
            ))}
          </div>

          {esLosa ? (
            <Field label="Separación entre caños (§3.1)" hint="15 cm lleva más caño y entrega más calor. Se puede cambiar por ambiente en la tabla.">
              <Segmented
                value={cfg.separacionCm}
                onChange={(v) => setCfg({ separacionCm: v })}
                opciones={[
                  { value: 15, label: "15 cm", sub: "6,7 m de caño/m²" },
                  { value: 20, label: "20 cm", sub: "5 m de caño/m²" },
                ]}
              />
            </Field>
          ) : (
            <Field label="Modelo de radiador (§4.2)" hint="Los W por sección salen de la tabla del fabricante. Se cargan en el Catálogo.">
              <Select value={d.modeloRadiador?.id ?? ""} onChange={(e) => setCfg({ modeloRadiador: e.target.value })}>
                {radiadores.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.alturaCm ? `${r.alturaCm} cm · ` : ""}
                    {r.wPorSeccion ?? "?"} W/sección · {r.nombre}
                  </option>
                ))}
              </Select>
            </Field>
          )}

          <Field
            label="Demanda térmica"
            hint={esLosa ? "Referencia para losa: entre 75 y 100 W/m² (§3.7)." : "Referencia para radiadores: 100 W/m² (§4.1)."}
          >
            <NumberInput value={cfg.demandaWm2} min={1} onChange={(n) => setCfg({ demandaWm2: n })} suffix="W/m²" />
          </Field>

          <Field label="Control de temperatura (§3.6)" hint="Por planta: un termostato por nivel. Por sector: regulación independiente en cada sector térmico.">
            <Segmented
              value={cfg.control}
              onChange={(v) => setCfg({ control: v })}
              opciones={[
                { value: "planta", label: "Por planta" },
                { value: "sector", label: "Por sector" },
              ]}
            />
          </Field>

          {!esLosa && (
            <Field label="Distribución de cañerías (§4.6)" hint="Con colector: un caño de ida y uno de vuelta por radiador. Ramificada: línea principal con derivaciones.">
              <Segmented
                value={cfg.distribucion}
                onChange={(v) => setCfg({ distribucion: v })}
                opciones={[
                  { value: "colector", label: "Con colector", sub: "punto a punto" },
                  { value: "ramificado", label: "Ramificada", sub: "más económica" },
                ]}
              />
            </Field>
          )}
        </div>
      </Card>

      {/* Resultado por ambiente */}
      {esLosa ? <TablaLosa d={d} p={p} setAmb={setAmb} cfgSep={cfg.separacionCm} /> : <TablaRadiadores d={d} />}

      {/* Colectores y termostatos */}
      <div className="grid gap-5 lg:grid-cols-2">
        {d.colectores.length > 0 && (
          <Card>
            <CardHeader icon={<GitFork className="size-[18px]" />} title="Colectores (§3.5)" subtitle="Una salida por circuito o radiador. Definí dónde va cada uno." />
            <div className="space-y-3 p-5 sm:p-6">
              <div className="flex flex-wrap gap-1.5">
                {CRITERIOS_COLECTOR.map((t) => (
                  <span key={t} className="rounded-full bg-sand px-2 py-0.5 text-[11px] text-ink-soft">
                    {t}
                  </span>
                ))}
              </div>
              {d.colectores.map((col) => {
                const sug = sugerencia(col.nombre);
                const k = `col:${col.nombre}`;
                return (
                  <div key={col.nombre} className={cx("rounded-2xl border p-4", col.excede ? "border-bad/30 bg-bad-soft/40" : "border-line")}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold">{col.nombre}</div>
                      <Badge tone={col.excede ? "bad" : "ok"}>
                        {col.salidas}/{p.salidasPorColector} salidas
                      </Badge>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sand">
                      <div
                        className={cx("h-full rounded-full", col.excede ? "bg-bad" : "ember-gradient")}
                        style={{ width: `${Math.min(100, (col.salidas / p.salidasPorColector) * 100)}%` }}
                      />
                    </div>
                    <div className="mt-2 text-xs text-muted">{col.ambientes.join(" · ")}</div>
                    {col.excede && <p className="mt-2 text-xs font-medium text-bad">Supera las salidas máximas: pasá algunos ambientes a otro colector en el paso Ambientes.</p>}
                    <div className="relative mt-3">
                      <MapPin className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
                      <Input value={c.ubicaciones?.[k] ?? ""} onChange={(e) => setUbic(k, e.target.value)} placeholder={sug?.ubicacion || "Ubicación (ej: placard del hall)"} className="h-10 pl-9 text-sm" />
                    </div>
                    {sug && !c.ubicaciones?.[k] && (
                      <button onClick={() => setUbic(k, sug.ubicacion)} className="mt-1.5 text-left text-xs text-ember-700 hover:underline">
                        Usar la sugerencia de la IA: {sug.ubicacion}
                        {sug.motivo ? ` (${sug.motivo})` : ""}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        <Card>
          <CardHeader
            icon={<Thermometer className="size-[18px]" />}
            title={`Termostatos (§3.6): ${d.termostatos.length}`}
            subtitle={cfg.control === "planta" ? "Uno por planta, en un punto central y representativo." : "Uno por sector térmico. Cada uno controla los circuitos de su sector."}
          />
          <div className="space-y-3 p-5 sm:p-6">
            <div className="flex flex-wrap gap-1.5">
              {CRITERIOS_TERMOSTATO.map((t) => (
                <span key={t} className="rounded-full bg-sand px-2 py-0.5 text-[11px] text-ink-soft">
                  {t}
                </span>
              ))}
            </div>
            {d.termostatos.map((t) => {
              const k = `term:${t.nombre}`;
              return (
                <div key={t.nombre} className="rounded-2xl border border-line p-4">
                  <div className="font-semibold">{t.nombre}</div>
                  <div className="mt-0.5 text-xs text-muted">Controla: {t.ambientes.join(" · ")}</div>
                  <Input value={c.ubicaciones?.[k] ?? ""} onChange={(e) => setUbic(k, e.target.value)} placeholder="Ubicación (ej: pared interior del living, junto a la puerta)" className="mt-3 h-10 text-sm" />
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Generador + ACS */}
      <Guia g={GUIAS.generador} />
      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader icon={<Flame className="size-[18px]" />} title="Equipo generador (§5)" subtitle="Se elige por la potencia total. Verificá la potencia real en la tabla del fabricante." />
          <div className="space-y-4 p-5 sm:p-6">
            <div className="rounded-2xl bg-cream p-4">
              <div className="text-xs font-medium text-muted">Potencia total estimada</div>
              <div className="num mt-0.5 font-display text-3xl font-semibold tracking-tight">{num(d.requeridoKw, 1)} kW</div>
              <div className="mt-0.5 text-xs text-muted">
                {num(d.m2)} m² × {cfg.demandaWm2} W/m²{p.margenGenerador ? ` + ${p.margenGenerador}% de margen` : ""}
              </div>
            </div>
            <Segmented
              value={cfg.generador}
              onChange={(v) => setCfg({ generador: v, generadorElegido: "" })}
              opciones={[
                { value: "bomba", label: "Bomba de calor" },
                { value: "caldera", label: "Caldera a gas", sub: "de condensación" },
              ]}
            />
            <Field label="Equipo">
              <Select value={cfg.generadorElegido} onChange={(e) => setCfg({ generadorElegido: e.target.value })}>
                <option value="">Automático: el más chico que alcanza</option>
                {d.candidatosGenerador.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.nombre} ({g.potenciaKw} kW)
                  </option>
                ))}
              </Select>
            </Field>
            {d.generador ? (
              <div className={cx("flex items-start gap-2.5 rounded-xl p-3 text-sm", d.generadorAlcanza ? "bg-ok-soft" : "bg-bad-soft")}>
                {d.generadorAlcanza ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0 text-bad" />}
                <div>
                  <div className="font-medium">{d.generador.nombre}</div>
                  <div className="text-xs text-ink-soft">
                    {d.generadorAlcanza
                      ? `Entrega ${d.generador.potenciaKw} kW para ${num(d.requeridoKw, 1)} kW necesarios.`
                      : `No alcanza: entrega ${d.generador.potenciaKw} kW y se necesitan ${num(d.requeridoKw, 1)} kW. Sumá un equipo más grande al catálogo.`}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-warn">No hay equipos de este tipo en el catálogo. Cargalos con su potencia en kW.</p>
            )}
          </div>
        </Card>

        <Card>
          <CardHeader
            icon={<Droplets className="size-[18px]" />}
            title="Agua caliente sanitaria (§6)"
            subtitle="Opcional e independiente de la calefacción."
            action={<Toggle checked={cfg.acs} onChange={(v) => setCfg({ acs: v, generadorElegido: "" })} />}
          />
          <div className="p-5 sm:p-6">
            {!cfg.acs ? (
              <p className="text-sm text-muted">El presupuesto no incluye agua caliente sanitaria. Activalo si el cliente la necesita.</p>
            ) : cfg.generador === "caldera" ? (
              <div className="rounded-xl bg-cream p-4 text-sm text-ink-soft">
                Con caldera se usa una <b className="text-ink">caldera mixta</b>, que abastece calefacción y ACS. El equipo de la izquierda ya se eligió entre las mixtas.
              </div>
            ) : (
              <div className="space-y-4">
                <Field label="Personas que usan agua caliente" hint={`Se calculan ${p.litrosPorPersona} L por persona (ajustable en Directrices).`}>
                  <NumberInput value={cfg.acsPersonas} min={1} onChange={(n) => setCfg({ acsPersonas: Math.round(n) })} suffix="personas" />
                </Field>
                <div className={cx("flex items-start gap-2.5 rounded-xl p-3 text-sm", d.acumuladorAlcanza ? "bg-ok-soft" : "bg-bad-soft")}>
                  <Gauge className={cx("mt-0.5 size-4 shrink-0", d.acumuladorAlcanza ? "text-ok" : "text-bad")} />
                  <div>
                    <div className="font-medium">{d.acumulador?.nombre ?? "Sin acumuladores en el catálogo"}</div>
                    <div className="text-xs text-ink-soft">
                      Necesario: {d.litrosAcs} L. Verificá que la bomba de calor sea compatible con el acumulador.
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}

function TablaLosa({
  d,
  p,
  setAmb,
  cfgSep,
}: {
  d: ReturnType<typeof calcularDiseno>;
  p: { largoMaximo: number; largoObjetivo: number };
  setAmb: (id: string, patch: Partial<Ambiente>) => void;
  cfgSep: number;
}) {
  const tot = d.metricas;
  return (
    <Card>
      <CardHeader
        icon={<Layers className="size-[18px]" />}
        title="Circuitos de losa (§3.2 – §3.4)"
        subtitle={`Caño = superficie ÷ separación + ida y vuelta al colector. Cada circuito busca ${p.largoObjetivo} m y no pasa de ${p.largoMaximo} m.`}
      />
      <div className="grid grid-cols-3 gap-3 px-5 pt-4 sm:grid-cols-4 sm:px-6">
        {[
          { k: "Circuitos", v: String(tot.circuitos) },
          { k: "Metros de caño", v: `${num(tot.metrosCano, 0)} m` },
          { k: "Colectores", v: String(tot.colectores) },
          { k: "Potencia", v: `${num(d.potenciaW / 1000, 1)} kW`, hide: true },
        ].map((x) => (
          <div key={x.k} className={cx("rounded-2xl bg-cream px-3.5 py-3", x.hide && "hidden sm:block")}>
            <div className="text-[11.5px] text-muted">{x.k}</div>
            <div className="num font-display text-lg font-semibold">{x.v}</div>
          </div>
        ))}
      </div>
      <div className="scroll-x p-3 sm:p-4">
        <table className="w-full min-w-[760px] text-sm">
          <thead>
            <tr className="text-left text-xs font-medium text-muted">
              <th className="px-2 py-2">Ambiente</th>
              <th className="w-20 px-2 py-2 text-right">m²</th>
              <th className="w-28 px-2 py-2">Separación</th>
              <th className="w-24 px-2 py-2 text-right">Caño activo</th>
              <th className="w-24 px-2 py-2 text-right">Ida y vuelta</th>
              <th className="w-24 px-2 py-2 text-center">Circuitos</th>
              <th className="w-28 px-2 py-2 text-right">Largo c/u</th>
              <th className="w-24 px-2 py-2 text-right">Potencia</th>
            </tr>
          </thead>
          <tbody>
            {d.losa.map((l) => {
              const ok = l.largoCircuito <= p.largoMaximo && !l.alerta;
              return (
                <tr key={l.ambienteId} className="border-t border-line/70">
                  <td className="px-2 py-2.5">
                    <div className="font-medium">{l.nombre}</div>
                    <div className="text-xs text-muted">
                      {l.colector} · {l.sector}
                    </div>
                    {l.alerta && <div className="mt-0.5 text-xs text-bad">{l.alerta}</div>}
                  </td>
                  <td className="num px-2 py-2.5 text-right">{num(l.area)}</td>
                  <td className="px-2 py-2.5">
                    <Select
                      value={String(l.separacionCm === cfgSep ? 0 : l.separacionCm)}
                      onChange={(e) => setAmb(l.ambienteId, { separacionCm: Number(e.target.value) })}
                      className="h-8 pr-7 text-[13px]"
                    >
                      <option value="0">{cfgSep} cm (obra)</option>
                      {[15, 20].filter((v) => v !== cfgSep).map((v) => (
                        <option key={v} value={v}>
                          {v} cm
                        </option>
                      ))}
                    </Select>
                  </td>
                  <td className="num px-2 py-2.5 text-right">{num(l.canoActivo, 0)} m</td>
                  <td className={cx("num px-2 py-2.5 text-right", l.distanciaEstimada && "text-warn")} title={l.distanciaEstimada ? "Distancia por defecto: cargá la real en Ambientes" : undefined}>
                    2 × {num(l.distancia)} m{l.distanciaEstimada ? "*" : ""}
                  </td>
                  <td className="px-2 py-2.5 text-center">
                    <span className="num inline-flex size-7 items-center justify-center rounded-full bg-ember-50 font-semibold text-ember-700">{l.circuitos}</span>
                  </td>
                  <td className="px-2 py-2.5 text-right">
                    <Badge tone={ok ? (l.largoCircuito >= 60 ? "ok" : "neutral") : "bad"}>{num(l.largoCircuito, 0)} m</Badge>
                  </td>
                  <td className="num px-2 py-2.5 text-right text-ink-soft">{num(l.potenciaW, 0)} W</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {d.losa.some((l) => l.distanciaEstimada) && (
          <p className="mt-2 px-2 text-xs text-warn">* Distancia al colector por defecto. Cargá la real en el paso Ambientes para afinar los metros de caño.</p>
        )}
      </div>
    </Card>
  );
}

function TablaRadiadores({ d }: { d: ReturnType<typeof calcularDiseno> }) {
  const tot = d.metricas;
  const w = d.modeloRadiador?.wPorSeccion ?? 0;
  return (
    <Card>
      <CardHeader
        icon={<Layers className="size-[18px]" />}
        title="Radiadores por ambiente (§4.1 – §4.4)"
        subtitle={`Secciones = potencia ÷ ${w || "?"} W, redondeando para arriba. Los de más de 12 secciones se dividen.`}
      />
      <div className="grid grid-cols-3 gap-3 px-5 pt-4 sm:px-6">
        {[
          { k: "Radiadores", v: String(tot.radiadores) },
          { k: "Secciones", v: String(tot.secciones) },
          { k: "Multicapa", v: `${num(tot.metrosMulticapa, 0)} m` },
        ].map((x) => (
          <div key={x.k} className="rounded-2xl bg-cream px-3.5 py-3">
            <div className="text-[11.5px] text-muted">{x.k}</div>
            <div className="num font-display text-lg font-semibold">{x.v}</div>
          </div>
        ))}
      </div>
      <div className="scroll-x p-3 sm:p-4">
        <table className="w-full min-w-[640px] text-sm">
          <thead>
            <tr className="text-left text-xs font-medium text-muted">
              <th className="px-2 py-2">Ambiente</th>
              <th className="w-20 px-2 py-2 text-right">m²</th>
              <th className="w-28 px-2 py-2 text-right">Potencia</th>
              <th className="w-24 px-2 py-2 text-right">Secciones</th>
              <th className="w-36 px-2 py-2 text-center">Radiadores</th>
              <th className="w-28 px-2 py-2 text-right">Instalado</th>
            </tr>
          </thead>
          <tbody>
            {d.radiadores.map((r) => (
              <tr key={r.ambienteId} className="border-t border-line/70">
                <td className="px-2 py-2.5">
                  <div className="font-medium">{r.nombre}</div>
                  <div className="text-xs text-muted">{r.sector}</div>
                </td>
                <td className="num px-2 py-2.5 text-right">{num(r.area)}</td>
                <td className="num px-2 py-2.5 text-right">{num(r.potenciaW, 0)} W</td>
                <td className="num px-2 py-2.5 text-right">{r.secciones}</td>
                <td className="px-2 py-2.5 text-center">
                  <span className="rounded-full bg-ember-50 px-2.5 py-1 text-[13px] font-semibold text-ember-700">
                    {r.unidades} × {r.seccionesPorUnidad} secc.
                  </span>
                </td>
                <td className="num px-2 py-2.5 text-right text-ink-soft">{num(r.potenciaInstaladaW, 0)} W</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!w && <p className="mt-2 px-2 text-xs text-bad">El modelo elegido no tiene W por sección cargados en el catálogo.</p>}
      </div>
    </Card>
  );
}
