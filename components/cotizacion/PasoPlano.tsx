"use client";

import {
  Check,
  FilePlus2,
  FileText,
  X,
  FileUp,
  Hand,
  Maximize2,
  RefreshCw,
  Sparkles,
  Wand2,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Guia, GUIAS } from "@/components/Guia";
import { Button, Card, CardHeader, Field, Input, Modal, Textarea, toast } from "@/components/ui";
import { abrirPdf, imagenVista, miniaturas, type Hoja } from "@/lib/pdf";
import { totalPaginas, useSesion, type SesionPlano } from "@/lib/session";
import type { Cotizacion } from "@/lib/types";
import { cx } from "@/lib/util";

const SUGERENCIAS = [
  "Solo las zonas marcadas en color",
  "Solo planta baja",
  "Incluir baños y cocina",
  "No calefaccionar el garage ni galerías",
  "Incluir caldera",
  "Toalleros eléctricos en baños",
];

export function PasoPlano({
  c,
  update,
  onAnalizar,
  onManual,
}: {
  c: Cotizacion;
  update: (p: Partial<Cotizacion>) => void;
  onAnalizar: () => void;
  onManual: () => void;
}) {
  const plano = useSesion((s) => s.planos[c.id]);
  const { setPlano, patchPlano } = useSesion();
  const [cargando, setCargando] = useState(false);
  const [arrastrando, setArrastrando] = useState(false);
  const [vista, setVista] = useState<number | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const agregarRef = useRef(false);

  /** Carga uno o varios PDFs. Con `agregar`, se suman a los que ya están (ej: planta baja + planta alta). */
  const cargar = useCallback(
    async (files: File[], agregar = false) => {
      const pdfs = files.filter((f) => /pdf$/i.test(f.type) || f.name.toLowerCase().endsWith(".pdf"));
      if (!pdfs.length) {
        toast("El archivo tiene que ser un PDF", "bad");
        return;
      }
      if (pdfs.length < files.length) toast("Se ignoraron los archivos que no son PDF", "neutral");
      setCargando(true);
      const previo = agregar ? useSesion.getState().planos[c.id] : undefined;
      let ses: SesionPlano = previo ?? { docs: [], hojas: [], seleccion: [], fileIds: {}, textos: {} };
      try {
        for (const file of pdfs) {
          const doc = await abrirPdf(file);
          const idx = ses.docs.length;
          const primerId = totalPaginas(ses) + 1;
          ses = { ...ses, docs: [...ses.docs, { doc, nombre: file.name, paginas: doc.numPages }] };
          setPlano(c.id, ses);
          const hojasPrevias = ses.hojas;
          const nuevas: Hoja[] = [];
          await miniaturas(doc, { doc: idx, archivo: file.name, primerId }, (h) => {
            nuevas.push(h);
            const total = totalPaginas(ses);
            // Si son pocas hojas en total, se seleccionan todas; si son muchas, ninguna.
            ses = {
              ...useSesion.getState().planos[c.id]!,
              hojas: [...hojasPrevias, ...nuevas],
              seleccion: total <= 6 ? [...hojasPrevias, ...nuevas].map((x) => x.id) : useSesion.getState().planos[c.id]!.seleccion,
            };
            patchPlano(c.id, { hojas: ses.hojas, seleccion: ses.seleccion });
          });
        }
        update({ archivo: ses.docs.map((d) => d.nombre).join(" + ") });
      } catch (e) {
        console.error(e);
        toast("No se pudo abrir el PDF. ¿Está protegido o dañado?", "bad");
        if (!previo) setPlano(c.id, undefined);
      } finally {
        setCargando(false);
      }
    },
    [c.id, patchPlano, setPlano, update],
  );

  const quitarDoc = (idx: number) => {
    if (!plano) return;
    const quedan = plano.docs.filter((_, i) => i !== idx);
    if (!quedan.length) {
      setPlano(c.id, undefined);
      update({ archivo: null });
      return;
    }
    // Renumerar las hojas que quedan; se pierden los archivos ya subidos de las hojas movidas.
    const hojas: Hoja[] = [];
    const seleccion: number[] = [];
    let id = 1;
    quedan.forEach((d, nuevoIdx) => {
      const viejoIdx = plano.docs.indexOf(d);
      for (const h of plano.hojas.filter((x) => x.doc === viejoIdx)) {
        if (plano.seleccion.includes(h.id)) seleccion.push(id);
        hojas.push({ ...h, doc: nuevoIdx, id: id++ });
      }
    });
    setPlano(c.id, { docs: quedan, hojas, seleccion, fileIds: {}, textos: {} });
    update({ archivo: quedan.map((d) => d.nombre).join(" + ") });
  };

  const toggleHoja = (n: number) => {
    if (!plano) return;
    const sel = plano.seleccion.includes(n) ? plano.seleccion.filter((x) => x !== n) : [...plano.seleccion, n].sort((a, b) => a - b);
    patchPlano(c.id, { seleccion: sel });
  };

  const agregarSugerencia = (s: string) => {
    const t = c.instrucciones.trim();
    update({ instrucciones: t ? `${t}\n- ${s}` : `- ${s}` });
  };

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_380px]">
      <div className="lg:col-span-2">
        <Guia g={GUIAS.plano} />
      </div>
      <div className="space-y-5">
        {/* Plano */}
        <Card>
          <CardHeader
            icon={<FileText className="size-[18px]" />}
            title="Plano de la obra"
            subtitle="Subí los PDF con los planos (pueden ser varios) y elegí las hojas donde está lo que hay que cotizar."
          />
          <div className="p-5 sm:p-6">
            <input
              ref={inputRef}
              type="file"
              accept="application/pdf,.pdf"
              multiple
              className="hidden"
              onChange={(e) => {
                const fs = [...(e.target.files ?? [])];
                if (fs.length) cargar(fs, agregarRef.current);
                agregarRef.current = false;
                e.target.value = "";
              }}
            />
            {!plano ? (
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setArrastrando(true);
                }}
                onDragLeave={() => setArrastrando(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setArrastrando(false);
                  const fs = [...(e.dataTransfer.files ?? [])];
                  if (fs.length) cargar(fs);
                }}
                className={cx(
                  "group flex w-full flex-col items-center justify-center rounded-3xl border-2 border-dashed px-6 py-12 text-center transition",
                  arrastrando ? "border-ember-400 bg-ember-50" : "border-line bg-cream/50 hover:border-ember-300 hover:bg-ember-50/50",
                )}
              >
                <div className="flex size-16 items-center justify-center rounded-2xl bg-white shadow-soft ring-1 ring-line transition group-hover:scale-105 group-hover:shadow-glow">
                  {cargando ? <RefreshCw className="size-7 animate-spin text-ember-500" /> : <FileUp className="size-7 text-ember-500" />}
                </div>
                <div className="mt-4 font-display text-lg font-semibold">
                  {cargando ? "Abriendo el plano…" : "Subí los PDF del plano"}
                </div>
                <div className="mt-1 text-sm text-muted">
                  <span className="hidden sm:inline">Arrastralos acá o hacé clic para elegirlos</span>
                  <span className="sm:hidden">Tocá para elegir los archivos</span>
                </div>
                <div className="mt-1 text-xs text-muted">Si la obra viene en varios PDF (una planta por archivo), subilos todos juntos.</div>
                {c.archivo && !cargando && (
                  <div className="mt-4 max-w-sm rounded-xl bg-warn-soft px-3 py-2 text-xs text-warn">
                    Esta cotización usó <b>{c.archivo}</b>. Para volver a analizarlo con IA, cargalo de nuevo.
                  </div>
                )}
              </button>
            ) : (
              <>
                <div className="mb-3 space-y-1.5">
                  {plano.docs.map((d, i) => (
                    <div key={i} className="flex items-center gap-2 rounded-xl bg-cream/70 px-3 py-2 text-sm">
                      <FileText className="size-4 shrink-0 text-ember-500" />
                      <span className="min-w-0 truncate font-medium">{d.nombre}</span>
                      <span className="shrink-0 text-muted">· {d.paginas} hoja{d.paginas === 1 ? "" : "s"}</span>
                      <button
                        type="button"
                        onClick={() => quitarDoc(i)}
                        className="ml-auto rounded-lg p-1 text-muted hover:bg-bad-soft hover:text-bad"
                        aria-label={`Quitar ${d.nombre}`}
                      >
                        <X className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <Button
                    size="sm"
                    variant="soft"
                    icon={cargando ? <RefreshCw className="size-3.5 animate-spin" /> : <FilePlus2 className="size-3.5" />}
                    disabled={cargando}
                    onClick={() => {
                      agregarRef.current = true;
                      inputRef.current?.click();
                    }}
                  >
                    Agregar otro PDF
                  </Button>
                  <div className="flex gap-1">
                    <Button size="sm" variant="ghost" onClick={() => patchPlano(c.id, { seleccion: plano.hojas.map((h) => h.id) })}>
                      Todas
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => patchPlano(c.id, { seleccion: [] })}>
                      Ninguna
                    </Button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {plano.hojas.map((h) => {
                    const sel = plano.seleccion.includes(h.id);
                    return (
                      <div
                        key={h.id}
                        className={cx(
                          "animate-pop group relative overflow-hidden rounded-2xl border-2 bg-white transition",
                          sel ? "border-ember-400 shadow-glow" : "border-line hover:border-ember-200",
                        )}
                      >
                        <button type="button" onClick={() => toggleHoja(h.id)} className="block w-full">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={h.miniatura}
                            alt={`Hoja ${h.id}`}
                            className={cx("aspect-[4/3] w-full object-contain transition", !sel && "opacity-60 group-hover:opacity-90")}
                          />
                        </button>
                        <div className="absolute top-2 left-2">
                          <span
                            className={cx(
                              "flex size-6 items-center justify-center rounded-lg border-2 transition",
                              sel ? "border-ember-500 bg-ember-500 text-white" : "border-line bg-white/90",
                            )}
                          >
                            {sel && <Check className="size-3.5" strokeWidth={3} />}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1 border-t border-line bg-white px-3 py-1.5">
                          <span className="min-w-0 truncate text-xs font-medium text-ink-soft" title={h.archivo}>
                            Hoja {h.id}
                            {plano.docs.length > 1 && <span className="font-normal text-muted"> · {h.archivo.replace(/\.pdf$/i, "")}</span>}
                          </span>
                          <button
                            type="button"
                            onClick={() => setVista(h.id)}
                            className="rounded-lg p-1 text-muted hover:bg-sand hover:text-ink"
                            aria-label="Ver grande"
                          >
                            <Maximize2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                  {plano.hojas.length < totalPaginas(plano) &&
                    Array.from({ length: totalPaginas(plano) - plano.hojas.length }).map((_, i) => (
                      <div key={i} className="skeleton aspect-[4/3.6] rounded-2xl" />
                    ))}
                </div>
                {plano.seleccion.length > 6 && (
                  <p className="mt-3 rounded-xl bg-warn-soft px-3 py-2 text-xs text-warn">
                    Elegiste {plano.seleccion.length} hojas. Funciona, pero el análisis tarda más. Conviene dejar solo las plantas con lo que hay que cotizar.
                  </p>
                )}
              </>
            )}
          </div>
        </Card>

        {/* Instrucciones */}
        <Card>
          <CardHeader
            icon={<Wand2 className="size-[18px]" />}
            title="¿Qué hay que cotizar?"
            subtitle="Contale a la IA qué mirar del plano. Lo que escribas acá tiene prioridad."
          />
          <div className="space-y-3 p-5 sm:p-6">
            <Textarea
              value={c.instrucciones}
              onChange={(e) => update({ instrucciones: e.target.value })}
              placeholder="Ej: Cotizar losa radiante en toda la planta baja salvo garage. El quincho también va. Considerar 2 colectores."
              rows={4}
            />
            <div className="flex flex-wrap gap-1.5">
              {SUGERENCIAS.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => agregarSugerencia(s)}
                  className="rounded-full border border-line bg-white px-3 py-1 text-xs text-ink-soft transition hover:border-ember-200 hover:bg-ember-50 hover:text-ember-700"
                >
                  + {s}
                </button>
              ))}
            </div>
          </div>
        </Card>
      </div>

      {/* Columna derecha */}
      <div className="space-y-5">
        <Card>
          <CardHeader title="Datos de la obra" subtitle="Aparecen en el reporte y en el mail." />
          <div className="grid gap-3.5 p-5 sm:p-6">
            <Field label="Cliente">
              <Input value={c.cliente} onChange={(e) => update({ cliente: e.target.value })} placeholder="Nombre y apellido / empresa" />
            </Field>
            <Field label="Obra">
              <Input value={c.obra} onChange={(e) => update({ obra: e.target.value })} placeholder="Ej: Casa Pérez · Barrio Los Álamos" />
            </Field>
            <Field label="Dirección">
              <Input value={c.direccion} onChange={(e) => update({ direccion: e.target.value })} placeholder="Calle, número, localidad" />
            </Field>
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-1">
              <Field label="Email">
                <Input type="email" value={c.email} onChange={(e) => update({ email: e.target.value })} placeholder="cliente@mail.com" />
              </Field>
              <Field label="Teléfono">
                <Input type="tel" value={c.telefono} onChange={(e) => update({ telefono: e.target.value })} placeholder="11 5555 5555" />
              </Field>
            </div>
          </div>
        </Card>

        <Card className="warm-gradient border-ember-100 p-5 sm:p-6">
          <div className="flex items-center gap-2 font-display text-[17px] font-semibold">
            <Sparkles className="size-5 text-ember-500" /> Analizar con IA
          </div>
          <p className="mt-1.5 text-[13px] leading-relaxed text-ink-soft">
            La IA lee las hojas elegidas, identifica cada ambiente con sus m² y perímetro, y detecta colectores, calderas y otros elementos. Tarda entre 1 y 3 minutos.
          </p>
          <Button
            variant="primary"
            size="lg"
            className="mt-4 w-full"
            disabled={!plano || !plano.seleccion.length}
            onClick={onAnalizar}
            icon={<Sparkles className="size-5" />}
          >
            Analizar {plano?.seleccion.length ? `${plano.seleccion.length} hoja${plano.seleccion.length > 1 ? "s" : ""}` : "plano"}
          </Button>
          <button onClick={onManual} className="mx-auto mt-3 flex items-center gap-1.5 text-[13px] text-muted hover:text-ink">
            <Hand className="size-3.5" /> O cargar los ambientes a mano
          </button>
        </Card>
      </div>

      {plano && vista != null && <VisorHoja cotizacionId={c.id} pagina={vista} onClose={() => setVista(null)} />}
    </div>
  );
}

