"use client";

import { create } from "zustand";
import { extraerDatos, useStore, type Datos } from "./store";

type Estado = "local" | "sincronizando" | "sincronizado" | "error";

export const useSync = create<{ estado: Estado; habilitado: boolean; msg?: string }>(() => ({
  estado: "local",
  habilitado: false,
}));

let iniciado = false;
let timer: ReturnType<typeof setTimeout> | null = null;

async function subir() {
  useSync.setState({ estado: "sincronizando" });
  try {
    const r = await fetch("/api/store", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(extraerDatos(useStore.getState())),
    });
    if (!r.ok) throw new Error(await r.text());
    useSync.setState({ estado: "sincronizado", msg: undefined });
  } catch (e) {
    useSync.setState({ estado: "error", msg: String(e) });
  }
}

/** Si el servidor tiene una base configurada, baja los datos más nuevos y sube los cambios. */
export async function iniciarSync() {
  if (iniciado) return;
  iniciado = true;
  try {
    const r = await fetch("/api/store", { cache: "no-store" });
    if (!r.ok) return;
    const j = (await r.json()) as { habilitado: boolean; datos: Datos | null };
    if (!j.habilitado) return;
    useSync.setState({ habilitado: true, estado: "sincronizado" });
    const local = useStore.getState();
    if (j.datos && j.datos.updatedAt > local.updatedAt) {
      useStore.getState().reemplazar(j.datos);
    } else if (local.updatedAt > (j.datos?.updatedAt ?? 0)) {
      await subir();
    }
    useStore.subscribe((s, prev) => {
      if (s.updatedAt === prev.updatedAt) return;
      if (timer) clearTimeout(timer);
      timer = setTimeout(subir, 1200);
    });
  } catch {
    // Sin conexión o sin base: seguimos en modo local.
  }
}
