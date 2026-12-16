import { NextResponse } from "next/server";

// Sincronización opcional con Upstash Redis (Vercel > Storage > Upstash).
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const KEY = "calorcio:datos";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!URL_ || !TOKEN) return NextResponse.json({ habilitado: false, datos: null });
  const r = await fetch(`${URL_}/get/${KEY}`, {
    headers: { Authorization: `Bearer ${TOKEN}` },
    cache: "no-store",
  });
  if (!r.ok) return NextResponse.json({ error: "No se pudo leer la base" }, { status: 502 });
  const { result } = (await r.json()) as { result: string | null };
  return NextResponse.json({ habilitado: true, datos: result ? JSON.parse(result) : null });
}

export async function PUT(req: Request) {
  if (!URL_ || !TOKEN) return NextResponse.json({ error: "Sin base configurada" }, { status: 501 });
  const body = await req.text();
  const r = await fetch(`${URL_}/set/${KEY}`, {
    method: "POST",
    headers: { Authorization: `Bearer ${TOKEN}` },
    body,
  });
  if (!r.ok) return NextResponse.json({ error: "No se pudo guardar" }, { status: 502 });
  return NextResponse.json({ ok: true });
}
