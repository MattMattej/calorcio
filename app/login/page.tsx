"use client";

import { ArrowRight, Lock } from "lucide-react";
import { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Flame } from "@/components/Logo";
import { Button, Input } from "@/components/ui";

function Form() {
  const [pass, setPass] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const next = useSearchParams().get("next") || "/";

  const entrar = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    const r = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: pass }),
    });
    if (r.ok) location.href = next.startsWith("/") ? next : "/";
    else {
      setError("Contraseña incorrecta");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={entrar} className="mt-8 space-y-3">
      <div className="relative">
        <Lock className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
        <Input
          type="password"
          autoFocus
          placeholder="Contraseña"
          value={pass}
          onChange={(e) => setPass(e.target.value)}
          className="h-12 pl-10"
        />
      </div>
      {error && <p className="text-sm text-bad">{error}</p>}
      <Button type="submit" variant="primary" size="lg" className="w-full" loading={loading}>
        Entrar <ArrowRight className="size-4" />
      </Button>
    </form>
  );
}

export default function Login() {
  return (
    <div className="warm-gradient flex min-h-dvh items-center justify-center px-5">
      <div className="animate-fade-up w-full max-w-sm">
        <div className="flex size-16 items-center justify-center rounded-2xl bg-white shadow-lift ring-1 ring-line">
          <Flame className="animate-flicker size-10" />
        </div>
        <h1 className="mt-6 font-display text-4xl font-bold tracking-tight">calorcio</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-muted">
          Del plano a la cotización en minutos. Ingresá para continuar.
        </p>
        <Suspense>
          <Form />
        </Suspense>
      </div>
    </div>
  );
}
