"use client";

import { useEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { normalizarCotizacion } from "./calc";
import {
  AJUSTES,
  CATALOGO,
  CONFIG_DEFAULT,
  DISTRIBUIDORES,
  PARAMETROS,
  PENDIENTES,
  REGLAS,
} from "./defaults";
import type {
  Ajustes,
  CatalogItem,
  Cotizacion,
  Distribuidor,
  ParametrosCalculo,
  Pendiente,
  Regla,
} from "./types";
import { uid } from "./util";

export interface Datos {
  distribuidores: Distribuidor[];
  catalogo: CatalogItem[];
  reglas: Regla[];
  parametros: ParametrosCalculo;
  ajustes: Ajustes;
  pendientes: Pendiente[];
  cotizaciones: Cotizacion[];
  contador: number;
  updatedAt: number;
}

interface Acciones {
  set: (patch: Partial<Omit<Datos, "updatedAt">>) => void;
  reemplazar: (d: Datos) => void;
  nuevaCotizacion: () => string;
  duplicarCotizacion: (id: string) => string | null;
  actualizarCotizacion: (id: string, patch: Partial<Cotizacion>) => void;
  borrarCotizacion: (id: string) => void;
  actualizarItem: (id: string, patch: Partial<CatalogItem>) => void;
  restaurarEjemplos: (que: "catalogo" | "reglas" | "ajustes" | "pendientes") => void;
}

export type Store = Datos & Acciones;

export const datosIniciales = (): Datos => ({
  distribuidores: DISTRIBUIDORES,
  catalogo: CATALOGO,
  reglas: REGLAS,
  parametros: PARAMETROS,
  ajustes: AJUSTES,
  pendientes: PENDIENTES,
  cotizaciones: [],
  contador: 0,
  updatedAt: 0,
});

export function extraerDatos(s: Store | Datos): Datos {
  return {
    distribuidores: s.distribuidores,
    catalogo: s.catalogo,
    reglas: s.reglas,
    parametros: s.parametros,
    ajustes: s.ajustes,
    pendientes: s.pendientes,
    cotizaciones: s.cotizaciones,
    contador: s.contador,
    updatedAt: s.updatedAt,
  };
}

export const useStore = create<Store>()(
  persist(
    (set, get) => ({
      ...datosIniciales(),

      set: (patch) => set({ ...patch, updatedAt: Date.now() }),

      reemplazar: (d) => set({ ...d, cotizaciones: (d.cotizaciones ?? []).map(normalizarCotizacion) }),

      nuevaCotizacion: () => {
        const contador = get().contador + 1;
        const ahora = new Date().toISOString();
        const id = uid();
        const c: Cotizacion = {
          id,
          numero: `${new Date().getFullYear()}-${String(contador).padStart(3, "0")}`,
          creada: ahora,
          actualizada: ahora,
          estado: "borrador",
          cliente: "",
          email: "",
          telefono: "",
          obra: "",
          direccion: "",
          archivo: null,
          instrucciones: "",
          config: { ...CONFIG_DEFAULT },
          analisis: null,
          ubicaciones: {},
          revision: {},
          materiales: [],
          manoObra: [],
          descuentoGlobal: 0,
          aplicarIva: false,
          notas: "",
          trabajos: [],
          textos: [],
        };
        set({ cotizaciones: [c], contador, updatedAt: Date.now() });
        return id;
      },

      duplicarCotizacion: (id) => {
        const orig = get().cotizaciones.find((c) => c.id === id);
        if (!orig) return null;
        const contador = get().contador + 1;
        const ahora = new Date().toISOString();
        const nueva: Cotizacion = {
          ...structuredClone(orig),
          id: uid(),
          numero: `${new Date().getFullYear()}-${String(contador).padStart(3, "0")}`,
          creada: ahora,
          actualizada: ahora,
          estado: orig.analisis ? "analizada" : "borrador",
          obra: orig.obra ? `${orig.obra} (copia)` : "",
        };
        set({ cotizaciones: [nueva, ...get().cotizaciones], contador, updatedAt: Date.now() });
        return nueva.id;
      },

      actualizarCotizacion: (id, patch) =>
        set({
          cotizaciones: get().cotizaciones.map((c) =>
            c.id === id ? { ...c, ...patch, actualizada: new Date().toISOString() } : c,
          ),
          updatedAt: Date.now(),
        }),

      borrarCotizacion: (id) =>
        set({ cotizaciones: get().cotizaciones.filter((c) => c.id !== id), updatedAt: Date.now() }),

      actualizarItem: (id, patch) =>
        set({
          catalogo: get().catalogo.map((c) => (c.id === id ? { ...c, ...patch } : c)),
          updatedAt: Date.now(),
        }),

      restaurarEjemplos: (que) => {
        const d = datosIniciales();
        if (que === "catalogo") set({ catalogo: d.catalogo, distribuidores: d.distribuidores, updatedAt: Date.now() });
        if (que === "reglas") set({ reglas: d.reglas, parametros: d.parametros, updatedAt: Date.now() });
        if (que === "ajustes") set({ ajustes: d.ajustes, updatedAt: Date.now() });
        if (que === "pendientes") set({ pendientes: d.pendientes, updatedAt: Date.now() });
      },
    }),
    {
      name: "calorcio-v1",
      version: 3,
      // v2: procedimiento integral (losa o radiadores, generador, ACS). El catálogo, las reglas
      // y los parámetros de ejemplo se reemplazan; empresa, ajustes y la cotización se conservan.
      migrate: (viejo, version) => {
        const d = viejo as Datos;
        if (version < 3) {
          // v3: productos y precios reales de Climatización Integral y CIR, formato de presupuesto
          // de la empresa (precios por trabajo, USD + IVA). Catálogo, reglas, parámetros y ajustes
          // de ejemplo se reemplazan; la cotización se conserva y se recalcula.
          const n = datosIniciales();
          const viejoEjemplo = !d.ajustes?.empresa?.nombre || d.ajustes.empresa.nombre === "Calorcio";
          return {
            ...d,
            distribuidores: n.distribuidores,
            catalogo: n.catalogo,
            reglas: n.reglas,
            parametros: n.parametros,
            ajustes: viejoEjemplo ? n.ajustes : { ...n.ajustes, ...d.ajustes, empresa: d.ajustes.empresa },
            cotizaciones: (d.cotizaciones ?? []).map((c) => ({
              ...normalizarCotizacion(c),
              config: { ...CONFIG_DEFAULT, ...(c.config ?? {}), modeloRadiador: CONFIG_DEFAULT.modeloRadiador, generadorElegido: "" },
              materiales: [],
              trabajos: [],
              textos: [],
              aplicarIva: false,
            })),
          } as Datos;
        }
        if (version < 2) {
          const n = datosIniciales();
          return {
            ...d,
            catalogo: n.catalogo,
            reglas: n.reglas,
            parametros: n.parametros,
            ajustes: { ...n.ajustes, ...d.ajustes, directricesIA: n.ajustes.directricesIA, manoObraSugerida: n.ajustes.manoObraSugerida },
            cotizaciones: (d.cotizaciones ?? []).map((c) => ({ ...normalizarCotizacion(c), materiales: [] })),
          } as Datos;
        }
        return d;
      },
      partialize: (s) => extraerDatos(s),
    },
  ),
);

/** Hook para saber si zustand ya leyó localStorage (evita parpadeos de hidratación). */
export function useHydrated() {
  const [h, setH] = useState(false);
  useEffect(() => {
    if (useStore.persist.hasHydrated()) setH(true);
    return useStore.persist.onFinishHydration(() => setH(true));
  }, []);
  return h;
}
