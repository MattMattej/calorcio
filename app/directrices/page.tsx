"use client";

import Link from "next/link";
import { BookOpen, Bot, Calculator, FlaskConical, Plus, Ruler, Trash2 } from "lucide-react";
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
  Segmented,
  Select,
  Textarea,
  Toggle,
} from "@/components/ui";
import { CONFIG_DEFAULT } from "@/lib/defaults";
import {
  BASE_LABEL,
  calcularDiseno,
  CONDICION_LABEL,
  generarMateriales,
  GRUPO_LABEL,
  GRUPOS,
  lineaTotal,
  normalizarAmbiente,
} from "@/lib/calc";
import { useHydrated, useStore } from "@/lib/store";
import type { BaseRegla, Condicion, Cotizacion, Generador, ParametrosCalculo, Regla, Sistema } from "@/lib/types";
import { cx, money, num, uid } from "@/lib/util";

type Filtro = "todas" | "losa" | "radiadores" | "equipos";
const FILTRO_COND: Record<Filtro, Condicion[] | null> = {
  todas: null,
  losa: ["losa", "espuma"],
  radiadores: ["radiadores", "colector-radiadores"],
  equipos: ["siempre", "bomba", "caldera", "acs", "acs-bomba", "acs-split", "acs-anillo", "sectorizado", "sectorizado-bomba"],
};

const PARAMS: { k: keyof ParametrosCalculo; label: string; hint: string; suffix?: string; ref: string }[] = [
  { k: "largoObjetivo", label: "Largo buscado por circuito", hint: "Se apunta a circuitos de este largo (80–90 m).", suffix: "m", ref: "§3.3" },
  { k: "largoMaximo", label: "Largo máximo por circuito", hint: "Si un circuito pasa este largo, el ambiente se divide en más circuitos.", suffix: "m", ref: "§3.3" },
  { k: "distanciaColectorDefault", label: "Distancia al colector por defecto", hint: "Se usa cuando el ambiente no tiene la distancia cargada.", suffix: "m", ref: "§3.2" },
  { k: "salidasPorColector", label: "Salidas máximas por colector", hint: "Si un colector necesita más, avisa para dividirlo.", ref: "§3.5" },
  { k: "maxSecciones", label: "Secciones máximas por radiador", hint: "Por encima de esto, el radiador se divide en dos o más.", ref: "§4.4" },
  { k: "factorRamificado", label: "Cañería ramificada vs. colector", hint: "Proporción de multicapa de una red ramificada respecto de la punto a punto (0,6 = 60%).", ref: "§4.6" },
  { k: "litrosPorPersona", label: "Litros de ACS por persona", hint: "Para elegir el acumulador.", suffix: "L", ref: "§6" },
  { k: "margenGenerador", label: "Margen sobre la potencia", hint: "Se suma a la potencia calculada al elegir el equipo.", suffix: "%", ref: "§5" },
];

