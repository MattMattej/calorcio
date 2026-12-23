import { NextResponse } from "next/server";
import { DISTRIBUIDORES_WEB } from "@/lib/distribuidores";

/**
 * Actualiza precios leyendo las tiendas web de los distribuidores
 * (Climatización Integral por su API pública de WooCommerce; CIR leyendo su tienda).
 * Recibe los códigos que interesan por distribuidor y devuelve { codigo: precio } en USD sin factor.
 * Precio 0 = "consultar" en la web: no se devuelve.
 */
export const maxDuration = 300;
export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const { codigos } = (await req.json().catch(() => ({}))) as { codigos?: Record<string, string[]> };
  const pedidos = DISTRIBUIDORES_WEB.filter((d) => !codigos || codigos[d.id]?.length);
  const resultados: Record<string, Record<string, number>> = {};
  const errores: Record<string, string> = {};
  const leidos: Record<string, number> = {};

  await Promise.all(
    pedidos.map(async (d) => {
      try {
        const productos = await d.leer();
        leidos[d.id] = productos.length;
        const quiero = codigos ? new Set(codigos[d.id]) : null;
        const out: Record<string, number> = {};
        for (const p of productos) if (p.precio > 0 && (!quiero || quiero.has(p.codigo))) out[p.codigo] = p.precio;
        resultados[d.id] = out;
      } catch (e) {
        errores[d.id] = e instanceof Error ? e.message : String(e);
      }
    }),
  );
  return NextResponse.json({ fecha: new Date().toISOString(), resultados, errores, leidos });
}
