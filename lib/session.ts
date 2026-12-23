"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";
import { create } from "zustand";
import type { Hoja } from "./pdf";

/**
 * Lo que vive solo mientras la pestaña está abierta: los PDFs y las hojas ya subidas a la IA.
 * Una obra puede venir en varios PDFs (ej: planta baja y planta alta por separado):
 * las hojas se numeran de corrido (`Hoja.id`) y la selección usa esos números.
 */
export interface SesionPlano {
  docs: { doc: PDFDocumentProxy; nombre: string; paginas: number }[];
  hojas: Hoja[];
  seleccion: number[];
  fileIds: Record<number, string>;
  textos: Record<number, string>;
}

export const totalPaginas = (p: SesionPlano) => p.docs.reduce((s, d) => s + d.paginas, 0);

export const useSesion = create<{
  planos: Record<string, SesionPlano | undefined>;
  setPlano: (id: string, p: SesionPlano | undefined) => void;
  patchPlano: (id: string, patch: Partial<SesionPlano>) => void;
}>((set, get) => ({
  planos: {},
  setPlano: (id, p) => set({ planos: { ...get().planos, [id]: p } }),
  patchPlano: (id, patch) => {
    const actual = get().planos[id];
    if (!actual) return;
    set({ planos: { ...get().planos, [id]: { ...actual, ...patch } } });
  },
}));
