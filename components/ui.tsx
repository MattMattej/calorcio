"use client";

import { Loader2, X } from "lucide-react";
import {
  forwardRef,
  useEffect,
  useState,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
} from "react";
import { create } from "zustand";
import { cx } from "@/lib/util";

// ---------- Button ----------

type Variant = "primary" | "secondary" | "ghost" | "danger" | "soft";
type Size = "sm" | "md" | "lg";

const VARIANTS: Record<Variant, string> = {
  primary:
    "ember-gradient text-white shadow-glow hover:brightness-105 active:brightness-95 disabled:shadow-none",
  secondary: "bg-white text-ink border border-line shadow-soft hover:border-ember-200 hover:bg-ember-50/40",
  ghost: "text-ink-soft hover:bg-sand hover:text-ink",
  danger: "bg-white text-bad border border-bad/20 hover:bg-bad-soft",
  soft: "bg-ember-50 text-ember-700 hover:bg-ember-100",
};
const SIZES: Record<Size, string> = {
  sm: "h-8 px-3 text-[13px] gap-1.5 rounded-lg",
  md: "h-10 px-4 text-sm gap-2 rounded-xl",
  lg: "h-12 px-5 text-[15px] gap-2 rounded-2xl",
};

export const Button = forwardRef<
  HTMLButtonElement,
  ButtonHTMLAttributes<HTMLButtonElement> & {
    variant?: Variant;
    size?: Size;
    loading?: boolean;
    icon?: ReactNode;
  }
>(function Button({ variant = "secondary", size = "md", loading, icon, className, children, disabled, ...p }, ref) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cx(
        "inline-flex items-center justify-center font-medium whitespace-nowrap transition-all duration-150 select-none",
        "disabled:opacity-50 disabled:pointer-events-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ember-400",
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...p}
    >
      {loading ? <Loader2 className="size-4 animate-spin" /> : icon}
      {children}
    </button>
  );
});

export function IconButton({
  label,
  className,
  children,
  ...p
}: ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cx(
        "inline-flex size-9 items-center justify-center rounded-xl text-muted transition hover:bg-sand hover:text-ink",
        className,
      )}
      {...p}
    >
      {children}
    </button>
  );
}

// ---------- Card ----------

export function Card({ className, children, ...p }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cx("rounded-3xl border border-line bg-white shadow-soft", className)} {...p}>
      {children}
    </div>
  );
}

export function CardHeader({
  title,
  subtitle,
  icon,
  action,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cx("flex items-start gap-3 px-5 pt-5 sm:px-6 sm:pt-6", className)}>
      {icon && (
        <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-ember-50 text-ember-600">{icon}</div>
      )}
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-[17px] font-semibold tracking-tight text-ink">{title}</h3>
        {subtitle && <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{subtitle}</p>}
      </div>
      {action}
    </div>
  );
}

// ---------- Form ----------

const inputBase =
  "w-full rounded-xl border border-line bg-white px-3.5 text-[15px] text-ink placeholder:text-muted/70 transition outline-none focus:border-ember-300 focus:ring-4 focus:ring-ember-100 disabled:bg-sand/60";

export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: ReactNode;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cx("block", className)}>
      <span className="mb-1.5 block text-[13px] font-medium text-ink-soft">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(function Input(
  { className, ...p },
  ref,
) {
  return <input ref={ref} className={cx(inputBase, "h-11", className)} {...p} />;
});

export function Textarea({ className, ...p }: React.ComponentProps<"textarea">) {
  return <textarea className={cx(inputBase, "min-h-24 py-2.5 leading-relaxed", className)} {...p} />;
}

export function Select({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cx(
        inputBase,
        "h-11 appearance-none bg-[url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%238a7a70' stroke-width='2'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")] bg-[length:16px] bg-[right_12px_center] bg-no-repeat pr-9",
        className,
      )}
      {...p}
    >
      {children}
    </select>
  );
}

/** Input numérico que acepta coma decimal y no pelea con el cursor mientras se escribe. */
export function NumberInput({
  value,
  onChange,
  className,
  suffix,
  prefix,
  min,
  ...p
}: Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "min"> & {
  value: number | null;
  onChange: (n: number) => void;
  suffix?: string;
  prefix?: string;
  min?: number;
}) {
  const fmt = (v: number | null) => (v == null || Number.isNaN(v) ? "" : String(v).replace(".", ","));
  const [txt, setTxt] = useState(fmt(value));
  const [focus, setFocus] = useState(false);
  useEffect(() => {
    if (!focus) setTxt(fmt(value));
  }, [value, focus]);
  const parse = (s: string) => {
    const n = parseFloat(s.replace(/\./g, "").replace(",", "."));
    if (Number.isNaN(n)) return 0;
    return min != null ? Math.max(min, n) : n;
  };
  // Si el usuario usa punto como decimal (ej "2.5") y no hay coma, interpretarlo como decimal.
  const parseSmart = (s: string) => {
    if (!s.includes(",") && /^\d+\.\d{1,2}$/.test(s.trim())) return parseFloat(s);
    return parse(s);
  };
  return (
    <div className={cx("relative", className)}>
      {prefix && (
        <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm text-muted">{prefix}</span>
      )}
      <input
        inputMode="decimal"
        className={cx(inputBase, "num h-11 text-right", prefix && "pl-7", suffix && "pr-11")}
        value={txt}
        onFocus={(e) => {
          setFocus(true);
          requestAnimationFrame(() => e.target.select());
        }}
        onBlur={() => {
          setFocus(false);
          const n = parseSmart(txt);
          onChange(n);
          setTxt(fmt(n));
        }}
        onChange={(e) => {
          setTxt(e.target.value);
          onChange(parseSmart(e.target.value));
        }}
        {...p}
      />
      {suffix && (
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-xs text-muted">{suffix}</span>
      )}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  className,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label?: ReactNode;
  className?: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cx("inline-flex items-center gap-2.5 text-sm text-ink-soft", className)}
    >
      <span
        className={cx(
          "relative inline-flex h-6 w-10 shrink-0 rounded-full transition-colors",
          checked ? "bg-ember-500" : "bg-line",
        )}
      >
        <span
          className={cx(
            "absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform",
            checked ? "translate-x-[18px]" : "translate-x-0.5",
          )}
        />
      </span>
      {label}
    </button>
  );
}

