"use client";

import { AlertTriangle, CheckCircle2, Droplets, Flame, Gauge, GitFork, Layers, MapPin, Thermometer } from "lucide-react";
import { useMemo } from "react";
import { Guia, GUIAS } from "@/components/Guia";
import { Badge, Card, CardHeader, Field, Input, NumberInput, Segmented, Select, Toggle } from "@/components/ui";
import { calcularDiseno, elegirColectores, normalizarAmbiente, sistemaDe } from "@/lib/calc";
import { useStore } from "@/lib/store";
import type { Ambiente, ConfigInstalacion, Cotizacion, Sistema } from "@/lib/types";
import { cx, num } from "@/lib/util";

const CRITERIOS_COLECTOR = ["Central", "Accesible", "Fuera de dormitorios y baños", "Pared de 12–18 cm", "No debajo del tablero"];
const CRITERIOS_TERMOSTATO = ["Representativo", "Lejos de ventanas", "Sin sol directo", "Sin corrientes de aire", "Lejos de fuentes de calor", "Accesible"];

export function PasoDiseno({ c, update }: { c: Cotizacion; update: (p: Partial<Cotizacion>) => void }) {
  const { parametros: p, catalogo } = useStore();
  const d = useMemo(() => calcularDiseno(c, p, catalogo), [c, p, catalogo]);
  const cfg = d.config;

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
  /** Pasa todos los ambientes de una planta a un sistema (obras mixtas). */
  const setPlanta = (nivel: string, sistema: Sistema) => {
    if (!c.analisis) return;
    update({
      analisis: {
        ...c.analisis,
        ambientes: c.analisis.ambientes.map((a) => (normalizarAmbiente(a).nivel === nivel ? { ...normalizarAmbiente(a), sistema } : a)),
      },
    });
  };
  const radiadores = catalogo.filter((i) => i.tipoEquipo === "radiador");
  const sugerencia = (nombre: string) => c.analisis?.colectores?.find((x) => x.nombre === nombre);
  const plantas = [...new Set(d.activos.map((a) => a.nivel))];

  if (!d.activos.length) {
    return (
      <Card className="p-8 text-center text-sm text-muted">
        No hay ambientes para calefaccionar. Volvé al paso de Ambientes y cargá al menos uno con su superficie.
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <Guia g={d.hayLosa ? GUIAS.losa : GUIAS.radiadores} />

      {/* Sistema y criterios */}
      <Card>
        <CardHeader icon={<Layers className="size-[18px]" />} title="Sistema de calefacción" subtitle="Elegí el sistema y los criterios de diseño. Todo lo de abajo se recalcula al instante." />
        <div className="grid gap-5 p-5 sm:p-6 lg:grid-cols-2">
          <div className="grid grid-cols-3 gap-2 sm:gap-3 lg:col-span-2">
            {(
              [
                { v: "losa", t: "Losa radiante", s: "Caños bajo el piso, circuitos desde colectores" },
                { v: "radiadores", t: "Radiadores", s: "Radiadores de agua caliente por ambiente" },
                { v: "mixto", t: "Mixto", s: "Losa en unas plantas y radiadores en otras" },
              ] as const
            ).map((o) => (
              <button
                key={o.v}
                onClick={() => setCfg({ sistema: o.v })}
                className={cx(
                  "rounded-2xl border-2 p-3 text-left transition sm:p-4",
                  cfg.sistema === o.v ? "border-ember-400 bg-ember-50/60 shadow-glow" : "border-line hover:border-ember-200",
                )}
              >
                <div className="font-display text-[15px] font-semibold sm:text-[16px]">{o.t}</div>
                <div className="mt-0.5 hidden text-xs text-muted sm:block">{o.s}</div>
              </button>
            ))}
          </div>

          {cfg.sistema === "mixto" && (
            <div className="space-y-2 rounded-2xl bg-cream p-4 lg:col-span-2">
              <div className="text-[13px] font-medium text-ink-soft">¿Qué lleva cada planta?</div>
              {plantas.map((nivel) => {
                const amb = d.activos.filter((a) => a.nivel === nivel);
                const todosRad = amb.every((a) => sistemaDe(a, cfg) === "radiadores");
                const todosLosa = amb.every((a) => sistemaDe(a, cfg) === "losa");
                return (
                  <div key={nivel} className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-sm">
                      <span className="font-medium">{nivel}</span>{" "}
                      <span className="text-muted">· {amb.length} ambientes{!todosRad && !todosLosa ? " · combinado" : ""}</span>
                    </div>
                    <Segmented
                      className="w-auto"
                      value={todosRad ? "radiadores" : todosLosa ? "losa" : ("" as Sistema)}
                      onChange={(v) => v && setPlanta(nivel, v)}
                      opciones={[
                        { value: "losa", label: "Losa" },
                        { value: "radiadores", label: "Radiadores" },
                      ]}
                    />
                  </div>
                );
              })}
              <p className="text-xs text-muted">Se puede cambiar ambiente por ambiente en las tablas de abajo.</p>
            </div>
          )}

          {d.hayLosa && (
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
          )}
          {d.hayLosa && (
            <Field label="Demanda de la losa" hint="Entre 75 y 100 W/m² (§3.7). Con 75 W/m² la bomba coincide con las que elige la empresa.">
              <NumberInput value={cfg.demandaWm2} min={1} onChange={(n) => setCfg({ demandaWm2: n })} suffix="W/m²" />
            </Field>
          )}
          {d.hayRadiadores && (
            <Field label="Modelo de radiador (§4.2)" hint="Los W por sección son aproximados: verificalos con la tabla del fabricante en el Catálogo.">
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
          {d.hayRadiadores && (
            <Field label="Demanda de los radiadores" hint="Referencia: 100 W/m² (§4.1).">
              <NumberInput value={cfg.demandaRadiadoresWm2} min={1} onChange={(n) => setCfg({ demandaRadiadoresWm2: n })} suffix="W/m²" />
            </Field>
          )}

          <Field label="Control de temperatura (§3.6)" hint="Por planta: un termostato por nivel. Por sector: regulación independiente en cada sector térmico.">
            <Segmented
              value={cfg.control}
              onChange={(v) => setCfg({ control: v })}
              opciones={[
                { value: "planta", label: "Por planta" },
                { value: "sector", label: "Por sector" },
              ]}
            />
            {cfg.control === "planta" && (
              <label className="mt-2.5 flex items-center justify-between gap-3 rounded-xl bg-cream px-3 py-2 text-[13px]">
                <span>
                  Cotizar la sectorización por ambiente <span className="text-muted">como opcional</span>
                </span>
                <Toggle checked={cfg.ofrecerSectorizacion} onChange={(v) => setCfg({ ofrecerSectorizacion: v })} />
              </label>
            )}
          </Field>

          {d.hayRadiadores && (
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

          {d.hayLosa && (
            <Field label="Espuma de alta densidad y malla" hint="La empresa la suele cotizar aparte, como un trabajo opcional.">
              <Segmented
                value={cfg.espuma}
                onChange={(v) => setCfg({ espuma: v })}
                opciones={[
                  { value: "opcional", label: "Aparte" },
                  { value: "incluida", label: "Incluida" },
                  { value: "no", label: "No va" },
                ]}
              />
            </Field>
          )}
        </div>
      </Card>

      {/* Resultado por ambiente */}
      {d.hayLosa && <TablaLosa d={d} p={p} setAmb={setAmb} cfgSep={cfg.separacionCm} mixto={cfg.sistema === "mixto"} />}
      {d.hayRadiadores && <TablaRadiadores d={d} setAmb={setAmb} mixto={cfg.sistema === "mixto"} />}

      {/* Colectores y termostatos */}
      <div className="grid gap-5 lg:grid-cols-2">
        {d.colectores.length > 0 && (
          <Card>
            <CardHeader icon={<GitFork className="size-[18px]" />} title="Colectores (§3.5)" subtitle="Una salida por circuito o radiador. Se elige el colector del catálogo con las vías justas." />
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
                const fisicos = elegirColectores(catalogo, col.sistema === "losa" ? "colector" : "colector-rad", col.salidas);
                return (
                  <div key={`${col.sistema}|${col.nombre}`} className={cx("rounded-2xl border p-4", col.excede ? "border-bad/30 bg-bad-soft/40" : "border-line")}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="font-semibold">
                        {col.nombre} {d.hayLosa && d.hayRadiadores && <span className="text-xs font-normal text-muted">· {col.sistema === "losa" ? "losa" : "radiadores"}</span>}
                      </div>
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
                    {fisicos.length > 0 && <div className="mt-1 text-xs text-ink-soft">→ {fisicos.map((f) => f.nombre).join(" + ")}</div>}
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
          <CardHeader icon={<Flame className="size-[18px]" />} title="Equipo generador (§5)" subtitle="Se elige por la potencia. Verificá la potencia real en la tabla del fabricante." />
          <div className="space-y-4 p-5 sm:p-6">
            <div className="rounded-2xl bg-cream p-4">
              <div className="text-xs font-medium text-muted">Potencia total estimada</div>
              <div className="num mt-0.5 font-display text-3xl font-semibold tracking-tight">{num(d.requeridoKw, 1)} kW</div>
              <div className="mt-0.5 text-xs text-muted">
                {[d.hayLosa ? `${num(d.m2Losa)} m² × ${cfg.demandaWm2} W/m²` : "", d.hayRadiadores ? `${num(d.m2Radiadores)} m² × ${cfg.demandaRadiadoresWm2} W/m²` : ""].filter(Boolean).join(" + ")}
                {p.margenGenerador ? ` + ${p.margenGenerador}% de margen` : ""}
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
            {cfg.generador === "bomba" && (
              <Field label="Alimentación eléctrica" hint="Con 'Las dos' el presupuesto muestra calefacción monofásica y trifásica como alternativas.">
                <Segmented
                  value={cfg.fase}
                  onChange={(v) => setCfg({ fase: v, generadorElegido: "" })}
                  opciones={[
                    { value: "mono", label: "Monofásica" },
                    { value: "tri", label: "Trifásica" },
                    { value: "ambas", label: "Las dos" },
                  ]}
                />
              </Field>
            )}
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
            {d.generadores.length ? (
              d.generadores.map((g, i) => (
                <div key={i} className={cx("flex items-start gap-2.5 rounded-xl p-3 text-sm", g.alcanza ? "bg-ok-soft" : "bg-bad-soft")}>
                  {g.alcanza ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-ok" /> : <AlertTriangle className="mt-0.5 size-4 shrink-0 text-bad" />}
                  <div>
                    {g.sistema !== "todo" && <div className="text-xs font-medium text-muted">Para {g.sistema === "losa" ? "la losa radiante" : "los radiadores"}</div>}
                    <div className="font-medium">
                      {g.cantidad > 1 ? `${g.cantidad} × ` : ""}
                      {g.item?.nombre ?? "Sin equipos en el catálogo"}
                    </div>
                    <div className="text-xs text-ink-soft">
                      {g.item
                        ? g.alcanza
                          ? `Entrega ${num((g.item.potenciaKw ?? 0) * g.cantidad, 1)} kW para ${num(g.requeridoKw, 1)} kW necesarios.`
                          : `No alcanza: entrega ${num((g.item.potenciaKw ?? 0) * g.cantidad, 1)} kW y se necesitan ${num(g.requeridoKw, 1)} kW.`
                        : "Cargá equipos con su potencia en kW en el Catálogo."}
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-warn">No hay equipos de este tipo en el catálogo. Cargalos con su potencia en kW.</p>
            )}
            {d.generadores.length > 1 && (
              <p className="text-xs text-muted">En obras mixtas va una bomba por sistema: la losa trabaja a 35–40 °C y los radiadores a 55–65 °C.</p>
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
                <Field label="Equipo de agua caliente">
                  <Segmented
                    value={cfg.acsTipo}
                    onChange={(v) => setCfg({ acsTipo: v })}
                    opciones={[
                      { value: "monobloc", label: "Monobloc", sub: "tanque incorporado" },
                      { value: "split", label: "Split", sub: "con acumulador" },
                      { value: "ambas", label: "Las dos", sub: "como alternativas" },
                    ]}
                  />
                </Field>
                {cfg.acsTipo === "split" && (
                  <label className="flex items-center justify-between gap-3 rounded-xl bg-cream px-3 py-2 text-[13px]">
                    <span>Conectado a un anillo sanitario <span className="text-muted">(suma bomba de recirculación)</span></span>
                    <Toggle checked={cfg.acsAnillo} onChange={(v) => setCfg({ acsAnillo: v })} />
                  </label>
                )}
                <Field label="Personas que usan agua caliente" hint={`Se calculan ${p.litrosPorPersona} L por persona (ajustable en Directrices).`}>
                  <NumberInput value={cfg.acsPersonas} min={1} onChange={(n) => setCfg({ acsPersonas: Math.round(n) })} suffix="personas" />
                </Field>
                <div className={cx("flex items-start gap-2.5 rounded-xl p-3 text-sm", d.acumuladorAlcanza ? "bg-ok-soft" : "bg-bad-soft")}>
                  <Gauge className={cx("mt-0.5 size-4 shrink-0", d.acumuladorAlcanza ? "text-ok" : "text-bad")} />
                  <div>
                    <div className="font-medium">{d.equipoAcs?.nombre ?? "Sin equipos de ACS en el catálogo"}</div>
                    {d.acumulador && <div className="font-medium">+ {d.acumulador.nombre}</div>}
                    <div className="text-xs text-ink-soft">
                      Necesario: {d.litrosAcs} L.{cfg.acsTipo === "ambas" ? " La alternativa split con acumulador se cotiza en el presupuesto." : ""}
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
  mixto,
}: {
  d: ReturnType<typeof calcularDiseno>;
  p: { largoMaximo: number; largoObjetivo: number };
  setAmb: (id: string, patch: Partial<Ambiente>) => void;
  cfgSep: number;
  mixto: boolean;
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
          { k: "Colectores", v: String(d.colectores.filter((x) => x.sistema === "losa").length) },
          { k: "Potencia", v: `${num((d.m2Losa * d.config.demandaWm2) / 1000, 1)} kW`, hide: true },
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
                      {l.nivel} · {l.colector} · {l.sector}
                    </div>
                    {mixto && (
                      <button onClick={() => setAmb(l.ambienteId, { sistema: "radiadores" })} className="text-xs text-ember-700 hover:underline">
                        Pasar a radiadores
                      </button>
                    )}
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

function TablaRadiadores({
  d,
  setAmb,
  mixto,
}: {
  d: ReturnType<typeof calcularDiseno>;
  setAmb: (id: string, patch: Partial<Ambiente>) => void;
  mixto: boolean;
}) {
  const tot = d.metricas;
  const w = d.modeloRadiador?.wPorSeccion ?? 0;
  return (
    <Card>
      <CardHeader
        icon={<Layers className="size-[18px]" />}
        title="Radiadores por ambiente (§4.1 – §4.4)"
        subtitle={`Secciones = potencia ÷ ${w || "?"} W, redondeando para arriba. Los de más de 12 secciones se dividen. Los W por sección son aproximados.`}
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
                  <div className="text-xs text-muted">
                    {r.nivel} · {r.sector}
                  </div>
                  {mixto && (
                    <button onClick={() => setAmb(r.ambienteId, { sistema: "losa" })} className="text-xs text-ember-700 hover:underline">
                      Pasar a losa
                    </button>
                  )}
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
