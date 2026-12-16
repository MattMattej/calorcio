"use client";

import { useId } from "react";
import { cx } from "@/lib/util";

export function Flame({ className }: { className?: string }) {
  const id = `fl-${useId().replace(/:/g, "")}`;
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="1" x2="0.4" y2="0">
          <stop offset="0" stopColor="#cc4320" />
          <stop offset="0.55" stopColor="#ef7a50" />
          <stop offset="1" stopColor="#f2a541" />
        </linearGradient>
      </defs>
      <path
        fill={`url(#${id})`}
        d="M16.6 2.5c.9 3.6-.6 5.8-2.6 8-2 2.2-4.6 4.7-4.6 9 0 4.7 3.3 8 7.4 8 4.4 0 7.8-3.3 7.8-8.2 0-3.4-1.6-6-3.4-8 .1 1.9-.5 3.4-1.9 4.3.6-5.6-1.1-10.3-2.7-13.1Z"
      />
      <path
        fill="#fff6ee"
        opacity=".9"
        d="M16.9 16.3c.3 1.6-.4 2.6-1.3 3.6-.8.9-1.7 1.9-1.7 3.5 0 1.9 1.3 3.2 3 3.2 1.9 0 3.2-1.4 3.2-3.4 0-1.5-.8-2.7-1.7-3.6 0 .8-.3 1.4-.9 1.8.2-2.2-.3-3.9-.6-5.1Z"
      />
    </svg>
  );
}

export function Logo({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <div className={cx("flex items-center gap-2.5", className)}>
      <div className="flex size-9 items-center justify-center rounded-xl bg-white shadow-soft ring-1 ring-line">
        <Flame className="size-6" />
      </div>
      {!compact && (
        <div className="leading-none">
          <div className="font-display text-[19px] font-bold tracking-tight text-ink">calorcio</div>
          <div className="mt-0.5 text-[11px] font-medium text-muted">cotizador de calefacción</div>
        </div>
      )}
    </div>
  );
}
