"use client";

import { Bot, Calculator, FlaskConical, Plus, Ruler, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import {
  Button,
  Card,
  CardHeader,
  confirmar,
  Field,
  Input,
  NumberInput,
  PageHeader,
  Select,
  Textarea,
  Toggle,
} from "@/components/ui";
import { BASE_LABEL, calcularMetricas, generarMateriales, lineaTotal } from "@/lib/calc";
import { useHydrated, useStore } from "@/lib/store";
import type { Ambiente, BaseRegla, Regla } from "@/lib/types";
import { cx, money, num, uid } from "@/lib/util";

export default function Directrices() {
  const hidratado = useHydrated();
  const { reglas, parametros, ajustes, catalogo, set, restaurarEjemplos } = useStore();

  const setRegla = (id: string, p: Partial<Regla>) => set({ reglas: reglas.map((r) => (r.id === id ? { ...r, ...p } : r)) });

  if (!hidratado) return <div className="skeleton h-96 rounded-3xl" />;

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Directrices"
        title="Cómo se calcula"
        subtitle="Acá vive el conocimiento del oficio: qué le pedimos a la IA que mire del plano, y las reglas que convierten m² en materiales."
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="min-w-0 space-y-5">
          {/* Reglas */}
          <Card>
            <CardHeader
              icon={<Calculator className="size-[18px]" />}
              title="Reglas de materiales"
              subtitle="Cada regla dice cuánto de un material se necesita por cada m², metro de perímetro, ambiente, circuito, colector o por obra."
              action={
                <Button
                  size="sm"
                  variant="soft"
                  icon={<Plus className="size-4" />}
                  onClick={() =>
                    set({
                      reglas: [
                        ...reglas,
                        { id: uid(), nombre: "Nueva regla", itemId: catalogo[0]?.id ?? "", base: "m2", factor: 1, desperdicio: 0, activa: true },
                      ],
                    })
                  }
                >
                  <span className="hidden sm:inline">Nueva regla</span>
                </Button>
              }
            />
            <div className="space-y-2.5 p-4 sm:p-5">
              {reglas.map((r) => {
                const item = catalogo.find((c) => c.id === r.itemId);
                return (
                  <div key={r.id} className={cx("rounded-2xl border border-line p-3.5 transition sm:p-4", !r.activa && "bg-sand/40 opacity-60")}>
                    <div className="flex items-center gap-2">
                      <Toggle checked={r.activa} onChange={(v) => setRegla(r.id, { activa: v })} />
                      <Input value={r.nombre} onChange={(e) => setRegla(r.id, { nombre: e.target.value })} className="h-9 flex-1 border-transparent px-2 font-medium hover:border-line" />
                      <button
                        onClick={() => confirmar(`¿Borrar la regla “${r.nombre}”?`) && set({ reglas: reglas.filter((x) => x.id !== r.id) })}
                        className="rounded-lg p-2 text-muted hover:bg-bad-soft hover:text-bad"
                        aria-label="Borrar"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[1.4fr_1.2fr_100px_100px]">
                      <label className="col-span-2 text-xs text-muted sm:col-span-1">
                        Material
                        <Select value={r.itemId} onChange={(e) => setRegla(r.id, { itemId: e.target.value })} className="mt-1 h-9 text-sm">
                          {catalogo.map((c) => (
                            <option key={c.id} value={c.id}>
                              {c.nombre}
                            </option>
                          ))}
                        </Select>
                      </label>
                      <label className="col-span-2 text-xs text-muted sm:col-span-1">
                        Se calcula
                        <Select value={r.base} onChange={(e) => setRegla(r.id, { base: e.target.value as BaseRegla })} className="mt-1 h-9 text-sm">
                          {Object.entries(BASE_LABEL).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v.label}
                            </option>
                          ))}
                        </Select>
                      </label>
                      <label className="text-xs text-muted">
                        Cantidad
                        <NumberInput value={r.factor} min={0} onChange={(n) => setRegla(r.id, { factor: n })} suffix={item?.unidadBase} className="mt-1 [&_input]:h-9" />
                      </label>
                      <label className="text-xs text-muted">
                        Desperdicio
                        <NumberInput value={r.desperdicio} min={0} onChange={(n) => setRegla(r.id, { desperdicio: n })} suffix="%" className="mt-1 [&_input]:h-9" />
                      </label>
                    </div>
                    <p className="mt-2.5 text-[12.5px] leading-snug text-ink-soft">
                      <span className="font-medium text-ember-700">
                        {num(r.factor, 2)} {item?.unidadBase} {BASE_LABEL[r.base].label}
                      </span>
                      {r.desperdicio > 0 && ` + ${r.desperdicio}% de desperdicio`}
                      {item && item.contenido !== 1 && ` · se compra por ${item.unidadVenta}`}
                      {r.nota && <span className="block text-muted">{r.nota}</span>}
                    </p>
                  </div>
                );
              })}
            </div>
          </Card>

          {/* IA */}
          <Card>
            <CardHeader
              icon={<Bot className="size-[18px]" />}
              title="Instrucciones para la IA"
              subtitle="Se le pasan a la IA en cada análisis. Escribilo como se lo explicarías a alguien nuevo en el equipo: qué se calefacciona, qué no, cómo vienen marcados los planos."
            />
            <div className="p-5 sm:p-6">
              <Textarea
                value={ajustes.directricesIA}
                onChange={(e) => set({ ajustes: { ...ajustes, directricesIA: e.target.value } })}
                rows={12}
                className="text-[14px]"
              />
            </div>
          </Card>
        </div>

        <div className="space-y-5 lg:sticky lg:top-8">
          <Card>
            <CardHeader icon={<Ruler className="size-[18px]" />} title="Parámetros" subtitle="Definen circuitos y colectores." />
            <div className="grid gap-3.5 p-5 sm:p-6">
              <Field label="m² máximos por circuito" hint="Cada ambiente se divide en circuitos de este tamaño como máximo.">
                <NumberInput value={parametros.m2PorCircuito} min={1} onChange={(n) => set({ parametros: { ...parametros, m2PorCircuito: n } })} suffix="m²" />
              </Field>
              <Field label="Salidas máximas por colector">
                <NumberInput value={parametros.salidasPorColector} min={1} onChange={(n) => set({ parametros: { ...parametros, salidasPorColector: n } })} />
              </Field>
              <Field label="Paso del caño" hint="Informativo para la IA. La cantidad de caño por m² se define en su regla.">
                <NumberInput value={parametros.pasoCm} min={1} onChange={(n) => set({ parametros: { ...parametros, pasoCm: n } })} suffix="cm" />
              </Field>
            </div>
          </Card>
          <Simulador />
          <div className="text-center">
            <Button
              size="sm"
              variant="ghost"
              onClick={() => confirmar("¿Volver a las reglas y parámetros de ejemplo?") && restaurarEjemplos("reglas")}
            >
              Restaurar reglas de ejemplo
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Simulador() {
  const { reglas, parametros, catalogo, ajustes } = useStore();
  const [m2, setM2] = useState(120);
  const [amb, setAmb] = useState(6);

  const res = useMemo(() => {
    const n = Math.max(1, Math.round(amb));
    const area = m2 / n;
    const lado = Math.sqrt(area);
    const ambientes: Ambiente[] = Array.from({ length: n }, (_, i) => ({
      id: String(i),
      nombre: `Ambiente ${i + 1}`,
      nivel: "",
      area,
      perimetro: lado * 4,
      calefaccionar: true,
      tipoPiso: "",
      notas: "",
      confianza: "alta",
    }));
    const analisis = { resumen: "", escala: "", ambientes, elementos: [], advertencias: [], preguntas: [] };
    const lineas = generarMateriales(analisis, reglas, catalogo, parametros);
    return { lineas, m: calcularMetricas(ambientes, parametros), total: lineas.reduce((s, l) => s + lineaTotal(l), 0) };
  }, [m2, amb, reglas, parametros, catalogo]);

  return (
    <Card>
      <CardHeader icon={<FlaskConical className="size-[18px]" />} title="Probar las reglas" subtitle="Una obra ficticia para ver si los números cierran." />
      <div className="p-5 sm:p-6">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Superficie">
            <NumberInput value={m2} min={1} onChange={setM2} suffix="m²" />
          </Field>
          <Field label="Ambientes">
            <NumberInput value={amb} min={1} onChange={setAmb} />
          </Field>
        </div>
        <div className="mt-3 text-xs text-muted">
          {res.m.circuitos} circuitos · {res.m.colectores} colector{res.m.colectores !== 1 ? "es" : ""} · {num(res.m.perimetro)} m de perímetro
        </div>
        <div className="mt-3 divide-y divide-line/70 text-[13px]">
          {res.lineas.map((l) => (
            <div key={l.id} className="flex justify-between gap-3 py-2">
              <span className="min-w-0 text-ink-soft">
                <span className="num font-semibold text-ink">{num(l.cantidad, 2)}</span> {l.unidad} · {l.descripcion}
              </span>
            </div>
          ))}
        </div>
        <div className="mt-2 flex justify-between border-t border-line pt-3 text-sm">
          <span className="text-muted">Materiales</span>
          <span className="num font-semibold">{money(res.total, ajustes.moneda)}</span>
        </div>
      </div>
    </Card>
  );
}
