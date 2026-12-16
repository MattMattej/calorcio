"use client";

import { Check, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { Flame } from "@/components/Logo";
import type { Progreso } from "@/lib/ia";
import { cx } from "@/lib/util";

const FRASES = [
  "Buscando la escala del plano…",
  "Leyendo cotas y superficies…",
  "Identificando ambientes…",
  "Separando lo que va calefaccionado…",
  "Buscando colectores y calderas…",
  "Revisando que no se repitan ambientes…",
  "Anotando dudas para que confirmes…",
];

export function Analizando({ progreso }: { progreso: Progreso }) {
  const [i, setI] = useState(0);
  const [seg, setSeg] = useState(0);
  useEffect(() => {
    const a = setInterval(() => setI((x) => (x + 1) % FRASES.length), 3200);
    const b = setInterval(() => setSeg((x) => x + 1), 1000);
    return () => {
      clearInterval(a);
      clearInterval(b);
    };
  }, []);

  const pasos = [
    { key: "preparando", label: "Preparando las hojas" },
    { key: "subiendo", label: "Enviando a la IA" },
    { key: "analizando", label: "Leyendo el plano" },
  ] as const;
  const idx = pasos.findIndex((p) => p.key === progreso.etapa);

  return (
    <div className="warm-gradient animate-fade-up flex flex-col items-center rounded-[28px] border border-ember-100 px-6 py-14 text-center sm:py-20">
      <div className="relative">
        <div className="absolute inset-0 animate-ping rounded-full bg-ember-200/40" />
        <div className="relative flex size-24 items-center justify-center rounded-full bg-white shadow-lift ring-1 ring-ember-100">
          <Flame className="animate-flicker size-14" />
        </div>
      </div>
      <h2 className="mt-8 font-display text-2xl font-semibold tracking-tight">
        {progreso.etapa === "analizando" ? FRASES[i] : pasos[idx]?.label + "…"}
      </h2>
      <p className="mt-2 text-sm text-muted">
        {progreso.etapa === "analizando"
          ? `Suele tardar entre 1 y 3 minutos · ${Math.floor(seg / 60)}:${String(seg % 60).padStart(2, "0")}`
          : progreso.total
            ? `Hoja ${progreso.actual} de ${progreso.total}`
            : ""}
      </p>
      <div className="mt-8 flex flex-col gap-2.5 text-left sm:flex-row sm:gap-6">
        {pasos.map((p, k) => (
          <div key={p.key} className={cx("flex items-center gap-2 text-sm", k <= idx ? "text-ink" : "text-muted/60")}>
            <span
              className={cx(
                "flex size-5 items-center justify-center rounded-full",
                k < idx ? "bg-ok text-white" : k === idx ? "bg-ember-500 text-white" : "bg-line",
              )}
            >
              {k < idx ? <Check className="size-3" strokeWidth={3} /> : k === idx ? <Loader2 className="size-3 animate-spin" /> : null}
            </span>
            {p.label}
          </div>
        ))}
      </div>
      <p className="mt-8 max-w-sm text-xs text-muted">Podés dejar esta pantalla abierta y seguir con otra cosa: te avisamos cuando termine.</p>
    </div>
  );
}
