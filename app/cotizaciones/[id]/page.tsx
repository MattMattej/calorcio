"use client";

import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Analizando } from "@/components/cotizacion/Analizando";
import { PasoAnalisis } from "@/components/cotizacion/PasoAnalisis";
import { PasoCotizacion } from "@/components/cotizacion/PasoCotizacion";
import { PasoDiseno } from "@/components/cotizacion/PasoDiseno";
import { PasoPlano } from "@/components/cotizacion/PasoPlano";
import { PasoReporte } from "@/components/cotizacion/PasoReporte";
import { EstadoBadge } from "@/components/Estado";
import { Button, Empty, toast } from "@/components/ui";
import { analizarPlano, type Progreso } from "@/lib/ia";
import { useHydrated, useStore } from "@/lib/store";
import type { Cotizacion } from "@/lib/types";
import { calcularTotales } from "@/lib/calc";
import { cx, money } from "@/lib/util";

// Siguen el orden del procedimiento: plano → ambientes → diseño → presupuesto → verificación.
const PASOS = [
  { n: 1, label: "Plano", sub: "Subí el PDF" },
  { n: 2, label: "Ambientes", sub: "Superficies y sectores" },
  { n: 3, label: "Diseño", sub: "Circuitos y equipos" },
  { n: 4, label: "Presupuesto", sub: "Materiales y precios" },
  { n: 5, label: "Revisión", sub: "Verificar y enviar" },
];
const ULTIMO = PASOS.length;

function pasoInicial(c: Cotizacion) {
  if (c.estado === "enviada") return 5;
  if (c.estado === "cotizada") return 4;
  if (c.estado === "analizada") return 2;
  return 1;
}

