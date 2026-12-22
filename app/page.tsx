"use client";

import { ArrowRight, FileDown, FileUp } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { EstadoBadge } from "@/components/Estado";
import { Button, Card, confirmar } from "@/components/ui";
import { ambientesActivos, calcularTotales } from "@/lib/calc";
import { useHydrated, useStore } from "@/lib/store";
import { money, num, relativa } from "@/lib/util";

// Por ahora se trabaja con UNA cotización a la vez: la actual.
// Empezar una nueva reemplaza a la anterior (más adelante se puede sumar historial).

export default function Inicio() {
  const router = useRouter();
  const hidratado = useHydrated();
  const { cotizaciones, ajustes, nuevaCotizacion } = useStore();
  const actual = cotizaciones[0];

  const nueva = () => {
    if (actual && !confirmar("Empezar una nueva reemplaza la cotización actual. ¿Seguir?")) return;
    const id = nuevaCotizacion();
    router.push(`/cotizaciones/${id}`);
  };

  if (!hidratado) return <div className="skeleton h-64 rounded-3xl" />;

  const t = actual ? calcularTotales(actual, ajustes.iva) : null;
  const m2 = actual ? ambientesActivos(actual.analisis?.ambientes ?? []).reduce((s, a) => s + a.area, 0) : 0;

  return (
    <div className="animate-fade-up mx-auto max-w-3xl">
      <h1 className="font-display text-[26px] font-semibold tracking-tight sm:text-3xl">Cotizador</h1>
      <p className="mt-1 text-[15px] text-muted">Subí el plano, revisá la medición y los precios, y descargá la cotización.</p>

      {actual ? (
        <Card className="mt-6 p-5 sm:p-6">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="text-[13px] font-medium text-muted">Cotización actual · N° {actual.numero}</div>
              <div className="mt-1 truncate font-display text-xl font-semibold">{actual.obra || actual.cliente || "Obra sin nombre"}</div>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[13px] text-muted">
                <EstadoBadge estado={actual.estado} />
                {m2 > 0 && <span>{num(m2)} m²</span>}
                <span>· editada {relativa(actual.actualizada)}</span>
              </div>
            </div>
            {t && t.total > 0 && <div className="num shrink-0 text-right font-display text-xl font-semibold">{money(t.total, ajustes.moneda)}</div>}
          </div>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href={`/cotizaciones/${actual.id}`}>
              <Button variant="primary">
                Continuar <ArrowRight className="size-4" />
              </Button>
            </Link>
            {actual.materiales.length > 0 && (
              <Link href={`/cotizaciones/${actual.id}?paso=5`}>
                <Button icon={<FileDown className="size-4" />}>Ir a la revisión</Button>
              </Link>
            )}
            <Button variant="ghost" icon={<FileUp className="size-4" />} onClick={nueva}>
              Empezar una nueva
            </Button>
          </div>
        </Card>
      ) : (
        <button
          onClick={nueva}
          className="group mt-6 flex w-full flex-col items-center rounded-3xl border-2 border-dashed border-line bg-white/60 px-6 py-14 text-center transition hover:border-ember-300 hover:bg-ember-50/40"
        >
          <div className="flex size-14 items-center justify-center rounded-2xl bg-ember-50 text-ember-500 transition group-hover:scale-105">
            <FileUp className="size-6" />
          </div>
          <div className="mt-4 font-display text-lg font-semibold">Nueva cotización</div>
          <div className="mt-1 text-sm text-muted">Empezá subiendo el PDF del plano</div>
        </button>
      )}

    </div>
  );
}
