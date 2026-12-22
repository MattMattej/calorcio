"use client";

import { AlertTriangle, Check, ClipboardCheck } from "lucide-react";
import { useMemo } from "react";
import { Card, CardHeader } from "@/components/ui";
import { calcularDiseno, verificaciones } from "@/lib/calc";
import { useStore } from "@/lib/store";
import type { Cotizacion } from "@/lib/types";
import { cx } from "@/lib/util";

/** Revisión final del procedimiento (§9): lo verificable se calcula solo; el resto se tilda a mano. */
export function Revision({ c, update }: { c: Cotizacion; update: (p: Partial<Cotizacion>) => void }) {
  const { parametros, catalogo } = useStore();
  const checks = useMemo(() => verificaciones(c, calcularDiseno(c, parametros, catalogo), parametros), [c, parametros, catalogo]);
  const resuelto = (id: string, estado: string) => estado === "ok" || (estado === "manual" && !!c.revision?.[id]);
  const listos = checks.filter((x) => resuelto(x.id, x.estado)).length;
  const alertas = checks.filter((x) => x.estado === "alerta").length;
  const pct = Math.round((listos / Math.max(1, checks.length)) * 100);

  return (
    <Card>
      <CardHeader
        icon={<ClipboardCheck className="size-[18px]" />}
        title="Revisión antes de enviar (§9)"
        subtitle={alertas ? `${alertas} punto(s) para corregir. Los demás se tildan cuando los revisaste.` : "Sin alertas. Tildá los puntos que dependen de tu criterio."}
      />
      <div className="px-5 pt-4 sm:px-6">
        <div className="flex items-center justify-between text-xs text-muted">
          <span>
            {listos} de {checks.length} verificados
          </span>
          <span className="num font-semibold text-ink">{pct}%</span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-sand">
          <div className={cx("h-full rounded-full transition-all duration-500", alertas ? "bg-amber-glow" : "bg-ok")} style={{ width: `${pct}%` }} />
        </div>
      </div>
      <ul className="divide-y divide-line/70 p-3 sm:p-4">
        {checks.map((x, i) => {
          const ok = resuelto(x.id, x.estado);
          const manual = x.estado === "manual";
          return (
            <li key={x.id}>
              <button
                type="button"
                disabled={!manual}
                onClick={() => manual && update({ revision: { ...c.revision, [x.id]: !c.revision?.[x.id] } })}
                className={cx("flex w-full items-start gap-3 rounded-xl px-2 py-3 text-left", manual && "hover:bg-cream")}
              >
                <span
                  className={cx(
                    "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg",
                    x.estado === "alerta" ? "bg-warn-soft text-warn" : ok ? "bg-ok text-white" : "border-2 border-line bg-white",
                  )}
                >
                  {x.estado === "alerta" ? <AlertTriangle className="size-3.5" /> : ok ? <Check className="size-3.5" strokeWidth={3} /> : null}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex flex-wrap items-baseline gap-x-2">
                    <span className="text-[11px] font-semibold text-muted">{i + 1}.</span>
                    <span className={cx("text-[14px] font-medium", x.estado === "alerta" ? "text-ink" : ok ? "text-ink-soft" : "text-ink")}>{x.texto}</span>
                    {manual && <span className="text-[11px] text-ember-600">a revisar por vos</span>}
                  </span>
                  <span className={cx("mt-0.5 block text-[12.5px] leading-snug", x.estado === "alerta" ? "text-warn" : "text-muted")}>{x.detalle}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