export default function CotizacionPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const hidratado = useHydrated();
  const c = useStore((s) => s.cotizaciones.find((x) => x.id === id));
  const actualizar = useStore((s) => s.actualizarCotizacion);
  const ivaPct = useStore((s) => s.ajustes.iva);
  const moneda = useStore((s) => s.ajustes.moneda);
  const [paso, setPaso] = useState<number | null>(null);
  const [progreso, setProgreso] = useState<Progreso | null>(null);

  useEffect(() => {
    if (c && paso == null) {
      const q = Number(new URLSearchParams(window.location.search).get("paso"));
      setPaso(q >= 1 && q <= ULTIMO && (q <= 2 || c.analisis || c.materiales.length) ? q : pasoInicial(c));
    }
  }, [c, paso]);

  const update = useCallback((p: Partial<Cotizacion>) => actualizar(id, p), [actualizar, id]);

  const irA = (n: number) => {
    setPaso(n);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const correr = async (pedido?: string) => {
    if (!c) return;
    if ("Notification" in window && Notification.permission === "default") Notification.requestPermission();
    setProgreso({ etapa: "preparando" });
    irA(pedido ? 2 : 1);
    try {
      const analisis = await analizarPlano(
        id,
        { instrucciones: c.instrucciones, previo: pedido ? c.analisis : null, pedido },
        setProgreso,
      );
      // Al reanalizar se regeneran los materiales al entrar al presupuesto.
      update({ analisis, estado: "analizada", materiales: [] });
      setProgreso(null);
      irA(2);
      toast(pedido ? "Análisis corregido" : `Listo: ${analisis.ambientes.length} ambientes detectados`);
      if (document.hidden && "Notification" in window && Notification.permission === "granted") {
        new Notification("Calorcio", { body: "Terminó el análisis del plano" });
      }
    } catch (e) {
      setProgreso(null);
      toast(e instanceof Error ? e.message : "Algo salió mal", "bad");
    }
  };

  const manual = () => {
    if (!c) return;
    if (!c.analisis) {
      update({
        analisis: { resumen: "", escala: "", ambientes: [], colectores: [], elementos: [], advertencias: [], preguntas: [] },
        estado: "analizada",
      });
    }
    irA(2);
  };

  if (!hidratado || (c && paso == null)) {
    return (
      <div className="space-y-4">
        <div className="skeleton h-10 w-64 rounded-xl" />
        <div className="skeleton h-14 rounded-2xl" />
        <div className="skeleton h-96 rounded-3xl" />
      </div>
    );
  }

  if (!c) {
    return (
      <Empty
        icon={<ArrowLeft className="size-6" />}
        title="No encontramos esta cotización"
        text="Puede que se haya borrado o que esté guardada en otro dispositivo."
        action={<Button onClick={() => router.push("/")}>Volver al inicio</Button>}
      />
    );
  }

  const p = paso!;
  const puede = (n: number) => n <= 2 || !!c.analisis || c.materiales.length > 0;
  const siguienteHabilitado = p < ULTIMO && puede(p + 1) && !(p === 1 && !c.analisis);

  return (
    <div className="animate-fade-up">
      {/* Encabezado */}
      <div className="mb-5 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href="/" className="inline-flex items-center gap-1 text-[13px] font-medium text-muted hover:text-ember-600">
            <ArrowLeft className="size-3.5" /> Inicio
          </Link>
          <h1 className="mt-1 truncate font-display text-2xl font-semibold tracking-tight sm:text-[30px]">
            {c.obra || c.cliente || "Nueva cotización"}
          </h1>
          <div className="mt-1 flex items-center gap-2 text-[13px] text-muted">
            N° {c.numero} <EstadoBadge estado={c.estado} />
          </div>
        </div>
      </div>

      {/* Stepper */}
      <div className="mb-6 grid grid-cols-5 gap-1 sm:gap-1.5 rounded-2xl border border-line bg-white p-1.5 shadow-soft sm:gap-2">
        {PASOS.map((s) => {
          const on = s.n === p;
          const hecho = s.n < p;
          const ok = puede(s.n) && !progreso;
          return (
            <button
              key={s.n}
              disabled={!ok}
              onClick={() => irA(s.n)}
              className={cx(
                "flex items-center justify-center gap-2 rounded-xl px-1.5 py-2.5 text-left transition md:justify-start md:px-2.5",
                on ? "bg-ember-50" : ok ? "hover:bg-sand" : "opacity-40",
              )}
            >
              <span
                className={cx(
                  "flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-semibold transition",
                  on ? "ember-gradient text-white shadow-glow" : hecho ? "bg-ok text-white" : "bg-sand text-muted",
                )}
              >
                {hecho ? <Check className="size-3.5" strokeWidth={3} /> : s.n}
              </span>
              <span className="hidden min-w-0 md:block">
                <span className={cx("block text-[13.5px] font-semibold", on ? "text-ember-700" : "text-ink")}>{s.label}</span>
                <span className="block truncate text-[11.5px] text-muted">{s.sub}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="-mt-3 mb-5 text-center text-[13px] font-medium text-ink-soft md:hidden">
        {PASOS[p - 1].label} · <span className="text-muted">{PASOS[p - 1].sub}</span>
      </div>

      {/* Contenido */}
      {progreso ? (
        <Analizando progreso={progreso} />
      ) : (
        <div key={p} className="animate-fade-up">
          {p === 1 && <PasoPlano c={c} update={update} onAnalizar={() => correr()} onManual={manual} />}
          {p === 2 && <PasoAnalisis c={c} update={update} onRefinar={(t) => correr(t)} />}
          {p === 3 && <PasoDiseno c={c} update={update} />}
          {p === 4 && <PasoCotizacion c={c} update={update} />}
          {p === 5 && <PasoReporte c={c} update={update} />}
        </div>
      )}

      {/* Navegación */}
      {!progreso && (
        <div className="pb-safe fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/90 px-4 py-3 backdrop-blur-md lg:static lg:mt-8 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3">
            <Button variant="ghost" onClick={() => (p > 1 ? irA(p - 1) : router.push("/"))} icon={<ArrowLeft className="size-4" />}>
              {p > 1 ? PASOS[p - 2].label : "Salir"}
            </Button>
            {p === 4 && (
              <div className="text-center leading-tight lg:hidden">
                <div className="text-[11px] text-muted">Total</div>
                <div className="num font-display text-[15px] font-semibold">{money(calcularTotales(c, ivaPct).total, moneda)}</div>
              </div>
            )}
            {p < ULTIMO && (
              <Button variant="primary" size="lg" disabled={!siguienteHabilitado} onClick={() => irA(p + 1)} className="min-w-32 sm:min-w-40">
                {PASOS[p].label} <ArrowRight className="size-4" />
              </Button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
