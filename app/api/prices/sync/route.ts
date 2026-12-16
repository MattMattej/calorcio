import { NextResponse } from "next/server";

/**
 * Actualización automática de precios desde las webs de los distribuidores.
 *
 * TODO: cuando sepamos qué distribuidores son, implementar un "adaptador" por cada uno
 * que devuelva [{ sku, precio }]. Puede ser leyendo su web, una lista en Excel/PDF
 * o una API si la tienen. El cliente ya sabe aplicar ese formato al catálogo.
 */
type Adaptador = (url: string) => Promise<{ sku: string; precio: number }[]>;
const ADAPTADORES: Record<string, Adaptador> = {};

export async function POST(req: Request) {
  const { distribuidores } = (await req.json()) as {
    distribuidores: { id: string; nombre: string; url: string }[];
  };
  const resultados: Record<string, { sku: string; precio: number }[]> = {};
  const sinAdaptador: string[] = [];
  for (const d of distribuidores ?? []) {
    const fn = ADAPTADORES[d.id];
    if (!fn) {
      sinAdaptador.push(d.nombre);
      continue;
    }
    resultados[d.id] = await fn(d.url);
  }
  return NextResponse.json({ resultados, sinAdaptador });
}
