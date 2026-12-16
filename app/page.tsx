"use client";

import {
  ArrowRight,
  Copy,
  FileUp,
  Flame as FlameIcon,
  ListChecks,
  MoreHorizontal,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { EstadoBadge } from "@/components/Estado";
import { Flame } from "@/components/Logo";
import { Button, Card, confirmar, Empty, Input, toast } from "@/components/ui";
import { ambientesActivos, calcularTotales } from "@/lib/calc";
import { useHydrated, useStore } from "@/lib/store";
import { cx, money, num, relativa } from "@/lib/util";

function saludo() {
  const h = new Date().getHours();
  if (h < 6) return "Buenas noches";
  if (h < 13) return "Buen día";
  if (h < 20) return "Buenas tardes";
  return "Buenas noches";
}

export default function Inicio() {
  const router = useRouter();
  const hidratado = useHydrated();
  const { cotizaciones, ajustes, pendientes, nuevaCotizacion, duplicarCotizacion, borrarCotizacion } = useStore();
  const [q, setQ] = useState("");
  const [menu, setMenu] = useState<string | null>(null);

  const filtradas = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return cotizaciones;
    return cotizaciones.filter((c) =>
      [c.cliente, c.obra, c.numero, c.direccion].some((v) => v?.toLowerCase().includes(t)),
    );
  }, [cotizaciones, q]);

  const stats = useMemo(() => {
    const mes = new Date().toISOString().slice(0, 7);
    const delMes = cotizaciones.filter((c) => c.creada.startsWith(mes));
    const total = delMes.reduce((s, c) => s + calcularTotales(c, ajustes.iva).total, 0);
    const m2 = delMes.reduce(
      (s, c) => s + ambientesActivos(c.analisis?.ambientes ?? []).reduce((a, b) => a + b.area, 0),
      0,
    );
    return { cant: delMes.length, total, m2 };
  }, [cotizaciones, ajustes.iva]);

  const pendAbiertos = pendientes.filter((p) => !p.hecho).length;

  const crear = () => {
    const id = nuevaCotizacion();
    router.push(`/cotizaciones/${id}`);
  };

  return (
    <div className="animate-fade-up">
      {/* Hero */}
      <section className="warm-gradient relative overflow-hidden rounded-[28px] border border-ember-100 p-6 sm:p-10">
        <Flame className="pointer-events-none absolute -right-10 -bottom-12 size-64 opacity-[0.12] sm:size-80" />
        <div className="relative max-w-xl">
          <div className="text-[13px] font-medium text-ember-600">
            {saludo()}
            {ajustes.empresa.responsable ? `, ${ajustes.empresa.responsable.split(" ")[0]}` : ""} 👋
          </div>
          <h1 className="mt-2 font-display text-[30px] leading-[1.1] font-bold tracking-tight sm:text-[42px]">
            Del plano a la cotización,
            <br />
            <span className="bg-gradient-to-r from-ember-600 via-ember-500 to-amber-glow bg-clip-text text-transparent">
              sin hacer cuentas a mano.
            </span>
          </h1>
          <p className="mt-3 text-[15px] leading-relaxed text-ink-soft">
            Subí el PDF del plano, la IA mide los ambientes y el sistema calcula materiales y precios. Vos revisás y enviás.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Button variant="primary" size="lg" onClick={crear} icon={<FileUp className="size-5" />}>
              Nueva cotización
            </Button>
            {pendAbiertos > 0 && (
              <Link href="/pendientes">
                <Button size="lg" variant="secondary" icon={<ListChecks className="size-5 text-ember-500" />}>
                  {pendAbiertos} pendientes de configurar
                </Button>
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="mt-5 grid grid-cols-3 gap-3 sm:gap-4">
        {[
          { label: "Cotizaciones del mes", value: hidratado ? String(stats.cant) : "–" },
          { label: "m² calefaccionados", value: hidratado ? num(stats.m2, 0) : "–" },
          { label: "Total cotizado", value: hidratado ? money(stats.total, ajustes.moneda) : "–", small: true },
        ].map((s) => (
          <Card key={s.label} className="p-4 sm:p-5">
            <div className="text-[11.5px] leading-tight font-medium text-muted sm:text-[13px]">{s.label}</div>
            <div className={cx("num mt-1.5 font-display font-semibold tracking-tight", s.small ? "text-base sm:text-2xl" : "text-2xl sm:text-3xl")}>
              {s.value}
            </div>
          </Card>
        ))}
      </section>

      {/* Lista */}
      <section className="mt-8">
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-xl font-semibold tracking-tight">Cotizaciones</h2>
          {cotizaciones.length > 0 && (
            <div className="relative sm:w-72">
              <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
              <Input placeholder="Buscar cliente, obra o número" value={q} onChange={(e) => setQ(e.target.value)} className="pl-10" />
            </div>
          )}
        </div>

        {!hidratado ? (
          <div className="space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="skeleton h-20 rounded-3xl" />
            ))}
          </div>
        ) : cotizaciones.length === 0 ? (
          <Card>
            <Empty
              icon={<Sparkles className="size-6" />}
              title="Todavía no hay cotizaciones"
              text="Empezá subiendo el plano de una obra. Podés probar con cualquier PDF de planos para ver cómo funciona."
              action={
                <Button variant="primary" onClick={crear} icon={<FileUp className="size-4" />}>
                  Crear la primera
                </Button>
              }
            />
          </Card>
        ) : (
          <div className="space-y-2.5">
            {filtradas.map((c, i) => {
              const t = calcularTotales(c, ajustes.iva);
              const m2 = ambientesActivos(c.analisis?.ambientes ?? []).reduce((a, b) => a + b.area, 0);
              return (
                <div
                  key={c.id}
                  className="animate-fade-up group relative"
                  style={{ animationDelay: `${Math.min(i, 8) * 30}ms` }}
                >
                  <Link
                    href={`/cotizaciones/${c.id}`}
                    className="flex items-center gap-4 rounded-3xl border border-line bg-white p-4 pr-14 shadow-soft transition hover:-translate-y-px hover:border-ember-200 hover:shadow-lift sm:p-5 sm:pr-16"
                  >
                    <div className="hidden size-12 shrink-0 items-center justify-center rounded-2xl bg-ember-50 text-ember-500 sm:flex">
                      <FlameIcon className="size-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate font-semibold text-ink">{c.obra || c.cliente || "Obra sin nombre"}</span>
                        <EstadoBadge estado={c.estado} />
                      </div>
                      <div className="mt-1 truncate text-[13px] text-muted">
                        N° {c.numero}
                        {c.cliente && c.obra ? ` · ${c.cliente}` : ""}
                        {m2 > 0 ? ` · ${num(m2)} m²` : ""} · {relativa(c.actualizada)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="num font-display text-[17px] font-semibold tracking-tight">
                        {t.total > 0 ? money(t.total, ajustes.moneda) : "—"}
                      </div>
                      <ArrowRight className="ml-auto mt-1 hidden size-4 text-muted transition group-hover:translate-x-0.5 group-hover:text-ember-500 sm:block" />
                    </div>
                  </Link>
                  <button
                    onClick={() => setMenu(menu === c.id ? null : c.id)}
                    className="absolute top-1/2 right-3 flex size-9 -translate-y-1/2 items-center justify-center rounded-xl text-muted hover:bg-sand hover:text-ink sm:right-4"
                    aria-label="Opciones"
                  >
                    <MoreHorizontal className="size-5" />
                  </button>
                  {menu === c.id && (
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setMenu(null)} />
                      <div className="animate-pop absolute top-[calc(50%+22px)] right-3 z-20 w-44 overflow-hidden rounded-2xl border border-line bg-white p-1 shadow-lift">
                        <button
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm hover:bg-sand"
                          onClick={() => {
                            const id = duplicarCotizacion(c.id);
                            setMenu(null);
                            if (id) toast("Cotización duplicada");
                          }}
                        >
                          <Copy className="size-4 text-muted" /> Duplicar
                        </button>
                        <button
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-bad hover:bg-bad-soft"
                          onClick={() => {
                            setMenu(null);
                            if (confirmar(`¿Borrar la cotización ${c.numero}? No se puede deshacer.`)) {
                              borrarCotizacion(c.id);
                              toast("Cotización borrada");
                            }
                          }}
                        >
                          <Trash2 className="size-4" /> Borrar
                        </button>
                      </div>
                    </>
                  )}
                </div>
              );
            })}
            {filtradas.length === 0 && <p className="py-8 text-center text-sm text-muted">Nada coincide con “{q}”.</p>}
          </div>
        )}
      </section>
    </div>
  );
}
