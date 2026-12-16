"use client";

import {
  BookOpenCheck,
  Cloud,
  CloudOff,
  FileText,
  ListChecks,
  LogOut,
  Package,
  RefreshCw,
  Settings2,
  SlidersHorizontal,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { useStore } from "@/lib/store";
import { iniciarSync, useSync } from "@/lib/sync";
import { cx } from "@/lib/util";
import { Logo } from "./Logo";
import { Toaster } from "./ui";

const NAV = [
  { href: "/", label: "Cotizaciones", short: "Cotizar", icon: FileText },
  { href: "/catalogo", label: "Catálogo y precios", short: "Precios", icon: Package },
  { href: "/directrices", label: "Directrices de cálculo", short: "Cálculo", icon: SlidersHorizontal },
  { href: "/ajustes", label: "Empresa y reporte", short: "Ajustes", icon: Settings2 },
  { href: "/pendientes", label: "Pendientes", short: "Pendientes", icon: ListChecks },
];

function activo(path: string, href: string) {
  return href === "/" ? path === "/" || path.startsWith("/cotizaciones") : path.startsWith(href);
}

function SyncBadge() {
  const { estado, habilitado } = useSync();
  if (!habilitado)
    return (
      <div className="flex items-center gap-2 text-xs text-muted" title="Los datos se guardan en este dispositivo">
        <CloudOff className="size-3.5" /> Guardado en este dispositivo
      </div>
    );
  return (
    <div className="flex items-center gap-2 text-xs text-muted">
      {estado === "sincronizando" ? (
        <RefreshCw className="size-3.5 animate-spin" />
      ) : (
        <Cloud className={cx("size-3.5", estado === "error" ? "text-bad" : "text-ok")} />
      )}
      {estado === "error" ? "Error al sincronizar" : estado === "sincronizando" ? "Sincronizando…" : "Sincronizado"}
    </div>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const pendientes = useStore((s) => s.pendientes.filter((p) => !p.hecho).length);

  useEffect(() => {
    if (path !== "/login") iniciarSync();
  }, [path]);

  if (path === "/login") return <>{children}</>;

  const salir = async () => {
    await fetch("/api/auth", { method: "DELETE" });
    location.href = "/login";
  };

  return (
    <div className="min-h-dvh lg:flex">
      {/* Sidebar escritorio */}
      <aside className="sticky top-0 hidden h-dvh w-[264px] shrink-0 flex-col border-r border-line bg-white/60 px-4 py-6 backdrop-blur lg:flex">
        <Link href="/" className="px-2">
          <Logo />
        </Link>
        <nav className="mt-9 flex flex-col gap-1">
          {NAV.map((n) => {
            const on = activo(path, n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cx(
                  "group flex items-center gap-3 rounded-xl px-3 py-2.5 text-[14px] font-medium transition",
                  on ? "bg-ember-50 text-ember-700" : "text-ink-soft hover:bg-sand hover:text-ink",
                )}
              >
                <n.icon className={cx("size-[18px]", on ? "text-ember-500" : "text-muted group-hover:text-ink-soft")} />
                <span className="flex-1">{n.label}</span>
                {n.href === "/pendientes" && pendientes > 0 && (
                  <span className="rounded-full bg-ember-500 px-1.5 py-px text-[11px] font-semibold text-white">{pendientes}</span>
                )}
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto space-y-3 px-2">
          <div className="rounded-2xl warm-gradient border border-ember-100 p-4">
            <BookOpenCheck className="size-5 text-ember-500" />
            <p className="mt-2 text-[13px] leading-snug text-ink-soft">
              Subí un plano, revisá lo que midió la IA y en minutos tenés la cotización lista para mandar.
            </p>
          </div>
          <SyncBadge />
          <button onClick={salir} className="flex items-center gap-2 text-xs text-muted hover:text-ink">
            <LogOut className="size-3.5" /> Cerrar sesión
          </button>
        </div>
      </aside>

      {/* Header móvil */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line/70 bg-cream/85 px-4 py-3 backdrop-blur-md lg:hidden">
        <Link href="/">
          <Logo />
        </Link>
        <SyncBadgeMobile />
      </header>

      <main className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-6xl px-4 pt-6 pb-32 sm:px-6 lg:px-10 lg:pt-10 lg:pb-16">{children}</div>
      </main>

      {/* Barra inferior móvil */}
      <nav
        className={cx(
          "pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/90 backdrop-blur-md lg:hidden",
          path.startsWith("/cotizaciones/") && "hidden",
        )}
      >
        <div className="grid grid-cols-5">
          {NAV.map((n) => {
            const on = activo(path, n.href);
            return (
              <Link
                key={n.href}
                href={n.href}
                className={cx(
                  "relative flex flex-col items-center gap-1 pt-2.5 pb-2 text-[10.5px] font-medium transition",
                  on ? "text-ember-600" : "text-muted",
                )}
              >
                {on && <span className="absolute top-0 h-0.5 w-8 rounded-full bg-ember-500" />}
                <span className="relative">
                  <n.icon className="size-[22px]" strokeWidth={on ? 2.2 : 1.8} />
                  {n.href === "/pendientes" && pendientes > 0 && (
                    <span className="absolute -top-1 -right-2 rounded-full bg-ember-500 px-1 text-[9px] font-bold text-white">
                      {pendientes}
                    </span>
                  )}
                </span>
                {n.short}
              </Link>
            );
          })}
        </div>
      </nav>
      <Toaster />
    </div>
  );
}

function SyncBadgeMobile() {
  const { estado, habilitado } = useSync();
  if (!habilitado) return null;
  return estado === "sincronizando" ? (
    <RefreshCw className="size-4 animate-spin text-muted" />
  ) : (
    <Cloud className={cx("size-4", estado === "error" ? "text-bad" : "text-ok")} />
  );
}
