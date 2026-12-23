"use client";

import { imagenParaIA, textoDeHoja } from "./pdf";
import { useSesion } from "./session";
import { useStore } from "./store";
import type { Analisis } from "./types";

export type Progreso = { etapa: "preparando" | "subiendo" | "analizando"; actual?: number; total?: number };

async function leerError(r: Response) {
  try {
    const j = await r.json();
    return j.error || `Error ${r.status}`;
  } catch {
    return `Error ${r.status}`;
  }
}

/** Sube las hojas seleccionadas (si hace falta) y le pide el análisis a la IA. */
export async function analizarPlano(
  cotizacionId: string,
  opts: { instrucciones: string; previo?: Analisis | null; pedido?: string },
  onProgreso: (p: Progreso) => void,
): Promise<Analisis> {
  const ses = useSesion.getState().planos[cotizacionId];
  if (!ses) throw new Error("Volvé a cargar el PDF del plano para analizarlo.");
  if (!ses.seleccion.length) throw new Error("Elegí al menos una hoja del plano.");

  const fileIds = { ...ses.fileIds };
  const textos = { ...ses.textos };
  const faltan = ses.seleccion.filter((n) => !fileIds[n]);

  for (let i = 0; i < faltan.length; i++) {
    const n = faltan[i];
    const hoja = ses.hojas.find((h) => h.id === n);
    const doc = hoja ? ses.docs[hoja.doc]?.doc : undefined;
    if (!hoja || !doc) throw new Error("Volvé a cargar los PDF del plano para analizarlos.");
    onProgreso({ etapa: "preparando", actual: i + 1, total: faltan.length });
    const [img, txt] = await Promise.all([imagenParaIA(doc, hoja.pagina), textoDeHoja(doc, hoja.pagina)]);
    textos[n] = txt;
    onProgreso({ etapa: "subiendo", actual: i + 1, total: faltan.length });
    const fd = new FormData();
    fd.append("file", img, `hoja-${n}.jpg`);
    fd.append("nombre", `hoja-${n}.jpg`);
    const r = await fetch("/api/upload", { method: "POST", body: fd });
    if (!r.ok) throw new Error(await leerError(r));
    fileIds[n] = (await r.json()).fileId;
    useSesion.getState().patchPlano(cotizacionId, { fileIds: { ...fileIds }, textos: { ...textos } });
  }

  onProgreso({ etapa: "analizando" });
  const { ajustes, parametros, catalogo } = useStore.getState();
  const r = await fetch("/api/analyze", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      paginas: ses.seleccion.map((n) => {
        const h = ses.hojas.find((x) => x.id === n);
        return { fileId: fileIds[n], pagina: n, archivo: h ? `${h.archivo}${ses.docs[h.doc]?.paginas > 1 ? `, página ${h.pagina}` : ""}` : "", texto: textos[n] ?? "" };
      }),
      instrucciones: opts.instrucciones,
      directrices: ajustes.directricesIA,
      parametros,
      config: useStore.getState().cotizaciones.find((c) => c.id === cotizacionId)?.config,
      catalogo: catalogo.map((c) => ({ sku: c.sku, nombre: c.nombre })),
      previo: opts.previo,
      pedido: opts.pedido,
    }),
  });
  if (!r.ok) throw new Error(await leerError(r));
  return (await r.json()).analisis as Analisis;
}
