"use client";

import type { PDFDocumentProxy } from "pdfjs-dist";
import { create } from "zustand";
import type { Hoja } from "./pdf";

/** Lo que vive solo mientras la pestaña está abierta: el PDF y las hojas ya subidas a la IA. */
export interface SesionPlano {
  doc: PDFDocumentProxy;
  nombre: string;
  hojas: Hoja[];
  seleccion: number[];
  fileIds: Record<number, string>;
  textos: Record<number, string>;
}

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
