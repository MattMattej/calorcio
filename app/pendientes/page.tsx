"use client";

import { Check, Copy, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Button, Card, Input, PageHeader, toast } from "@/components/ui";
import { useHydrated, useStore } from "@/lib/store";
import { cx, uid } from "@/lib/util";

export default function Pendientes() {
  const hidratado = useHydrated();
  const { pendientes, set } = useStore();
  const [nuevo, setNuevo] = useState("");

  if (!hidratado) return <div className="skeleton h-96 rounded-3xl" />;

  const hechos = pendientes.filter((p) => p.hecho).length;
  const pct = pendientes.length ? Math.round((hechos / pendientes.length) * 100) : 0;
  const grupos = [...new Set(pendientes.map((p) => p.grupo))];

  const toggle = (id: string) => set({ pendientes: pendientes.map((p) => (p.id === id ? { ...p, hecho: !p.hecho } : p)) });

  const copiarLista = async () => {
    const txt = grupos
      .map((g) => {
        const items = pendientes.filter((p) => p.grupo === g && !p.hecho);
        if (!items.length) return "";
        return `*${g}*\n` + items.map((p) => `• ${p.texto}${p.detalle ? ` (${p.detalle})` : ""}`).join("\n");
      })
      .filter(Boolean)
      .join("\n\n");
    await navigator.clipboard.writeText(`Para terminar de armar el cotizador necesito:\n\n${txt}`);
    toast("Lista copiada, lista para mandar por WhatsApp");
  };

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Pendientes"
        title="Lo que falta para que ande al 100%"
        subtitle="La app ya funciona con datos de ejemplo. Esto es lo que hay que pedir y cargar para que use los datos reales."
        action={
          <Button icon={<Copy className="size-4" />} onClick={copiarLista}>
            Copiar para WhatsApp
          </Button>
        }
      />

      <Card className="mb-6 p-5 sm:p-6">
        <div className="flex items-end justify-between">
          <div>
            <div className="text-[13px] font-medium text-muted">Progreso</div>
            <div className="num font-display text-3xl font-semibold tracking-tight">
              {hechos}
              <span className="text-muted">/{pendientes.length}</span>
            </div>
          </div>
          <div className="num font-display text-xl font-semibold text-ember-600">{pct}%</div>
        </div>
        <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-sand">
          <div className="ember-gradient h-full rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
      </Card>

      <div className="space-y-6">
        {grupos.map((g) => (
          <section key={g}>
            <h2 className="mb-2.5 px-1 text-[13px] font-semibold tracking-wide text-muted uppercase">{g}</h2>
            <Card className="divide-y divide-line/70 overflow-hidden">
              {pendientes
                .filter((p) => p.grupo === g)
                .map((p) => (
                  <div key={p.id} className="group flex items-start gap-3.5 px-4 py-3.5 sm:px-5">
                    <button
                      onClick={() => toggle(p.id)}
                      className={cx(
                        "mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-lg border-2 transition",
                        p.hecho ? "border-ok bg-ok text-white" : "border-line hover:border-ember-300",
                      )}
                      aria-label={p.hecho ? "Marcar como pendiente" : "Marcar como hecho"}
                    >
                      {p.hecho && <Check className="size-3.5" strokeWidth={3} />}
                    </button>
                    <button onClick={() => toggle(p.id)} className="min-w-0 flex-1 text-left">
                      <div className={cx("text-[15px] font-medium transition", p.hecho && "text-muted line-through")}>{p.texto}</div>
                      {p.detalle && <div className={cx("mt-0.5 text-[13px] leading-relaxed text-muted", p.hecho && "opacity-60")}>{p.detalle}</div>}
                    </button>
                    <button
                      onClick={() => set({ pendientes: pendientes.filter((x) => x.id !== p.id) })}
                      className="rounded-lg p-1.5 text-muted opacity-0 transition group-hover:opacity-100 hover:text-bad"
                      aria-label="Borrar"
                    >
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                ))}
            </Card>
          </section>
        ))}
      </div>

      <form
        className="mt-6 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!nuevo.trim()) return;
          set({ pendientes: [...pendientes, { id: uid(), grupo: "Otros", texto: nuevo.trim(), hecho: false }] });
          setNuevo("");
        }}
      >
        <Input value={nuevo} onChange={(e) => setNuevo(e.target.value)} placeholder="Agregar otro pendiente…" />
        <Button type="submit" variant="soft" icon={<Plus className="size-4" />}>
          Agregar
        </Button>
      </form>
    </div>
  );
}