// ---------- Badge ----------

const TONES = {
  neutral: "bg-sand text-ink-soft",
  ember: "bg-ember-50 text-ember-700",
  ok: "bg-ok-soft text-ok",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
} as const;

export function Badge({
  tone = "neutral",
  children,
  className,
}: {
  tone?: keyof typeof TONES;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cx(
        "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11.5px] font-medium whitespace-nowrap",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

// ---------- Page header ----------

export function PageHeader({
  title,
  subtitle,
  action,
  eyebrow,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  action?: ReactNode;
  eyebrow?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        {eyebrow && <div className="mb-1.5 text-[13px] font-medium text-ember-600">{eyebrow}</div>}
        <h1 className="font-display text-[28px] leading-tight font-semibold tracking-tight text-ink sm:text-[34px]">
          {title}
        </h1>
        {subtitle && <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-muted">{subtitle}</p>}
      </div>
      {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
    </div>
  );
}

// ---------- Modal / bottom sheet ----------

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  wide?: boolean;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
      <div className="absolute inset-0 bg-ink/30 backdrop-blur-[2px]" onClick={onClose} />
      <div
        className={cx(
          "animate-pop relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-lift sm:rounded-3xl",
          wide ? "sm:max-w-3xl" : "sm:max-w-lg",
        )}
      >
        <div className="flex items-center gap-3 border-b border-line px-5 py-4">
          <h3 className="flex-1 font-display text-lg font-semibold tracking-tight">{title}</h3>
          <IconButton label="Cerrar" onClick={onClose}>
            <X className="size-5" />
          </IconButton>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-5">{children}</div>
        {footer && <div className="pb-safe flex justify-end gap-2 border-t border-line bg-cream/60 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

// ---------- Toasts ----------

interface Toast {
  id: number;
  msg: string;
  tone: "ok" | "bad" | "neutral";
}
const useToasts = create<{ items: Toast[] }>(() => ({ items: [] }));

export function toast(msg: string, tone: Toast["tone"] = "ok") {
  const id = Date.now() + Math.random();
  useToasts.setState((s) => ({ items: [...s.items, { id, msg, tone }] }));
  setTimeout(() => useToasts.setState((s) => ({ items: s.items.filter((t) => t.id !== id) })), 3800);
}

export function Toaster() {
  const items = useToasts((s) => s.items);
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-6">
      {items.map((t) => (
        <div
          key={t.id}
          className={cx(
            "animate-fade-up pointer-events-auto max-w-md rounded-2xl px-4 py-3 text-sm font-medium shadow-lift",
            t.tone === "bad" ? "bg-bad text-white" : "bg-ink text-white",
          )}
        >
          {t.msg}
        </div>
      ))}
    </div>
  );
}

// ---------- Empty state ----------

export function Empty({
  icon,
  title,
  text,
  action,
}: {
  icon: ReactNode;
  title: string;
  text?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-ember-50 text-ember-500">{icon}</div>
      <h3 className="font-display text-lg font-semibold">{title}</h3>
      {text && <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted">{text}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function confirmar(msg: string) {
  return typeof window !== "undefined" ? window.confirm(msg) : false;
}

// ---------- Segmented ----------

export function Segmented<T extends string | number>({
  value,
  onChange,
  opciones,
  className,
}: {
  value: T;
  onChange: (v: T) => void;
  opciones: { value: T; label: ReactNode; sub?: ReactNode }[];
  className?: string;
}) {
  return (
    <div className={cx("inline-flex w-full gap-1 rounded-xl bg-sand p-1", className)}>
      {opciones.map((o) => {
        const on = o.value === value;
        return (
          <button
            key={String(o.value)}
            type="button"
            onClick={() => onChange(o.value)}
            className={cx(
              "flex-1 rounded-lg px-3 py-2 text-center text-[13.5px] font-medium transition",
              on ? "bg-white text-ink shadow-soft" : "text-ink-soft hover:text-ink",
            )}
          >
            {o.label}
            {o.sub && <span className={cx("block text-[11px] font-normal", on ? "text-muted" : "text-muted/80")}>{o.sub}</span>}
          </button>
        );
      })}
    </div>
  );
}
