"use client";

import { CheckCircle2, Copy, Download, FileText, Loader2, Mail, PenLine, RotateCcw, Share2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button, Card, CardHeader, Field, Input, Textarea, toast, Toggle } from "@/components/ui";
import type { OpcionesReporte } from "@/components/report/QuoteDocument";
import { Guia, GUIAS } from "@/components/Guia";
import { Revision } from "./Revision";
import { calcularDiseno, generarTrabajos, precioTrabajo } from "@/lib/calc";
import { generarTextos } from "@/lib/textos";
import { useStore } from "@/lib/store";
import type { Cotizacion, SeccionTexto, Trabajo } from "@/lib/types";
import { paginasComoImagen } from "@/lib/pdf";
import { cx, money, plantilla } from "@/lib/util";

async function generarPdf(c: Cotizacion, trabajos: Trabajo[], textos: SeccionTexto[], opciones: OpcionesReporte) {
  const [{ pdf }, { QuoteDocument }] = await Promise.all([
    import("@react-pdf/renderer"),
    import("@/components/report/QuoteDocument"),
  ]);
  const { ajustes, parametros, catalogo } = useStore.getState();
  const diseno = calcularDiseno(c, parametros, catalogo);
  return pdf(<QuoteDocument c={c} ajustes={ajustes} diseno={diseno} trabajos={trabajos} textos={textos} opciones={opciones} />).toBlob();
}

