import { NextResponse } from "next/server";

// Recibe UNA hoja del plano (imagen) y la sube a OpenAI Files.
// Se sube hoja por hoja para no chocar con el límite de 4,5 MB por request de Vercel.

export const maxDuration = 60;

async function subir(file: Blob, nombre: string, conVencimiento: boolean) {
  const fd = new FormData();
  fd.append("purpose", "vision");
  fd.append("file", file, nombre);
  if (conVencimiento) {
    fd.append("expires_after[anchor]", "created_at");
    fd.append("expires_after[seconds]", String(60 * 60 * 24 * 7));
  }
  return fetch("https://api.openai.com/v1/files", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: fd,
  });
}

export async function POST(req: Request) {
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ error: "Falta configurar OPENAI_API_KEY" }, { status: 500 });
  }
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof Blob)) return NextResponse.json({ error: "Falta el archivo" }, { status: 400 });
  const nombre = (form.get("nombre") as string) || "pagina.jpg";

  let r = await subir(file, nombre, true);
  if (r.status === 400) r = await subir(file, nombre, false);
  if (!r.ok) {
    const t = await r.text();
    return NextResponse.json({ error: `OpenAI rechazó la imagen: ${t.slice(0, 300)}` }, { status: 502 });
  }
  const j = (await r.json()) as { id: string };
  return NextResponse.json({ fileId: j.id });
}
