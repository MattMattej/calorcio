"use client";

import {
  AlertTriangle,
  Box,
  HelpCircle,
  LayoutGrid,
  MapPin,
  MessageSquareText,
  Plus,
  Send,
  Sparkles,
  Trash2,
  Users,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Guia, GUIAS } from "@/components/Guia";
import { Badge, Button, Card, CardHeader, Empty, Input, NumberInput, Select, Textarea, Toggle } from "@/components/ui";
import { ambientesActivos, colectorDe, normalizarAmbiente, sectorDe } from "@/lib/calc";
import { useSesion } from "@/lib/session";
import { useStore } from "@/lib/store";
import type { Ambiente, Analisis, Confianza, Cotizacion, ElementoDetectado } from "@/lib/types";
import { cx, num } from "@/lib/util";

const CONF: Record<Confianza, { tone: "ok" | "warn" | "bad"; label: string; tip: string }> = {
  alta: { tone: "ok", label: "Alta", tip: "La superficie está escrita en el plano" },
  media: { tone: "warn", label: "Media", tip: "Calculada con las cotas" },
  baja: { tone: "bad", label: "Baja", tip: "Estimada: conviene revisarla" },
};

export function PasoAnalisis({
  c,
  update,
  onRefinar,
}: {
  c: Cotizacion;
  update: (p: Partial<Cotizacion>) => void;
  onRefinar: (pedido: string) => void;
}) {
  const catalogo = useStore((s) => s.catalogo);
  const parametros = useStore((s) => s.parametros);
  const plano = useSesion((s) => s.planos[c.id]);
  const [pedido, setPedido] = useState("");
  const a = c.analisis;
  const ambientes = useMemo(() => (a?.ambientes ?? []).map(normalizarAmbiente), [a]);
  const activos = ambientesActivos(ambientes);

  const sectores = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const x of activos) m.set(sectorDe(x), [...(m.get(sectorDe(x)) ?? []), x.nombre || "Sin nombre"]);
    return [...m.entries()];
  }, [activos]);
  const colectoresUsados = useMemo(
    () => [...new Set([...(a?.colectores ?? []).map((x) => x.nombre), ...activos.map(colectorDe)])],
    [a, activos],
  );

  if (!a) {
    return (
      <Card>
        <Empty
          icon={<Sparkles className="size-6" />}
          title="Todavía no hay análisis"
          text="Volvé al paso anterior para analizar el plano con IA, o cargá los ambientes a mano."
        />
      </Card>
    );
  }

  const setA = (patch: Partial<Analisis>) => update({ analisis: { ...a, ambientes, ...patch } });
  const setAmb = (id: string, patch: Partial<Ambiente>) =>
    setA({ ambientes: ambientes.map((x) => (x.id === id ? { ...x, ...patch } : x)) });
  const setEl = (id: string, patch: Partial<ElementoDetectado>) =>
    setA({ elementos: a.elementos.map((x) => (x.id === id ? { ...x, ...patch } : x)) });
  const quitar = (id: string) => setA({ ambientes: ambientes.filter((y) => y.id !== id) });

  const agregarAmbiente = () =>
    setA({
      ambientes: [
        ...ambientes,
        normalizarAmbiente({ nivel: ambientes.at(-1)?.nivel ?? "Planta baja", colector: ambientes.at(-1)?.colector ?? "C1" }),
      ],
    });

  const m2 = activos.reduce((s, x) => s + x.area, 0);
  const plantas = new Set(activos.map((x) => x.nivel)).size;

  return (
    <div className="space-y-5">
      <Guia g={GUIAS.ambientes} />

      {/* Resumen + métricas */}
      <div className="grid gap-5 lg:grid-cols-[1fr_auto]">
        <Card className="p-5 sm:p-6">
          <div className="flex items-center gap-2 text-[13px] font-medium text-ember-600">
            <Sparkles className="size-4" /> {a.modelo ? "Lo que entendió la IA" : "Carga manual"}
          </div>
          {a.resumen ? (
            <p className="mt-2 text-[15px] leading-relaxed text-ink">{a.resumen}</p>
          ) : (
            <p className="mt-2 text-[15px] text-muted">Agregá los ambientes con su superficie, sector y colector.</p>
          )}
          {a.escala && <p className="mt-2 text-xs text-muted">Escala: {a.escala}</p>}
        </Card>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-[460px] lg:grid-cols-2">
          {[
            { k: "m² a calefaccionar", v: num(m2) },
            { k: "Ambientes", v: String(activos.length) },
            { k: "Sectores térmicos", v: String(sectores.length) },
            { k: "Plantas", v: String(plantas) },
          ].map((x, i) => (
            <Card key={x.k} className={cx("p-4", i === 0 && "border-ember-200 bg-ember-50/60")}>
              <div className="text-xs font-medium text-muted">{x.k}</div>
              <div className={cx("num mt-1 font-display text-2xl font-semibold tracking-tight", i === 0 && "text-ember-700")}>{x.v}</div>
            </Card>
          ))}
        </div>
      </div>

      {/* Advertencias y preguntas */}
      {(a.advertencias.length > 0 || a.preguntas.length > 0) && (
        <div className="grid gap-3 md:grid-cols-2">
          {a.advertencias.length > 0 && (
            <div className="rounded-3xl border border-warn/20 bg-warn-soft p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-warn">
                <AlertTriangle className="size-4" /> Para revisar
              </div>
              <ul className="mt-2 space-y-1.5 text-[13.5px] leading-relaxed text-ink-soft">
                {a.advertencias.map((w, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="mt-2 size-1 shrink-0 rounded-full bg-warn" />
                    {w}
                  </li>
                ))}
              </ul>
            </div>
          )}
          {a.preguntas.length > 0 && (
            <div className="rounded-3xl border border-ember-100 bg-ember-50/60 p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-ember-700">
                <HelpCircle className="size-4" /> La IA pregunta
              </div>
              <ul className="mt-2 space-y-1.5 text-[13.5px] leading-relaxed text-ink-soft">
                {a.preguntas.map((w, i) => (
                  <li key={i}>
                    <button className="text-left hover:text-ember-700" title="Usar como base para pedir una corrección" onClick={() => setPedido((p) => (p ? `${p}\n` : "") + `${w} → `)}>
                      <span className="mr-2 inline-block size-1 translate-y-[-3px] rounded-full bg-ember-500" />
                      {w}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}

      {/* Ambientes */}
      <Card>
        <CardHeader
          icon={<LayoutGrid className="size-[18px]" />}
          title="Ambientes"
          subtitle="Superficie, sector térmico y colector de cada ambiente. Con esto se calculan circuitos o radiadores, termostatos y potencia."
          action={
            <Button size="sm" variant="soft" icon={<Plus className="size-4" />} onClick={agregarAmbiente}>
              <span className="hidden sm:inline">Agregar</span>
            </Button>
          }
        />
        <datalist id="sectores">
          {sectores.map(([s]) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <datalist id="colectores">
          {colectoresUsados.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
        <div className="p-3 sm:p-4">
          {/* Escritorio */}
          <div className="scroll-x hidden lg:block">
            <table className="w-full min-w-[980px] text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-muted">
                  <th className="w-12 px-1.5 py-2">Calef.</th>
                  <th className="px-1.5 py-2">Ambiente</th>
                  <th className="w-32 px-1.5 py-2">Planta</th>
                  <th className="w-44 px-1.5 py-2">Sector térmico</th>
                  <th className="w-24 px-1.5 py-2 text-right">m²</th>
                  <th className="w-24 px-1.5 py-2 text-right">Perímetro</th>
                  <th className="w-24 px-1.5 py-2">Colector</th>
                  <th className="w-24 px-1.5 py-2 text-right" title="Distancia por recorrido desde el colector">Dist. col.</th>
                  <th className="w-16 px-1.5 py-2">Conf.</th>
                  <th className="w-9" />
                </tr>
              </thead>
              <tbody>
                {ambientes.map((x) => (
                  <tr key={x.id} className={cx("border-t border-line/70 align-top", !x.calefaccionar && "opacity-50")}>
                    <td className="px-1.5 py-2 pt-3.5">
                      <Toggle checked={x.calefaccionar} onChange={(v) => setAmb(x.id, { calefaccionar: v })} />
                    </td>
                    <td className="px-1.5 py-2">
                      <Input value={x.nombre} onChange={(e) => setAmb(x.id, { nombre: e.target.value })} className="h-9" placeholder="Nombre" />
                      {(x.uso || x.notas) && (
                        <div className="mt-1 px-1 text-xs leading-snug text-muted">
                          {x.uso && <span className="font-medium text-ink-soft">{x.uso}</span>}
                          {x.uso && x.notas && " · "}
                          {x.notas}
                        </div>
                      )}
                    </td>
                    <td className="px-1.5 py-2">
                      <Input value={x.nivel} onChange={(e) => setAmb(x.id, { nivel: e.target.value })} className="h-9" />
                    </td>
                    <td className="px-1.5 py-2">
                      <Input list="sectores" value={x.sector} onChange={(e) => setAmb(x.id, { sector: e.target.value })} className="h-9" placeholder={x.nombre || "Sector"} />
                    </td>
                    <td className="px-1.5 py-2">
                      <NumberInput value={x.area} min={0} onChange={(n) => setAmb(x.id, { area: n, confianza: "alta" })} className="[&_input]:h-9" />
                    </td>
                    <td className="px-1.5 py-2">
                      <NumberInput value={x.perimetro} min={0} onChange={(n) => setAmb(x.id, { perimetro: n })} className="[&_input]:h-9" suffix="m" />
                    </td>
                    <td className="px-1.5 py-2">
                      <Input list="colectores" value={x.colector} onChange={(e) => setAmb(x.id, { colector: e.target.value })} className="h-9" placeholder="C1" />
                    </td>
                    <td className="px-1.5 py-2">
                      <NumberInput
                        value={x.distanciaColector || null}
                        min={0}
                        onChange={(n) => setAmb(x.id, { distanciaColector: n })}
                        className="[&_input]:h-9"
                        suffix="m"
                        placeholder={String(parametros.distanciaColectorDefault)}
                      />
                    </td>
                    <td className="px-1.5 py-2 pt-3.5">
                      <span title={CONF[x.confianza].tip}>
                        <Badge tone={CONF[x.confianza].tone}>{CONF[x.confianza].label}</Badge>
                      </span>
                    </td>
                    <td className="px-0.5 py-2">
                      <button onClick={() => quitar(x.id)} className="rounded-lg p-2 text-muted hover:bg-bad-soft hover:text-bad" aria-label="Quitar">
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Móvil y tablet */}
          <div className="space-y-2.5 lg:hidden">
            {ambientes.map((x) => (
              <div key={x.id} className={cx("rounded-2xl border border-line p-3.5 transition", !x.calefaccionar && "bg-sand/40 opacity-70")}>
                <div className="flex items-center gap-2">
                  <Input value={x.nombre} onChange={(e) => setAmb(x.id, { nombre: e.target.value })} className="h-10 flex-1 font-medium" placeholder="Nombre" />
                  <button onClick={() => quitar(x.id)} className="rounded-lg p-2 text-muted hover:text-bad" aria-label="Quitar">
                    <Trash2 className="size-4" />
                  </button>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <label className="text-xs text-muted">
                    m²
                    <NumberInput value={x.area} min={0} onChange={(n) => setAmb(x.id, { area: n, confianza: "alta" })} className="mt-1 [&_input]:h-10" />
                  </label>
                  <label className="text-xs text-muted">
                    Perímetro
                    <NumberInput value={x.perimetro} min={0} onChange={(n) => setAmb(x.id, { perimetro: n })} className="mt-1 [&_input]:h-10" suffix="m" />
                  </label>
                  <label className="text-xs text-muted">
                    Planta
                    <Input value={x.nivel} onChange={(e) => setAmb(x.id, { nivel: e.target.value })} className="mt-1 h-10" />
                  </label>
                  <label className="text-xs text-muted">
                    Sector térmico
                    <Input list="sectores" value={x.sector} onChange={(e) => setAmb(x.id, { sector: e.target.value })} className="mt-1 h-10" placeholder={x.nombre || "Sector"} />
                  </label>
                  <label className="text-xs text-muted">
                    Colector
                    <Input list="colectores" value={x.colector} onChange={(e) => setAmb(x.id, { colector: e.target.value })} className="mt-1 h-10" placeholder="C1" />
                  </label>
                  <label className="text-xs text-muted">
                    Distancia al colector
                    <NumberInput
                      value={x.distanciaColector || null}
                      min={0}
                      onChange={(n) => setAmb(x.id, { distanciaColector: n })}
                      className="mt-1 [&_input]:h-10"
                      suffix="m"
                      placeholder={String(parametros.distanciaColectorDefault)}
                    />
                  </label>
                </div>
                <div className="mt-2.5 flex items-center justify-between">
                  <Toggle checked={x.calefaccionar} onChange={(v) => setAmb(x.id, { calefaccionar: v })} label="Calefaccionar" />
                  <div className="flex items-center gap-1.5 text-xs text-muted">
                    {x.uso}
                    <Badge tone={CONF[x.confianza].tone}>{CONF[x.confianza].label}</Badge>
                  </div>
                </div>
                {x.notas && <p className="mt-2 text-xs text-muted">{x.notas}</p>}
              </div>
            ))}
          </div>
          {ambientes.length === 0 && (
            <div className="py-8 text-center">
              <p className="text-sm text-muted">No hay ambientes cargados.</p>
              <Button className="mt-3" size="sm" variant="soft" icon={<Plus className="size-4" />} onClick={agregarAmbiente}>
                Agregar ambiente
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* Sectores + colectores sugeridos */}
      <div className="grid gap-5 md:grid-cols-2">
        <Card>
          <CardHeader icon={<Users className="size-[18px]" />} title="Sectores térmicos" subtitle="Ambientes que comparten el control de temperatura. Para juntar dos, poneles el mismo sector." />
          <div className="space-y-2 p-5 sm:p-6">
            {sectores.length === 0 && <p className="text-sm text-muted">Sin ambientes activos.</p>}
            {sectores.map(([s, lista]) => (
              <div key={s} className="flex items-start justify-between gap-3 rounded-xl bg-cream px-3.5 py-2.5 text-sm">
                <span className="font-medium">{s}</span>
                <span className="text-right text-xs text-muted">{lista.length > 1 ? lista.join(" + ") : "1 ambiente"}</span>
              </div>
            ))}
          </div>
        </Card>
        <Card>
          <CardHeader icon={<MapPin className="size-[18px]" />} title="Colectores propuestos" subtitle="Dónde sugiere la IA ubicar cada colector y por qué. Se confirma en el paso siguiente." />
          <div className="space-y-2 p-5 sm:p-6">
            {(a.colectores ?? []).length === 0 && <p className="text-sm text-muted">La IA no propuso ubicaciones. Se definen en el paso de Diseño.</p>}
            {(a.colectores ?? []).map((col) => (
              <div key={col.nombre} className="rounded-xl bg-cream px-3.5 py-2.5 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="font-medium">{col.nombre}</span>
                  <span className="text-xs text-muted">{col.nivel}</span>
                </div>
                <div className="mt-0.5 text-ink-soft">{col.ubicacion}</div>
                {col.motivo && <div className="mt-0.5 text-xs text-muted">{col.motivo}</div>}
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Elementos detectados */}
      <Card>
        <CardHeader
          icon={<Box className="size-[18px]" />}
          title="Elementos detectados en el plano"
          subtitle="Calderas, tanques, tableros, salas técnicas… Asociá un ítem del catálogo para sumarlo al presupuesto."
          action={
            <Button size="sm" variant="soft" icon={<Plus className="size-4" />} onClick={() => setA({ elementos: [...a.elementos, { id: crypto.randomUUID().slice(0, 8), tipo: "", descripcion: "", cantidad: 1, ubicacion: "", sku: "" }] })}>
              <span className="hidden sm:inline">Agregar</span>
            </Button>
          }
        />
        <div className="space-y-2 p-4 sm:p-5">
          {a.elementos.length === 0 && <p className="py-4 text-center text-sm text-muted">No se detectaron elementos especiales.</p>}
          {a.elementos.map((e) => (
            <div key={e.id} className="rounded-2xl border border-line p-3">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-2">
                  <Input value={e.descripcion || e.tipo} onChange={(ev) => setEl(e.id, { descripcion: ev.target.value })} className="h-10 flex-1" placeholder="Descripción" />
                  <button onClick={() => setA({ elementos: a.elementos.filter((y) => y.id !== e.id) })} className="rounded-lg p-2 text-muted hover:bg-bad-soft hover:text-bad sm:order-last" aria-label="Quitar">
                    <Trash2 className="size-4" />
                  </button>
                </div>
                <div className="flex gap-2">
                  <NumberInput value={e.cantidad} min={0} onChange={(n) => setEl(e.id, { cantidad: n })} className="w-24 shrink-0 [&_input]:h-10" suffix="u" />
                  <Select value={e.sku} onChange={(ev) => setEl(e.id, { sku: ev.target.value })} className="h-10 min-w-0 flex-1 text-sm sm:w-64">
                    <option value="">No sumar al presupuesto</option>
                    {catalogo.map((it) => (
                      <option key={it.id} value={it.sku}>
                        {it.nombre}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>
              {e.ubicacion && <div className="mt-1.5 px-1 text-xs text-muted">📍 {e.ubicacion}</div>}
            </div>
          ))}
        </div>
      </Card>

      {/* Refinar */}
      {a.modelo && (
        <Card className="p-5 sm:p-6">
          <div className="flex items-center gap-2 font-display text-[17px] font-semibold">
            <MessageSquareText className="size-5 text-ember-500" /> Pedile una corrección a la IA
          </div>
          <p className="mt-1 text-[13px] text-muted">
            Ej: “El quincho también va”, “El vestidor va con el dormitorio principal”, “Poné el colector de arriba en el placard del hall”.
          </p>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <Textarea value={pedido} onChange={(e) => setPedido(e.target.value)} rows={2} className="min-h-12 flex-1" placeholder="¿Qué hay que corregir?" />
            <Button
              variant="primary"
              className="sm:h-auto sm:self-stretch"
              disabled={!pedido.trim() || !plano}
              onClick={() => {
                onRefinar(pedido.trim());
                setPedido("");
              }}
              icon={<Send className="size-4" />}
            >
              Corregir
            </Button>
          </div>
          {!plano && <p className="mt-2 text-xs text-warn">Para pedir correcciones, volvé al paso 1 y cargá de nuevo el PDF.</p>}
        </Card>
      )}
    </div>
  );
}