export function PasoReporte({ c, update }: { c: Cotizacion; update: (p: Partial<Cotizacion>) => void }) {
  const ajustes = useStore((s) => s.ajustes);
  const parametros = useStore((s) => s.parametros);
  const catalogo = useStore((s) => s.catalogo);
  const reglas = useStore((s) => s.reglas);
  const [opciones, setOpciones] = useState<OpcionesReporte>({ anexoTecnico: false, anexoMateriales: false });
  const [url, setUrl] = useState<string | null>(null);
  const [blob, setBlob] = useState<Blob | null>(null);
  const [generando, setGenerando] = useState(true);
  const [paginas, setPaginas] = useState<string[]>([]);
  const urlRef = useRef<string | null>(null);

  const diseno = useMemo(() => calcularDiseno(c, parametros, catalogo), [c, parametros, catalogo]);
  const trabajos = useMemo(() => generarTrabajos(c, reglas, catalogo, parametros, ajustes), [c, reglas, catalogo, parametros, ajustes]);
  // Los textos se arman solos a partir del diseño; si se editan, quedan guardados en la cotización.
  const textosAuto = useMemo(() => generarTextos(c, diseno), [c, diseno]);
  const editados = (c.textos ?? []).length > 0;
  const textos = editados ? c.textos : textosAuto;
  const editarTexto = (i: number, patch: Partial<SeccionTexto>) =>
    update({ textos: textos.map((t, j) => (j === i ? { ...t, ...patch } : t)) });

  const total = trabajos.filter((t) => t.incluir && t.tipo === "incluido").reduce((s, t) => s + precioTrabajo(t), 0);
  const vars = useMemo(
    () => ({
      cliente: c.cliente.split(" ")[0] || "",
      clienteCompleto: c.cliente,
      obra: c.obra || "tu obra",
      numero: c.numero,
      total: money(c.aplicarIva ? total * (1 + ajustes.iva / 100) : total, ajustes.moneda),
      iva: c.aplicarIva ? "IVA incluido" : "más IVA",
      validez: String(ajustes.validezDias),
      empresa: ajustes.empresa.nombre,
      responsable: ajustes.empresa.responsable,
      fecha: new Date().toLocaleDateString("es-UY"),
    }),
    [c, total, ajustes],
  );
  const asuntoBase = plantilla(ajustes.asuntoMail, vars);
  const cuerpoBase = plantilla(ajustes.plantillaMail, vars);
  const [asunto, setAsunto] = useState(asuntoBase);
  const [cuerpo, setCuerpo] = useState(cuerpoBase);

  const nombreArchivo = `Presupuesto-${c.numero}${c.obra ? "-" + c.obra.replace(/[^\w\sáéíóúñÁÉÍÓÚÑ-]/g, "").trim().replace(/\s+/g, "-") : ""}.pdf`;

  const regenerar = useCallback(async () => {
    setGenerando(true);
    try {
      const b = await generarPdf(c, trabajos, textos, opciones);
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      const u = URL.createObjectURL(b);
      urlRef.current = u;
      setBlob(b);
      setUrl(u);
      setPaginas(await paginasComoImagen(b));
    } catch (e) {
      console.error(e);
      toast("No se pudo generar el PDF", "bad");
    } finally {
      setGenerando(false);
    }
  }, [c, trabajos, textos, opciones]);

  useEffect(() => {
    const id = setTimeout(regenerar, 250);
    return () => clearTimeout(id);
  }, [regenerar]);

  useEffect(() => () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
  }, []);

  const descargar = () => {
    if (!url) return;
    const a = document.createElement("a");
    a.href = url;
    a.download = nombreArchivo;
    a.click();
  };

  const file = blob ? new File([blob], nombreArchivo, { type: "application/pdf" }) : null;
  const puedeCompartir =
    typeof navigator !== "undefined" && !!file && "canShare" in navigator && navigator.canShare?.({ files: [file] });

  const compartir = async () => {
    if (!file) return;
    try {
      await navigator.share({ files: [file], title: asunto, text: cuerpo });
    } catch {
      /* cancelado */
    }
  };

  const copiar = async () => {
    await navigator.clipboard.writeText(cuerpo);
    toast("Mensaje copiado");
  };

  const abrirMail = () => {
    const href = `mailto:${encodeURIComponent(c.email)}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
    window.location.href = href;
    toast("Acordate de adjuntar el PDF descargado");
  };

  return (
    <div className="space-y-5">
    <Guia g={GUIAS.revision} />
    <Revision c={c} update={update} />
    <Card>
      <CardHeader
        icon={<PenLine className="size-[18px]" />}
        title="Textos del presupuesto"
        subtitle={editados ? "Editados a mano para esta cotización." : "Se arman solos con el diseño. Si cambiás algo, quedan fijos."}
        action={
          editados && (
            <Button size="sm" variant="ghost" icon={<RotateCcw className="size-4" />} onClick={() => update({ textos: [] })}>
              Volver a generar
            </Button>
          )
        }
      />
      <div className="space-y-4 p-5 sm:p-6">
        {textos.length === 0 && <p className="text-[14px] text-muted">Todavía no hay ambientes para calefaccionar.</p>}
        {textos.map((t, i) => (
          <details key={t.clave} className="group rounded-2xl border border-line p-4 open:bg-sand/40">
            <summary className="cursor-pointer select-none text-[14px] font-semibold">{t.titulo}</summary>
            <div className="mt-3 space-y-3">
              <Field label="Título">
                <Input value={t.titulo} onChange={(e) => editarTexto(i, { titulo: e.target.value })} />
              </Field>
              <Field label="Texto (dejá una línea en blanco entre párrafos)">
                <Textarea value={t.texto} rows={8} className="text-[14px]" onChange={(e) => editarTexto(i, { texto: e.target.value })} />
              </Field>
              <Field label="Ficha técnica (una línea por dato)">
                <Textarea
                  value={t.ficha.join("\n")}
                  rows={Math.max(2, t.ficha.length)}
                  className="text-[14px]"
                  onChange={(e) => editarTexto(i, { ficha: e.target.value.split("\n") })}
                />
              </Field>
            </div>
          </details>
        ))}
      </div>
    </Card>
    <div className="grid gap-5 lg:grid-cols-[1fr_400px] lg:items-start">
      {/* Vista previa */}
      <Card className="overflow-hidden">
        <CardHeader
          icon={<FileText className="size-[18px]" />}
          title="Vista previa del reporte"
          subtitle={nombreArchivo}
          action={generando && <Loader2 className="size-4 animate-spin text-muted" />}
        />
        <div className="flex flex-wrap gap-x-6 gap-y-2 px-5 pt-4 sm:px-6">
          <Toggle checked={opciones.anexoTecnico} onChange={(v) => setOpciones((o) => ({ ...o, anexoTecnico: v }))} label="Anexo técnico (circuitos, radiadores)" />
          <Toggle checked={opciones.anexoMateriales} onChange={(v) => setOpciones((o) => ({ ...o, anexoMateriales: v }))} label="Anexo con lista de materiales" />
        </div>
        <div className="p-4 sm:p-5">
          <div className="relative max-h-[78dvh] space-y-4 overflow-y-auto rounded-2xl bg-sand/60 p-3 sm:p-5">
            {paginas.length ? (
              paginas.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={src}
                  alt={`Página ${i + 1}`}
                  className={cx("mx-auto w-full max-w-[720px] rounded-md bg-white shadow-lift transition", generando && "opacity-60")}
                />
              ))
            ) : (
              <div className="skeleton mx-auto aspect-[1/1.414] w-full max-w-[720px] rounded-md" />
            )}
          </div>
          <Button className="mt-3 w-full md:hidden" variant="ghost" size="sm" disabled={!url} onClick={() => url && window.open(url, "_blank")}>
            Abrir el PDF en pantalla completa
          </Button>
        </div>
      </Card>

      {/* Acciones */}
      <div className="space-y-5 lg:sticky lg:top-8">
        <Card className="p-5 sm:p-6">
          <div className="grid gap-2">
            {puedeCompartir && (
              <Button variant="primary" size="lg" onClick={compartir} disabled={generando} icon={<Share2 className="size-5" />}>
                Compartir PDF
              </Button>
            )}
            <Button variant={puedeCompartir ? "secondary" : "primary"} size="lg" onClick={descargar} disabled={generando || !url} icon={<Download className="size-5" />}>
              Descargar PDF
            </Button>
          </div>
          {c.estado !== "enviada" ? (
            <button
              onClick={() => {
                update({ estado: "enviada" });
                toast("¡Listo! Cotización marcada como enviada 🔥");
              }}
              className="mx-auto mt-4 flex items-center gap-1.5 text-[13px] text-muted hover:text-ok"
            >
              <CheckCircle2 className="size-4" /> Marcar como enviada
            </button>
          ) : (
            <div className="mt-4 flex items-center justify-center gap-1.5 text-[13px] font-medium text-ok">
              <CheckCircle2 className="size-4" /> Enviada
            </div>
          )}
        </Card>

        <Card>
          <CardHeader
            icon={<Mail className="size-[18px]" />}
            title="Mensaje para el cliente"
            subtitle="Sale de la plantilla de Ajustes. Podés editarlo para este envío."
            action={
              (asunto !== asuntoBase || cuerpo !== cuerpoBase) && (
                <button
                  onClick={() => {
                    setAsunto(asuntoBase);
                    setCuerpo(cuerpoBase);
                  }}
                  className="rounded-lg p-2 text-muted hover:bg-sand"
                  title="Volver a la plantilla"
                >
                  <RotateCcw className="size-4" />
                </button>
              )
            }
          />
          <div className="space-y-3 p-5 sm:p-6">
            <Field label="Para">
              <Input type="email" value={c.email} onChange={(e) => update({ email: e.target.value })} placeholder="cliente@mail.com" />
            </Field>
            <Field label="Asunto">
              <Input value={asunto} onChange={(e) => setAsunto(e.target.value)} />
            </Field>
            <Field label="Mensaje">
              <Textarea value={cuerpo} onChange={(e) => setCuerpo(e.target.value)} rows={10} className="text-[14px]" />
            </Field>
            <div className="grid grid-cols-2 gap-2">
              <Button onClick={copiar} icon={<Copy className="size-4" />}>
                Copiar
              </Button>
              <Button onClick={abrirMail} variant="soft" icon={<Mail className="size-4" />}>
                Abrir en mail
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
    </div>
  );
}