function VisorHoja({ cotizacionId, pagina, onClose }: { cotizacionId: string; pagina: number; onClose: () => void }) {
  const plano = useSesion((s) => s.planos[cotizacionId]);
  const hoja = plano?.hojas.find((h) => h.id === pagina);
  const [src, setSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  useEffect(() => {
    let ok = true;
    const doc = hoja ? plano?.docs[hoja.doc]?.doc : undefined;
    if (doc && hoja) imagenVista(doc, hoja.pagina).then((s) => ok && setSrc(s));
    return () => {
      ok = false;
    };
  }, [plano, hoja]);
  return (
    <Modal
      open
      wide
      onClose={onClose}
      title={`Hoja ${pagina}${hoja && plano && plano.docs.length > 1 ? ` · ${hoja.archivo}` : ""}`}
      footer={
        <div className="flex w-full items-center justify-between">
          <div className="flex gap-1">
            <Button size="sm" variant="secondary" onClick={() => setZoom((z) => Math.max(1, z - 0.5))} icon={<ZoomOut className="size-4" />} />
            <Button size="sm" variant="secondary" onClick={() => setZoom((z) => Math.min(4, z + 0.5))} icon={<ZoomIn className="size-4" />} />
            <span className="num self-center px-2 text-sm text-muted">{Math.round(zoom * 100)}%</span>
          </div>
          <Button size="sm" onClick={onClose}>
            Cerrar
          </Button>
        </div>
      }
    >
      <div className="-mx-5 -my-5 max-h-[70dvh] overflow-auto bg-sand/50">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={src} alt={`Hoja ${pagina}`} style={{ width: `${zoom * 100}%`, maxWidth: "none" }} className="block" />
        ) : (
          <div className="skeleton h-96" />
        )}
      </div>
    </Modal>
  );
}