export default function Directrices() {
  const hidratado = useHydrated();
  const { reglas, parametros, ajustes, catalogo, set, restaurarEjemplos } = useStore();
  const [filtro, setFiltro] = useState<Filtro>("todas");

  const setRegla = (id: string, p: Partial<Regla>) => set({ reglas: reglas.map((r) => (r.id === id ? { ...r, ...p } : r)) });
  const setParam = (k: keyof ParametrosCalculo, n: number) => set({ parametros: { ...parametros, [k]: n } });

  if (!hidratado) return <div className="skeleton h-96 rounded-3xl" />;

  const conds = FILTRO_COND[filtro];
  const visibles = conds ? reglas.filter((r) => conds.includes(r.cuando ?? "siempre")) : reglas;

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Directrices"
        title="Cómo se calcula"
        subtitle="Los números del procedimiento que usa el sistema y las reglas que convierten el diseño en materiales. Si algo cambia en la forma de trabajar, se cambia acá."
        action={
          <Link href="/procedimiento">
            <Button variant="soft" size="sm" icon={<BookOpen className="size-4" />}>
              Ver el procedimiento
            </Button>
          </Link>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_360px] lg:items-start">
        <div className="min-w-0 space-y-5">
          <Card>
            <CardHeader
              icon={<Calculator className="size-[18px]" />}
              title="Reglas de materiales"
              subtitle="Cada regla dice cuánto de un material va por cada m², metro de caño, circuito, colector, radiador, etc., y cuándo aplica. Los equipos (radiadores, bomba, caldera, acumulador) no van acá: los elige el cálculo."
              action={
                <Button
                  size="sm"
                  variant="soft"
                  icon={<Plus className="size-4" />}
                  onClick={() =>
                    set({
                      reglas: [
                        ...reglas,
                        { id: uid(), nombre: "Nueva regla", itemId: catalogo[0]?.id ?? "", base: "m2", factor: 1, desperdicio: 0, activa: true, cuando: "siempre" },
                      ],
                    })
                  }
                >
                  <span className="hidden sm:inline">Nueva regla</span>
                </Button>
              }
            />
            <div className="px-4 pt-4 sm:px-5">
              <Segmented
                value={filtro}
                onChange={setFiltro}
                opciones={[
                  { value: "todas", label: "Todas" },
                  { value: "losa", label: "Losa" },
                  { value: "radiadores", label: "Radiadores" },
                  { value: "equipos", label: "Generales" },
                ]}
              />
            </div>
            <div className="space-y-2.5 p-4 sm:p-5">
              {visibles.map((r) => {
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
                    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[1.4fr_1.2fr_1fr_90px_90px]">
                      <label className="col-span-2 text-xs text-muted sm:col-span-1">
                        Material
                        <Select value={r.itemId} onChange={(e) => setRegla(r.id, { itemId: e.target.value })} className="mt-1 h-9 text-sm">
                          {GRUPOS.map((g) => (
                            <optgroup key={g} label={GRUPO_LABEL[g]}>
                              {catalogo
                                .filter((c) => c.grupo === g)
                                .map((c) => (
                                  <option key={c.id} value={c.id}>
                                    {c.nombre}
                                  </option>
                                ))}
                            </optgroup>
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
                      <label className="col-span-2 text-xs text-muted sm:col-span-1">
                        Cuándo
                        <Select value={r.cuando ?? "siempre"} onChange={(e) => setRegla(r.id, { cuando: e.target.value as Condicion })} className="mt-1 h-9 text-sm">
                          {Object.entries(CONDICION_LABEL).map(([k, v]) => (
                            <option key={k} value={k}>
                              {v}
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
                      {(r.cuando ?? "siempre") !== "siempre" && ` · ${CONDICION_LABEL[r.cuando].toLowerCase()}`}
                      {item && item.contenido !== 1 && ` · se compra por ${item.unidadVenta}`}
                      <span className="block text-muted">{r.nota || BASE_LABEL[r.base].ayuda}</span>
                    </p>
                  </div>
                );
              })}
              {!visibles.length && <p className="py-6 text-center text-sm text-muted">No hay reglas en este grupo.</p>}
            </div>
          </Card>

          <Card>
            <CardHeader
              icon={<Bot className="size-[18px]" />}
              title="Criterios propios para la IA"
              subtitle="La IA ya sigue el procedimiento (ambientes, sectores, ubicación del colector). Acá van las costumbres de la casa que se suman: qué no se calefacciona nunca, cómo vienen los planos de tal estudio, etc."
            />
            <div className="p-5 sm:p-6">
              <Textarea
                value={ajustes.directricesIA}
                onChange={(e) => set({ ajustes: { ...ajustes, directricesIA: e.target.value } })}
                rows={10}
                className="text-[14px]"
              />
            </div>
          </Card>
        </div>

        <div className="space-y-5 lg:sticky lg:top-8">
          <Card>
            <CardHeader icon={<Ruler className="size-[18px]" />} title="Parámetros" subtitle="Los números del procedimiento." />
            <div className="grid gap-3.5 p-5 sm:p-6">
              {PARAMS.map((x) => (
                <Field
                  key={x.k}
                  label={
                    <>
                      {x.label} <span className="font-normal text-muted">{x.ref}</span>
                    </>
                  }
                  hint={x.hint}
                >
                  <NumberInput value={parametros[x.k]} min={0} onChange={(n) => setParam(x.k, n)} suffix={x.suffix} />
                </Field>
              ))}
            </div>
          </Card>
          <Simulador />
          <div className="text-center">
            <Button size="sm" variant="ghost" onClick={() => confirmar("¿Volver a las reglas y parámetros de ejemplo?") && restaurarEjemplos("reglas")}>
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
  const [sistema, setSistema] = useState<Sistema>("losa");
  const [generador, setGenerador] = useState<Generador>("bomba");
  const [acs, setAcs] = useState(false);

  const res = useMemo(() => {
    const n = Math.max(1, Math.round(amb));
    const area = m2 / n;
    const lado = Math.sqrt(area);
    const ambientes = Array.from({ length: n }, (_, i) =>
      normalizarAmbiente({ id: String(i), nombre: `Ambiente ${i + 1}`, nivel: "Planta baja", area, perimetro: lado * 4 }),
    );
    const c: Cotizacion = {
      id: "sim",
      numero: "",
      creada: "",
      actualizada: "",
      estado: "analizada",
      cliente: "",
      email: "",
      telefono: "",
      obra: "",
      direccion: "",
      archivo: null,
      instrucciones: "",
      config: { ...CONFIG_DEFAULT, sistema, generador, acs },
      analisis: { resumen: "", escala: "", ambientes, colectores: [], elementos: [], advertencias: [], preguntas: [] },
      ubicaciones: {},
      materiales: [],
      manoObra: [],
      descuentoGlobal: 0,
      aplicarIva: false,
      notas: "",
      revision: {},
      trabajos: [],
      textos: [],
    };
    const d = calcularDiseno(c, parametros, catalogo);
    const lineas = generarMateriales(c, reglas, catalogo, parametros);
    return { d, lineas, total: lineas.reduce((s, l) => s + lineaTotal(l), 0) };
  }, [m2, amb, sistema, generador, acs, reglas, parametros, catalogo]);

  const { d } = res;
  return (
    <Card>
      <CardHeader icon={<FlaskConical className="size-[18px]" />} title="Probar las reglas" subtitle="Una obra ficticia para ver si los números cierran." />
      <div className="space-y-3 p-5 sm:p-6">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Superficie">
            <NumberInput value={m2} min={1} onChange={setM2} suffix="m²" />
          </Field>
          <Field label="Ambientes">
            <NumberInput value={amb} min={1} onChange={setAmb} />
          </Field>
        </div>
        <Segmented
          value={sistema}
          onChange={setSistema}
          opciones={[
            { value: "losa", label: "Losa" },
            { value: "radiadores", label: "Radiadores" },
          ]}
        />
        <Segmented
          value={generador}
          onChange={setGenerador}
          opciones={[
            { value: "bomba", label: "Bomba de calor" },
            { value: "caldera", label: "Caldera" },
          ]}
        />
        <label className="flex items-center justify-between text-sm">
          Con agua caliente (ACS)
          <Toggle checked={acs} onChange={setAcs} />
        </label>
        <div className="rounded-xl bg-sand/60 p-3 text-xs leading-relaxed text-ink-soft">
          {num(d.requeridoKw)} kW ·{" "}
          {sistema === "losa"
            ? `${d.metricas.circuitos} circuitos · ${num(d.metricas.metrosCano, 0)} m de caño`
            : `${d.metricas.radiadores} radiadores · ${d.metricas.secciones} secciones`}{" "}
          · {d.colectores.length} colector{d.colectores.length !== 1 ? "es" : ""}
          <br />
          Equipo:{" "}
          <span className="font-medium text-ink">
            {d.generadores.length
              ? d.generadores.map((g) => (g.item ? `${g.cantidad > 1 ? `${g.cantidad} × ` : ""}${g.item.nombre}` : "ninguno alcanza")).join(" + ")
              : "ninguno alcanza"}
          </span>
        </div>
        <div className="divide-y divide-line/70 text-[13px]">
          {res.lineas.map((l) => (
            <div key={l.id} className="flex justify-between gap-3 py-2">
              <span className="min-w-0 text-ink-soft">
                <span className="num font-semibold text-ink">{num(l.cantidad, 2)}</span> {l.unidad} · {l.descripcion}
              </span>
            </div>
          ))}
        </div>
        <div className="flex justify-between border-t border-line pt-3 text-sm">
          <span className="text-muted">Materiales y equipos</span>
          <span className="num font-semibold">{money(res.total, ajustes.moneda)}</span>
        </div>
      </div>
    </Card>
  );
}
