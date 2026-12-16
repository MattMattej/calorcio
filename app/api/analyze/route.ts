import { NextResponse } from "next/server";
import { SCHEMA_ANALISIS, promptSistema, promptUsuario } from "@/lib/prompt";
import type { Analisis, ParametrosCalculo } from "@/lib/types";

export const maxDuration = 300;

interface Body {
  paginas: { fileId: string; pagina: number; texto: string }[];
  instrucciones: string;
  directrices: string;
  parametros: ParametrosCalculo;
  catalogo: { sku: string; nombre: string }[];
  previo?: Analisis | null;
  pedido?: string;
}

interface RawAnalisis {
  resumen: string;
  escala: string;
  ambientes: {
    nombre: string;
    nivel: string;
    area_m2: number;
    perimetro_m: number;
    calefaccionar: boolean;
    tipo_piso: string;
    notas: string;
    confianza: "alta" | "media" | "baja";
  }[];
  elementos: { tipo: string; descripcion: string; cantidad: number; ubicacion: string; sku: string }[];
  advertencias: string[];
  preguntas: string[];
}

export async function POST(req: Request) {
  const key = process.env.OPENAI_API_KEY;
  if (!key) return NextResponse.json({ error: "Falta configurar OPENAI_API_KEY" }, { status: 500 });
  const model = process.env.OPENAI_MODEL || "gpt-5.5";

  const b = (await req.json()) as Body;
  if (!b.paginas?.length) return NextResponse.json({ error: "No hay hojas para analizar" }, { status: 400 });

  const content = [
    {
      type: "input_text",
      text: promptUsuario({
        instrucciones: b.instrucciones,
        paginas: b.paginas,
        catalogo: b.catalogo,
        previo: b.previo,
        pedido: b.pedido,
      }),
    },
    ...b.paginas.map((p) => ({ type: "input_image", file_id: p.fileId, detail: "high" })),
  ];

  const r = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      reasoning: { effort: "medium" },
      instructions: promptSistema(b.directrices, b.parametros),
      input: [{ role: "user", content }],
      text: {
        format: { type: "json_schema", name: "analisis_plano", strict: true, schema: SCHEMA_ANALISIS },
      },
    }),
  });

  if (!r.ok) {
    const t = await r.text();
    return NextResponse.json({ error: `Error de OpenAI (${r.status}): ${t.slice(0, 400)}` }, { status: 502 });
  }

  const j = (await r.json()) as {
    output?: { type: string; content?: { type: string; text?: string }[] }[];
    status?: string;
  };
  const texto = j.output
    ?.filter((o) => o.type === "message")
    .flatMap((o) => o.content ?? [])
    .find((c) => c.type === "output_text")?.text;

  if (!texto) {
    return NextResponse.json({ error: `La IA no devolvió resultado (estado: ${j.status ?? "?"})` }, { status: 502 });
  }

  let raw: RawAnalisis;
  try {
    raw = JSON.parse(texto);
  } catch {
    return NextResponse.json({ error: "La respuesta de la IA no se pudo leer" }, { status: 502 });
  }

  const id = () => Math.random().toString(36).slice(2, 10);
  const analisis: Analisis = {
    resumen: raw.resumen,
    escala: raw.escala,
    ambientes: raw.ambientes.map((a) => ({
      id: id(),
      nombre: a.nombre,
      nivel: a.nivel,
      area: Math.max(0, a.area_m2 || 0),
      perimetro: Math.max(0, a.perimetro_m || 0),
      calefaccionar: a.calefaccionar,
      tipoPiso: a.tipo_piso,
      notas: a.notas,
      confianza: a.confianza,
    })),
    elementos: raw.elementos.map((e) => ({ id: id(), ...e })),
    advertencias: raw.advertencias,
    preguntas: raw.preguntas,
    modelo: model,
    fecha: new Date().toISOString(),
  };
  return NextResponse.json({ analisis });
}
