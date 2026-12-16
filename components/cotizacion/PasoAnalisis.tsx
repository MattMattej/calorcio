"use client";

import {
  AlertTriangle,
  Box,
  HelpCircle,
  LayoutGrid,
  MessageSquareText,
  Plus,
  Send,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useMemo, useState } from "react";
import { Badge, Button, Card, CardHeader, Empty, Input, NumberInput, Select, Textarea, Toggle } from "@/components/ui";
import { calcularMetricas } from "@/lib/calc";
import { useSesion } from "@/lib/session";
import { useStore } from "@/lib/store";
import type { Ambiente, Analisis, Confianza, Cotizacion, ElementoDetectado } from "@/lib/types";
import { cx, num, uid } from "@/lib/util";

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
  const parametros = useStore((s) => s.parametros);
  const catalogo = useStore((s) => s.catalogo);
  const plano = useSesion((s) => s.planos[c.id]);
  const [pedido, setPedido] = useState("");
  const a = c.analisis;

  const m = useMemo(() => calcularMetricas(a?.ambientes ?? [], parametros), [a, parametros]);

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

  const setA = (patch: Partial<Analisis>) => update({ analisis: { ...a, ...patch } });
  const setAmb = (id: string, patch: Partial<Ambiente>) =>
    setA({ ambientes: a.ambientes.map((x) => (x.id === id ? { ...x, ...patch } : x)) });
  const setEl = (id: string, patch: Partial<ElementoDetectado>) =>
    setA({ elementos: a.elementos.map((x) => (x.id === id ? { ...x, ...patch } : x)) });

  const agregarAmbiente = () =>
    setA({
      ambientes: [
        ...a.ambientes,
        {
          id: uid(),
          nombre: "",
          nivel: a.ambientes.at(-1)?.nivel ?? "Planta baja",
          area: 0,
          perimetro: 0,
          calefaccionar: true,
          tipoPiso: "",
          notas: "",
          confianza: "alta",
        },
      ],
    });

  return (
    <div className="space-y-5">
      {/* Resumen + métricas */}
      <div className="grid gap-5 lg:grid-cols-[1fr_auto]">
        <Card className="p-5 sm:p-6">
          <div className="flex items-center gap-2 text-[13px] font-medium text-ember-600">
            <Sparkles className="size-4" /> {a.modelo ? "Lo que entendió la IA" : "Carga manual"}
          </div>
          {a.resumen ? (
            <p className="mt-2 text-[15px] leading-relaxed text-ink">{a.resumen}</p>
          ) : (
            <p className="mt-2 text-[15px] text-muted">Agregá los ambientes con sus superficies para calcular los materiales.</p>
          )}
          {a.escala && <p className="mt-2 text-xs text-muted">Escala: {a.escala}</p>}
        </Card>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:w-[460px] lg:grid-cols-2">
          {[
            { k: "m² a calefaccionar", v: num(m.m2) },
            { k: "Ambientes", v: String(m.ambientes) },
            { k: "Circuitos", v: String(m.circuitos) },
            { k: "Colectores", v: String(m.colectores) },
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
                  <li key={i} className="flex gap-2">
                    <button
                      className="text-left hover:text-ember-700"
                      title="Usar como base para pedir una corrección"
                      onClick={() => setPedido((p) => (p ? `${p}\n` : "") + `${w} → `)}
                    >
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
          subtitle="Revisá y corregí lo que haga falta. Los materiales se calculan con los ambientes marcados para calefaccionar."
          action={
            <Button size="sm" variant="soft" icon={<Plus className="size-4" />} onClick={agregarAmbiente}>
              <span className="hidden sm:inline">Agregar</span>
            </Button>
          }
        />
        <div className="p-3 sm:p-4">
          {/* Escritorio */}
          <div className="scroll-x hidden md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-medium text-muted">
                  <th className="w-12 px-2 py-2">Calef.</th>
                  <th className="px-2 py-2">Ambiente</th>
                  <th className="w-36 px-2 py-2">Nivel</th>
                  <th className="w-28 px-2 py-2 text-right">m²</th>
                  <th className="w-28 px-2 py-2 text-right">Perímetro</th>
                  <th className="w-32 px-2 py-2">Piso</th>
                  <th className="w-20 px-2 py-2">Confianza</th>
                  <th className="w-10" />
                </tr>
              </thead>
              <tbody>
                {a.ambientes.map((x) => (
                  <tr key={x.id} className={cx("border-t border-line/70 align-middle", !x.calefaccionar && "opacity-55")}>
                    <td className="px-2 py-2">
                      <Toggle checked={x.calefaccionar} onChange={(v) => setAmb(x.id, { calefaccionar: v })} />
                    </td>
                    <td className="px-2 py-2">
                      <Input value={x.nombre} onChange={(e) => setAmb(x.id, { nombre: e.target.value })} className="h-9" placeholder="Nombre" />
                      {x.notas && <div className="mt-1 px-1 text-xs text-muted">{x.notas}</div>}
                    </td>
                    <td className="px-2 py-2">
                      <Input value={x.nivel} onChange={(e) => setAmb(x.id, { nivel: e.target.value })} className="h-9" />
                    </td>
                    <td className="px-2 py-2">
                      <NumberInput value={x.area} min={0} onChange={(n) => setAmb(x.id, { area: n, confianza: "alta" })} className="[&_input]:h-9" />
                    </td>
                    <td className="px-2 py-2">
                      <NumberInput value={x.perimetro} min={0} onChange={(n) => setAmb(x.id, { perimetro: n })} className="[&_input]:h-9" suffix="m" />
                    </td>
                    <td className="px-2 py-2">
                      <Input value={x.tipoPiso} onChange={(e) => setAmb(x.id, { tipoPiso: e.target.value })} className="h-9" placeholder="—" />
                    </td>
                    <td className="px-2 py-2">
                      <span title={CONF[x.confianza].tip}>
                        <Badge tone={CONF[x.confianza].tone}>{CONF[x.confianza].label}</Badge>
                      </span>
                    </td>
                    <td className="px-1 py-2">
                      <button
                        onClick={() => setA({ ambientes: a.ambientes.filter((y) => y.id !== x.id) })}
                        className="rounded-lg p-2 text-muted hover:bg-bad-soft hover:text-bad"
                        aria-label="Quitar"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {/* Móvil */}
          <div className="space-y-2.5 md:hidden">
            {a.ambientes.map((x) => (
              <div key={x.id} className={cx("rounded-2xl border border-line p-3.5 transition", !x.calefaccionar && "bg-sand/40 opacity-70")}>
                <div className="flex items-center gap-2">
                  <Input value={x.nombre} onChange={(e) => setAmb(x.id, { nombre: e.target.value })} className="h-10 flex-1 font-medium" placeholder="Nombre" />
                  <button
                    onClick={() => setA({ ambientes: a.ambientes.filter((y) => y.id !== x.id) })}
                    className="rounded-lg p-2 text-muted hover:text-bad"
                    aria-label="Quitar"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
                <div className="mt-2.5 grid grid-cols-2 gap-2">
                  <label className="text-xs text-muted">
                    m²
                    <NumberInput value={x.area} min={0} onChange={(n) => setAmb(x.id, { area: n, confianza: "alta" })} className="mt-1 [&_input]:h-10" />
                  </label>
                  <label className="text-xs text-muted">
                    Perímetro
                    <NumberInput value={x.perimetro} min={0} onChange={(n) => setAmb(x.id, { perimetro: n })} className="mt-1 [&_input]:h-10" suffix="m" />
                  </label>
                </div>
                <div className="mt-2.5 flex items-center justify-between">
                  <Toggle checked={x.calefaccionar} onChange={(v) => setAmb(x.id, { calefaccionar: v })} label="Calefaccionar" />
                  <div className="flex items-center gap-1.5 text-xs text-muted">
                    {x.nivel}
                    <Badge tone={CONF[x.confianza].tone}>{CONF[x.confianza].label}</Badge>
                  </div>
                </div>
                {x.notas && <p className="mt-2 text-xs text-muted">{x.notas}</p>}
              </div>
            ))}
          </div>
          {a.ambientes.length === 0 && (
            <div className="py-8 text-center">
              <p className="text-sm text-muted">No hay ambientes cargados.</p>
              <Button className="mt-3" size="sm" variant="soft" icon={<Plus className="size-4" />} onClick={agregarAmbiente}>
                Agregar ambiente
              </Button>
            </div>
          )}
        </div>
      </Card>

      {/* Elementos detectados */}
      <Card>
        <CardHeader
          icon={<Box className="size-[18px]" />}
          title="Elementos detectados"
          subtitle="Colectores, calderas, termostatos, tanques… Asocialos a un ítem del catálogo para sumarlos a la cotización."
          action={
            <Button
              size="sm"
              variant="soft"
              icon={<Plus className="size-4" />}
              onClick={() =>
                setA({ elementos: [...a.elementos, { id: uid(), tipo: "", descripcion: "", cantidad: 1, ubicacion: "", sku: "" }] })
              }
            >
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
                  <Input
                    value={e.descripcion || e.tipo}
                    onChange={(ev) => setEl(e.id, { descripcion: ev.target.value })}
                    className="h-10 flex-1"
                    placeholder="Descripción"
                  />
                  <button
                    onClick={() => setA({ elementos: a.elementos.filter((y) => y.id !== e.id) })}
                    className="rounded-lg p-2 text-muted hover:bg-bad-soft hover:text-bad sm:order-last"
                    aria-label="Quitar"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
                <div className="flex gap-2">
                  <NumberInput value={e.cantidad} min={0} onChange={(n) => setEl(e.id, { cantidad: n })} className="w-24 shrink-0 [&_input]:h-10" suffix="u" />
                  <Select value={e.sku} onChange={(ev) => setEl(e.id, { sku: ev.target.value })} className="h-10 min-w-0 flex-1 text-sm sm:w-64">
                    <option value="">No sumar a la cotización</option>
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
            Ej: “El quincho también va con losa”, “El living mide 32 m² según la planilla”, “Separá el baño en suite”.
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
