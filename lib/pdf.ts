"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";

let pdfjsPromise: Promise<typeof import("pdfjs-dist")> | null = null;

function pdfjs() {
  if (!pdfjsPromise) {
    pdfjsPromise = import("pdfjs-dist").then((m) => {
      m.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
      return m;
    });
  }
  return pdfjsPromise;
}

export interface Hoja {
  /** Número de hoja en toda la cotización (puede haber varios PDFs). */
  id: number;
  /** Índice del PDF en la sesión. */
  doc: number;
  /** Nombre del archivo del que viene. */
  archivo: string;
  /** Página dentro de su PDF. */
  pagina: number;
  ancho: number;
  alto: number;
  miniatura: string;
}

export async function abrirPdf(file: File) {
  const lib = await pdfjs();
  const data = new Uint8Array(await file.arrayBuffer());
  return lib.getDocument({ data }).promise;
}

async function renderizar(doc: PDFDocumentProxy, n: number, ladoMax: number) {
  const page = await doc.getPage(n);
  const base = page.getViewport({ scale: 1 });
  const scale = ladoMax / Math.max(base.width, base.height);
  const viewport = page.getViewport({ scale });
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(viewport.width);
  canvas.height = Math.round(viewport.height);
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvas, canvasContext: ctx, viewport }).promise;
  return { canvas, base };
}

export async function miniaturas(
  doc: PDFDocumentProxy,
  origen: { doc: number; archivo: string; primerId: number },
  onHoja: (h: Hoja) => void,
) {
  for (let i = 1; i <= doc.numPages; i++) {
    const { canvas, base } = await renderizar(doc, i, 520);
    onHoja({
      id: origen.primerId + i - 1,
      doc: origen.doc,
      archivo: origen.archivo,
      pagina: i,
      ancho: base.width,
      alto: base.height,
      miniatura: canvas.toDataURL("image/jpeg", 0.8),
    });
  }
}

/** Imagen grande para la IA, como JPEG. */
export async function imagenParaIA(doc: PDFDocumentProxy, n: number): Promise<Blob> {
  const { canvas } = await renderizar(doc, n, 2048);
  return new Promise((res, rej) =>
    canvas.toBlob((b) => (b ? res(b) : rej(new Error("No se pudo generar la imagen"))), "image/jpeg", 0.85),
  );
}

/** Imagen para ver en pantalla con zoom. */
export async function imagenVista(doc: PDFDocumentProxy, n: number) {
  const { canvas } = await renderizar(doc, n, 2400);
  return canvas.toDataURL("image/jpeg", 0.9);
}

/** Texto seleccionable de la hoja (cotas, nombres de ambientes, superficies). */
export async function textoDeHoja(doc: PDFDocumentProxy, n: number) {
  const page = await doc.getPage(n);
  const tc = await page.getTextContent();
  let out = "";
  for (const it of tc.items) {
    if (!("str" in it)) continue;
    out += it.str;
    out += it.hasEOL ? "\n" : " ";
  }
  return out.replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n").trim();
}

/** Renderiza todas las páginas de un PDF (ej: el reporte generado) como imágenes para la vista previa. */
export async function paginasComoImagen(blob: Blob, ancho = 1300) {
  const lib = await pdfjs();
  const doc = await lib.getDocument({ data: new Uint8Array(await blob.arrayBuffer()) }).promise;
  const out: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const { canvas } = await renderizar(doc, i, ancho * 1.42);
    out.push(canvas.toDataURL("image/jpeg", 0.88));
  }
  await doc.cleanup();
  return out;
}
