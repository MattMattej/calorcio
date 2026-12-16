import type { EstadoCotizacion } from "@/lib/types";
import { Badge } from "./ui";

const MAP: Record<EstadoCotizacion, { label: string; tone: "neutral" | "ember" | "ok" | "warn" }> = {
  borrador: { label: "Borrador", tone: "neutral" },
  analizada: { label: "Plano analizado", tone: "warn" },
  cotizada: { label: "Cotizada", tone: "ember" },
  enviada: { label: "Enviada", tone: "ok" },
};

export function EstadoBadge({ estado }: { estado: EstadoCotizacion }) {
  const m = MAP[estado];
  return (
    <Badge tone={m.tone}>
      <span className="size-1.5 rounded-full bg-current opacity-70" />
      {m.label}
    </Badge>
  );
}
