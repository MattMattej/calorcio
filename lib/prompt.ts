import type { Analisis, ParametrosCalculo } from "./types";

// ============================================================================
//  PROMPT DEL ANALISTA DE PLANOS
//  Acá se cargan las directrices definitivas cuando las tengamos.
//  Las directrices que se editan desde la app (sección "Directrices") se suman
//  automáticamente al final, así que lo de acá es la base fija del rol.
// ============================================================================

export function promptSistema(directrices: string, p: ParametrosCalculo) {
  return `Sos un técnico especialista en cómputo de instalaciones de calefacción (principalmente losa radiante por agua) en Argentina. Trabajás asistiendo a un instalador que cotiza obras a partir de planos de arquitectura.

Tu tarea es LEER el plano con precisión y devolver los datos geométricos para que un sistema calcule los materiales. No calcules materiales ni precios: el sistema lo hace con reglas propias.

Cómo trabajar:
1. Identificá la escala y las unidades del plano. Priorizá las superficies y cotas escritas en el plano (el texto extraído del PDF te las da con exactitud). Si no hay superficies escritas, calculalas con las cotas.
2. Listá cada ambiente por separado, con su planta/nivel, superficie en m² y perímetro en metros (perímetro interior aproximado). Si un ambiente aparece en varias hojas, no lo dupliques.
3. Marcá "calefaccionar" según las directrices y las instrucciones del usuario. Si el plano tiene zonas marcadas para cotizar, respetalas.
4. Detectá elementos relevantes de la instalación si están dibujados o indicados: colectores, caldera, termostatos, tanques/depósitos de agua, bombas, radiadores, toalleros, termotanques, etc. Si corresponde a un ítem del catálogo, poné su SKU; si no, dejá el SKU vacío.
5. Indicá tu confianza por ambiente: "alta" si la superficie está escrita en el plano, "media" si la calculaste con cotas claras, "baja" si la estimaste.
6. Escribí advertencias sobre todo lo dudoso (escala ilegible, hojas cortadas, ambientes sin cotas) y preguntas concretas para que el instalador confirme.
7. Usá números con punto decimal. Respondé en español rioplatense, claro y breve.

Parámetros de la instalación: paso de caño ${p.pasoCm} cm, máximo ${p.m2PorCircuito} m² por circuito, hasta ${p.salidasPorColector} salidas por colector.

DIRECTRICES DEL INSTALADOR (tienen prioridad):
${directrices?.trim() || "(sin directrices cargadas todavía)"}`;
}

export function promptUsuario(opts: {
  instrucciones: string;
  paginas: { pagina: number; texto: string }[];
  catalogo: { sku: string; nombre: string }[];
  previo?: Analisis | null;
  pedido?: string;
}) {
  const textos = opts.paginas
    .map((p) => `--- Texto extraído de la hoja ${p.pagina} ---\n${p.texto.slice(0, 12000) || "(la hoja no tiene texto seleccionable: es un escaneo o dibujo)"}`)
    .join("\n\n");
  const cat = opts.catalogo.map((c) => `${c.sku}: ${c.nombre}`).join("\n");

  let s = `Te adjunto ${opts.paginas.length} hoja(s) del plano como imágenes, en el mismo orden que el texto extraído.

Instrucciones del instalador para esta obra:
${opts.instrucciones?.trim() || "(ninguna: analizá todo lo que sea calefaccionable según las directrices)"}

Catálogo disponible (SKU: nombre):
${cat}

${textos}`;

  if (opts.previo && opts.pedido) {
    s += `

=== ANÁLISIS ANTERIOR (JSON) ===
${JSON.stringify(opts.previo)}

=== CORRECCIÓN PEDIDA POR EL INSTALADOR ===
${opts.pedido}

Devolvé el análisis COMPLETO corregido según el pedido (no solo los cambios).`;
  }
  return s;
}

export const SCHEMA_ANALISIS = {
  type: "object",
  additionalProperties: false,
  required: ["resumen", "escala", "ambientes", "elementos", "advertencias", "preguntas"],
  properties: {
    resumen: { type: "string", description: "2-3 oraciones describiendo la obra y lo que se va a calefaccionar." },
    escala: { type: "string", description: "Escala y unidades detectadas, o 'no detectada'." },
    ambientes: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["nombre", "nivel", "area_m2", "perimetro_m", "calefaccionar", "tipo_piso", "notas", "confianza"],
        properties: {
          nombre: { type: "string" },
          nivel: { type: "string", description: "Planta baja, planta alta, subsuelo, etc." },
          area_m2: { type: "number" },
          perimetro_m: { type: "number" },
          calefaccionar: { type: "boolean" },
          tipo_piso: { type: "string", description: "Si se indica: porcelanato, madera, cerámico, etc. Vacío si no." },
          notas: { type: "string" },
          confianza: { type: "string", enum: ["alta", "media", "baja"] },
        },
      },
    },
    elementos: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["tipo", "descripcion", "cantidad", "ubicacion", "sku"],
        properties: {
          tipo: { type: "string" },
          descripcion: { type: "string" },
          cantidad: { type: "number" },
          ubicacion: { type: "string" },
          sku: { type: "string", description: "SKU del catálogo si corresponde, o vacío." },
        },
      },
    },
    advertencias: { type: "array", items: { type: "string" } },
    preguntas: { type: "array", items: { type: "string" } },
  },
} as const;
