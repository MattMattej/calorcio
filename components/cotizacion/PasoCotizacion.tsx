"use client";

import { AlertTriangle, Calculator, HardHat, Package, Plus, Receipt, RotateCcw, Search, Sparkles, Trash2 } from "lucide-react";
import { Guia, GUIAS } from "@/components/Guia";
import { useEffect, useMemo, useState } from "react";
import { Badge, Button, Card, CardHeader, confirmar, Input, Modal, NumberInput, Select, Textarea, toast, Toggle } from "@/components/ui";
import {
  ambientesActivos,
  calcularDiseno,
  calcularTotales,
  firmaDiseno,
  generarMateriales,
  generarTrabajos,
  GRUPO_LABEL,
  GRUPOS,
  lineaTotal,
  precioEfectivo,
  precioTrabajo,
} from "@/lib/calc";
import { useStore } from "@/lib/store";
import type { CatalogItem, Cotizacion, LineaManoObra, LineaMaterial, Trabajo } from "@/lib/types";
import { cx, money, num, uid } from "@/lib/util";

export function PasoCotizacion({ c, update }: { c: Cotizacion; update: (p: Partial<Cotizacion>) => void }) {
  const { catalogo, reglas, parametros, ajustes, set } = useStore();
  const [agregar, setAgregar] = useState(false);
  const mon = ajustes.moneda;

  // La primera vez que se entra con un análisis, se generan los materiales.
  const firma = useMemo(() => firmaDiseno(calcularDiseno(c, parametros, catalogo)), [c, parametros, catalogo]);
  const generar = () => ({ materiales: generarMateriales(c, reglas, catalogo, parametros), firma, estado: "cotizada" as const });

  // La primera vez que se entra con un diseño, se generan los materiales.
  useEffect(() => {
    if (c.analisis && c.materiales.length === 0) update(generar());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const desactualizado = c.materiales.length > 0 && !!c.firma && c.firma !== firma;

  const t = useMemo(() => calcularTotales(c, ajustes.iva), [c, ajustes.iva]);

  // Precios de los trabajos: se recalculan solos cuando cambian materiales, mano de obra, diseño o margen.
  const trabajos = useMemo(() => generarTrabajos(c, reglas, catalogo, parametros, ajustes), [c, reglas, catalogo, parametros, ajustes]);
  useEffect(() => {
    if (c.materiales.length && JSON.stringify(trabajos) !== JSON.stringify(c.trabajos)) update({ trabajos });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trabajos]);
  const setTrabajo = (clave: string, patch: Partial<Trabajo>) =>
    update({ trabajos: trabajos.map((x) => (x.clave === clave ? { ...x, ...patch } : x)) });
  const opcionesTrabajo = trabajos.filter((x) => !x.clave.startsWith("manual-"));
  const m2 = ambientesActivos(c.analisis?.ambientes ?? []).reduce((s, a) => s + a.area, 0);

  const recalcular = () => {
    if (c.materiales.length && !confirmar("Se van a recalcular los materiales con las reglas actuales y se pierden los cambios hechos a mano en esta lista. ¿Seguir?")) return;
    update(generar());
    toast("Materiales recalculados");
  };

  const setMat = (id: string, patch: Partial<LineaMaterial>) =>
    update({ materiales: c.materiales.map((l) => (l.id === id ? { ...l, ...patch } : l)) });
  const setMo = (id: string, patch: Partial<LineaManoObra>) =>
    update({ manoObra: c.manoObra.map((l) => (l.id === id ? { ...l, ...patch } : l)) });

  const agregarItem = (it: CatalogItem | null) => {
    const l: LineaMaterial = it
      ? {
          id: uid(),
          itemId: it.id,
          grupo: it.grupo ?? "sistema",
          descripcion: it.nombre,
          unidad: it.unidadVenta,
          detalle: "Agregado a mano",
          cantidad: 1,
          precioUnitario: precioEfectivo(it),
          descuento: 0,
          origen: "manual",
        }
      : { id: uid(), itemId: null, grupo: "complementarios", descripcion: "", unidad: "u", detalle: "", cantidad: 1, precioUnitario: 0, descuento: 0, origen: "manual" };
    update({ materiales: [...c.materiales, l] });
    setAgregar(false);
  };

  const agregarMo = (s?: { descripcion: string; unidad: string; precioUnitario: number }) =>
    update({
      manoObra: [
        ...c.manoObra,
        {
          id: uid(),
          descripcion: s?.descripcion ?? "",
          unidad: s?.unidad ?? "gl",
          cantidad: s?.unidad === "m²" ? Math.round(m2 * 10) / 10 || 1 : 1,
          precioUnitario: s?.precioUnitario ?? 0,
          trabajo: /agua caliente/i.test(s?.descripcion ?? "") ? (trabajos.find((x) => x.clave.startsWith("acs"))?.clave ?? "calefaccion") : /espuma/i.test(s?.descripcion ?? "") ? "espuma" : "calefaccion",
        },
      ],
    });

  const sugeridasLibres = ajustes.manoObraSugerida.filter((s) => !c.manoObra.some((l) => l.descripcion === s.descripcion));

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_340px] lg:items-start">
      <div className="lg:col-span-2">
        <Guia g={GUIAS.presupuesto} />
      </div>
      <div className="min-w-0 space-y-5">
        {/* Materiales */}
        <Card>
          <CardHeader
            icon={<Package className="size-[18px]" />}
            title="Materiales y equipos (costo)"
            subtitle="Lo que cuesta la obra a precio de proveedor. Sale del diseño, las reglas y el catálogo. Podés tocar cantidades y precios solo para esta obra."
          />
          {desactualizado && (
            <div className="mx-5 mt-4 flex flex-col gap-2 rounded-2xl bg-warn-soft p-3.5 text-sm sm:mx-6 sm:flex-row sm:items-center">
              <AlertTriangle className="size-4 shrink-0 text-warn" />
              <span className="flex-1 text-ink-soft">El diseño cambió desde que se generaron estos materiales.</span>
              <Button size="sm" variant="secondary" icon={<Calculator className="size-4" />} onClick={() => update(generar())}>
                Recalcular
              </Button>
            </div>
          )}
          <div className="flex flex-wrap gap-2 px-5 pt-4 sm:px-6">
            <Button size="sm" variant="secondary" icon={<Calculator className="size-4" />} onClick={recalcular} disabled={!c.analisis}>
              Recalcular
            </Button>
            <Button size="sm" variant="soft" icon={<Plus className="size-4" />} onClick={() => setAgregar(true)}>
              Agregar ítem
            </Button>
          </div>
          <div className="p-3 sm:p-4">
            {c.materiales.length === 0 ? (
              <p className="py-10 text-center text-sm text-muted">
                {c.analisis ? "No hay materiales. Tocá “Recalcular” o agregá ítems." : "Analizá el plano primero, o agregá ítems a mano."}
              </p>
            ) : (
              <div className="space-y-5">
                {GRUPOS.filter((g) => c.materiales.some((l) => l.grupo === g)).map((g) => (
                  <section key={g}>
                    <div className="flex items-center justify-between rounded-xl bg-cream px-3 py-2">
                      <h4 className="text-[13px] font-semibold text-ink">{GRUPO_LABEL[g]}</h4>
                      <span className="num text-[13px] font-semibold text-ink-soft">{money(t.porGrupo[g], mon)}</span>
                    </div>
                    <div className="divide-y divide-line/70">
                      {c.materiales.filter((l) => l.grupo === g).map((l) => (
                        <LineaMat key={l.id} l={l} mon={mon} catalogo={catalogo} onChange={(p) => setMat(l.id, p)} onDelete={() => update({ materiales: c.materiales.filter((x) => x.id !== l.id) })} />
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            )}
          </div>
          <div className="flex justify-between border-t border-line px-5 py-3 text-sm sm:px-6">
            <span className="text-muted">Subtotal materiales</span>
            <span className="num font-semibold">{money(t.materiales, mon)}</span>
          </div>
        </Card>

        {/* Mano de obra */}
        <Card>
          <CardHeader
            icon={<HardHat className="size-[18px]" />}
            title="Mano de obra y servicios (§8.5)"
            subtitle="Cargá los valores a mano y elegí a qué trabajo del presupuesto se suma cada uno. Los ítems sugeridos se configuran en Ajustes."
            action={
              <Button size="sm" variant="soft" icon={<Plus className="size-4" />} onClick={() => agregarMo()}>
                <span className="hidden sm:inline">Agregar</span>
              </Button>
            }
          />
          {sugeridasLibres.length > 0 && (
            <div className="flex flex-wrap gap-1.5 px-5 pt-4 sm:px-6">
              {sugeridasLibres.map((s) => (
                <button
                  key={s.descripcion}
                  onClick={() => agregarMo(s)}
                  className="rounded-full border border-dashed border-ember-200 bg-ember-50/50 px-3 py-1 text-xs text-ember-700 transition hover:bg-ember-50"
                >
                  + {s.descripcion}
                </button>
              ))}
            </div>
          )}
          <div className="space-y-2 p-3 sm:p-4">
            {c.manoObra.length === 0 && <p className="py-6 text-center text-sm text-muted">Sin ítems de mano de obra todavía.</p>}
            {c.manoObra.map((l) => (
              <div key={l.id} className="grid grid-cols-2 gap-2 rounded-2xl border border-line p-3 sm:grid-cols-[1fr_150px_80px_60px_120px_100px_auto] sm:items-center sm:border-0 sm:p-1">
                <Input value={l.descripcion} onChange={(e) => setMo(l.id, { descripcion: e.target.value })} className="col-span-2 h-10 sm:col-span-1" placeholder="Descripción" />
                <Select value={l.trabajo || "calefaccion"} onChange={(e) => setMo(l.id, { trabajo: e.target.value })} className="col-span-2 h-10 text-[13px] sm:col-span-1" aria-label="Trabajo">
                  {(opcionesTrabajo.length ? opcionesTrabajo : [{ clave: "calefaccion", titulo: "Sistema de calefacción" }]).map((x) => (
                    <option key={x.clave} value={x.clave}>
                      {x.titulo}
                    </option>
                  ))}
                </Select>
                <NumberInput value={l.cantidad} min={0} onChange={(n) => setMo(l.id, { cantidad: n })} className="[&_input]:h-10" />
                <Input value={l.unidad} onChange={(e) => setMo(l.id, { unidad: e.target.value })} className="h-10 text-center" placeholder="u" />
                <NumberInput value={l.precioUnitario} min={0} prefix="$" onChange={(n) => setMo(l.id, { precioUnitario: n })} className="[&_input]:h-10" />
                <div className="num flex items-center justify-end text-sm font-semibold sm:pr-1">{money(lineaTotal(l), mon)}</div>
                <button onClick={() => update({ manoObra: c.manoObra.filter((x) => x.id !== l.id) })} className="justify-self-end rounded-lg p-2 text-muted hover:bg-bad-soft hover:text-bad" aria-label="Quitar">
                  <Trash2 className="size-4" />
                </button>
              </div>
            ))}
          </div>
          <div className="flex justify-between border-t border-line px-5 py-3 text-sm sm:px-6">
            <span className="text-muted">Subtotal mano de obra</span>
            <span className="num font-semibold">{money(t.manoObra, mon)}</span>
          </div>
        </Card>

        <Card className="p-5 sm:p-6">
          <div className="mb-2 text-[13px] font-medium text-ink-soft">Notas para el cliente (salen en el reporte)</div>
          <Textarea value={c.notas} onChange={(e) => update({ notas: e.target.value })} placeholder="Ej: Plazo estimado de obra 10 días hábiles. Incluye prueba hidráulica." rows={3} />
        </Card>
      </div>

      {/* Precios de los trabajos */}
      <div className="space-y-5 lg:sticky lg:top-8">
        <Card className="overflow-hidden">
          <div className="ember-gradient px-5 py-5 text-white sm:px-6">
            <div className="flex items-center gap-2 text-[13px] font-medium text-white/80">
              <Receipt className="size-4" /> Precios de los trabajos
            </div>
            <div className="num mt-1 font-display text-[34px] leading-none font-bold tracking-tight">{money(totalBase(trabajos), mon)}</div>
            <div className="mt-2 text-xs text-white/80">
              {c.aplicarIva ? `IVA ${ajustes.iva}% incluido` : "+ IVA"} · trabajos incluidos{m2 > 0 && ` · ${money(totalBase(trabajos) / m2, mon)}/m²`}
            </div>
          </div>
          <div className="divide-y divide-line/70">
            {trabajos.length === 0 && <p className="px-5 py-6 text-center text-sm text-muted">Se arman cuando hay materiales.</p>}
            {trabajos.map((x) => (
              <div key={x.clave} className={cx("space-y-2 px-5 py-4 sm:px-6", !x.incluir && "opacity-50")}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[14px] leading-snug font-semibold">{x.titulo}</div>
                    <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                      {x.tipo !== "incluido" && <Badge tone={x.tipo === "opcional" ? "neutral" : "ember"}>{x.tipo === "opcional" ? "Opcional" : "Alternativa"}</Badge>}
                    </div>
                  </div>
                  <Toggle checked={x.incluir} onChange={(v) => setTrabajo(x.clave, { incluir: v })} />
                </div>
                <div className="text-xs leading-snug text-muted">
                  Costo {money(x.costo, mon)}
                  {x.manoObra > 0 && ` + mano de obra ${money(x.manoObra, mon)}`} → sugerido <b className="text-ink-soft">{money(x.sugerido, mon)}</b>
                  {x.detalle && <span className="block">{x.detalle}</span>}
                </div>
                <div className="flex items-center gap-2">
                  <NumberInput
                    value={precioTrabajo(x)}
                    min={0}
                    prefix={mon === "USD" ? "US$" : "$"}
                    onChange={(n) => setTrabajo(x.clave, { precio: n === x.sugerido ? null : n })}
                    className="flex-1 [&_input]:h-10 [&_input]:font-semibold"
                  />
                  {x.precio != null && (
                    <button
                      onClick={() => setTrabajo(x.clave, { precio: null })}
                      title={`Volver al sugerido (${money(x.sugerido, mon)})`}
                      className="rounded-lg p-2 text-muted hover:bg-sand hover:text-ink"
                    >
                      <RotateCcw className="size-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="space-y-2.5 border-t border-line bg-cream/50 px-5 py-4 text-sm sm:px-6">
            <div className="flex items-center justify-between gap-3">
              <span className="text-ink-soft">Margen sobre materiales</span>
              <NumberInput value={ajustes.margen} min={0} onChange={(n) => set({ ajustes: { ...ajustes, margen: n } })} suffix="%" className="w-24 [&_input]:h-9" />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-ink-soft">Redondear a</span>
              <NumberInput value={ajustes.redondeo} min={1} onChange={(n) => set({ ajustes: { ...ajustes, redondeo: n } })} prefix="$" className="w-24 [&_input]:h-9" />
            </div>
            <div className="flex items-center justify-between">
              <Toggle checked={c.aplicarIva} onChange={(v) => update({ aplicarIva: v })} label={`Precios con IVA ${ajustes.iva}% incluido`} />
            </div>
            <p className="text-xs text-muted">El margen y el redondeo valen para todas las obras (también se cambian en Ajustes).</p>
          </div>
        </Card>

        <Card className="p-5 text-sm sm:p-6">
          <div className="mb-2 text-[13px] font-semibold text-ink">Costo interno</div>
          <div className="space-y-1.5">
            {GRUPOS.filter((g) => t.porGrupo[g] > 0).map((g) => (
              <Row key={g} k={GRUPO_LABEL[g]} v={money(t.porGrupo[g], mon)} />
            ))}
            <Row k="Mano de obra y servicios" v={money(t.manoObra, mon)} />
            <div className="border-t border-line pt-1.5">
              <Row k="Costo total" v={money(t.subtotal, mon)} bold />
            </div>
            {totalBase(trabajos) > 0 && (
              <Row k="Diferencia con los trabajos incluidos" v={money(totalBase(trabajos) - costoIncluidos(trabajos), mon)} tone="ok" />
            )}
          </div>
        </Card>
      </div>

      <ModalAgregar open={agregar} onClose={() => setAgregar(false)} catalogo={catalogo} mon={mon} onElegir={agregarItem} />
    </div>
  );
}

const totalBase = (ts: Trabajo[]) => ts.filter((x) => x.incluir && x.tipo === "incluido").reduce((s, x) => s + precioTrabajo(x), 0);
const costoIncluidos = (ts: Trabajo[]) => ts.filter((x) => x.incluir && x.tipo === "incluido").reduce((s, x) => s + x.costo + x.manoObra, 0);

function Row({ k, v, bold, tone }: { k: string; v: string; bold?: boolean; tone?: "ok" }) {
  return (
    <div className="flex items-center justify-between">
      <span className={cx(bold ? "font-semibold text-ink" : "text-ink-soft")}>{k}</span>
      <span className={cx("num", bold && "font-semibold", tone === "ok" && "text-ok")}>{v}</span>
    </div>
  );
}

function LineaMat({
  l,
  mon,
  catalogo,
  onChange,
  onDelete,
}: {
  l: LineaMaterial;
  mon: string;
  catalogo: CatalogItem[];
  onChange: (p: Partial<LineaMaterial>) => void;
  onDelete: () => void;
}) {
  const item = l.itemId ? catalogo.find((x) => x.id === l.itemId) : null;
  const precioCat = item ? precioEfectivo(item) : null;
  const distinto = precioCat != null && Math.abs(precioCat - l.precioUnitario) > 0.5;

  return (
    <div className="grid grid-cols-2 gap-x-2 gap-y-2 px-1 py-3 sm:grid-cols-[minmax(0,1fr)_72px_124px_68px_108px_auto] sm:items-center">
      <div className="col-span-2 min-w-0 sm:col-span-1">
        {l.itemId ? (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[14px] font-medium text-ink">{l.descripcion}</span>
            {l.origen === "equipo" && <Badge tone="ok">Elegido por cálculo</Badge>}
            {l.origen === "ia" && (
              <Badge tone="ember">
                <Sparkles className="size-3" /> IA
              </Badge>
            )}
          </div>
        ) : (
          <Input value={l.descripcion} onChange={(e) => onChange({ descripcion: e.target.value })} className="h-9" placeholder="Descripción del ítem" />
        )}
        <div className="mt-0.5 text-xs leading-snug text-muted">
          {l.detalle && <span>{l.detalle} · </span>}
          <span>por {l.unidad}</span>
        </div>
      </div>
      <label className="text-xs text-muted sm:text-[0px]">
        <span className="sm:hidden">Cantidad</span>
        <NumberInput value={l.cantidad} min={0} onChange={(n) => onChange({ cantidad: n })} className="mt-1 [&_input]:h-9 sm:mt-0" />
      </label>
      <label className="text-xs text-muted sm:text-[0px]">
        <span className="flex items-center justify-between sm:hidden">Precio unit.</span>
        <div className="relative mt-1 sm:mt-0">
          <NumberInput value={l.precioUnitario} min={0} prefix="$" onChange={(n) => onChange({ precioUnitario: n })} className="[&_input]:h-9" />
          {distinto && (
            <button
              onClick={() => onChange({ precioUnitario: precioCat! })}
              title={`Volver al precio de catálogo (${money(precioCat!, mon)})`}
              className="absolute -top-2 -right-1.5 flex size-5 items-center justify-center rounded-full bg-amber-glow text-white shadow"
            >
              <RotateCcw className="size-3" />
            </button>
          )}
        </div>
      </label>
      <label className="text-xs text-muted sm:text-[0px]">
        <span className="sm:hidden">Desc.</span>
        <NumberInput value={l.descuento} min={0} suffix="%" onChange={(n) => onChange({ descuento: Math.min(100, n) })} className="mt-1 [&_input]:h-9 sm:mt-0" />
      </label>
      <div className="num flex items-end justify-end text-[15px] font-semibold sm:items-center">{money(lineaTotal(l), mon)}</div>
      <button onClick={onDelete} className="absolute right-0 hidden rounded-lg p-2 text-muted hover:bg-bad-soft hover:text-bad sm:static sm:block" aria-label="Quitar">
        <Trash2 className="size-4" />
      </button>
      <button onClick={onDelete} className="col-span-2 -mt-1 text-left text-xs text-muted hover:text-bad sm:hidden">
        Quitar
      </button>
    </div>
  );
}

function ModalAgregar({
  open,
  onClose,
  catalogo,
  mon,
  onElegir,
}: {
  open: boolean;
  onClose: () => void;
  catalogo: CatalogItem[];
  mon: string;
  onElegir: (it: CatalogItem | null) => void;
}) {
  const [q, setQ] = useState("");
  const lista = catalogo.filter((c) => `${c.nombre} ${c.sku} ${c.categoria}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <Modal open={open} onClose={onClose} title="Agregar ítem">
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
        <Input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar en el catálogo" className="pl-10" />
      </div>
      <div className="mt-3 max-h-[50dvh] space-y-1 overflow-y-auto">
        {lista.map((it) => (
          <button key={it.id} onClick={() => onElegir(it)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-sand">
            <div className="min-w-0 flex-1">
              <div className="truncate text-sm font-medium">{it.nombre}</div>
              <div className="text-xs text-muted">
                {it.categoria} · {it.unidadVenta}
              </div>
            </div>
            <span className="num text-sm text-ink-soft">{money(precioEfectivo(it), mon)}</span>
          </button>
        ))}
      </div>
      <button onClick={() => onElegir(null)} className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line py-3 text-sm text-ink-soft hover:border-ember-300 hover:text-ember-700">
        <Plus className="size-4" /> Ítem libre (fuera del catálogo)
      </button>
      <p className="mt-2 text-center text-xs text-muted">{num(lista.length, 0)} ítems</p>
    </Modal>
  );
}
