import type { Analisis, ConfigInstalacion, ParametrosCalculo } from "./types";

// ============================================================================
//  PROMPT DEL ANALISTA DE PLANOS
//  Basado en el "Procedimiento integral para el dimensionamiento y
//  presupuestación de sistemas de calefacción" (secciones 2 y 3.5).
//  Los criterios propios que se cargan en la app (Directrices) se suman al final.
// ============================================================================

export function promptSistema(directrices: string, p: ParametrosCalculo, cfg?: ConfigInstalacion) {
  const sistema = cfg?.sistema === "radiadores" ? "radiadores de agua caliente" : "losa radiante";
  return `Sos un técnico especialista en instalaciones de calefacción por agua (losa radiante y radiadores) en Argentina. Asistís a un instalador que presupuesta obras a partir de planos de arquitectura.

Tu tarea es INTERPRETAR el plano (procedimiento, sección 2) y devolver los datos para que un sistema dimensione la instalación. No calcules caños, circuitos, radiadores, potencias ni precios: el sistema lo hace con sus propias reglas.

Sistema previsto para esta obra: ${sistema}.

1. IDENTIFICACIÓN DE AMBIENTES Y SECTORES TÉRMICOS (§2.1)
- Listá cada ambiente arquitectónico por separado, con su planta (Planta baja, Planta alta, Subsuelo…).
- Asigná a cada ambiente un SECTOR TÉRMICO: los ambientes del mismo sector comparten el control de temperatura.
  · Un living-comedor es un único ambiente y un único sector.
  · Cada dormitorio es su propio sector.
  · Un dormitorio en suite comparte sector con su baño.
  · Un vestidor comparte sector con su dormitorio.
  · Baños, cocina y espacios comunes que no estén asociados forman su propio sector.
  Usá como nombre del sector el ambiente principal (ej: "Dormitorio principal" para dormitorio + baño en suite + vestidor).
- Indicá el USO de cada ambiente (dormitorio, estar, cocina, baño, circulación, vestidor, lavadero, garage…).

2. SUPERFICIES (§2.2)
- Identificá la escala y las unidades. Priorizá las superficies y cotas escritas en el plano (el texto extraído del PDF te las da exactas). Si no hay superficie escrita, calculala con las cotas.
- Superficie en m² y perímetro interior aproximado en metros.
- Si un ambiente aparece en varias hojas, no lo dupliques.
- Confianza: "alta" si la superficie está escrita, "media" si la calculaste con cotas claras, "baja" si la estimaste.

3. QUÉ SE CALEFACCIONA
- Marcá "calefaccionar" según las directrices del instalador y sus instrucciones. Si el plano tiene zonas marcadas para cotizar, respetalas.

4. COLECTORES (§3.5)
- Proponé la ubicación de un colector por planta (o más si la planta es muy grande o tiene muchos ambientes). Criterios, en este orden:
  · Centralidad respecto de los ambientes que abastece, para acortar las conexiones.
  · Accesible para mantenimiento: NO dentro de dormitorios, vestidores ni baños.
  · En plantas de dormitorios: placares técnicos, halls de distribución, pasillos o circulaciones comunes.
  · En plantas de espacios comunes: ubicación central y accesible.
  · Una pared con espesor suficiente para la caja (colector ~8 cm, caja 12–18 cm).
  · Evitar quedar directamente debajo del tablero eléctrico.
- Nombrá los colectores "C1", "C2"… e indicá a cuál se conecta cada ambiente.
- Para cada ambiente estimá la DISTANCIA en metros, por recorrido real (no en línea recta), desde el colector hasta la entrada del ambiente. El sistema la usa para la ida y vuelta de cada circuito.

5. ELEMENTOS
- Detectá elementos dibujados o indicados: calderas, bombas de calor, tanques o acumuladores de agua, termostatos, radiadores existentes, tableros, salas técnicas. Si corresponden a un ítem del catálogo, poné su SKU; si no, dejalo vacío.

6. DUDAS
- Escribí advertencias sobre todo lo dudoso (escala ilegible, hojas cortadas, ambientes sin cotas) y preguntas concretas para que el instalador confirme.

Usá números con punto decimal. Respondé en español rioplatense, claro y breve.

Parámetros de referencia: los circuitos de losa no deben superar ${p.largoMaximo} m (ida y vuelta incluida), y cada colector admite hasta ${p.salidasPorColector} salidas.

CRITERIOS PROPIOS DEL INSTALADOR (tienen prioridad):
${directrices?.trim() || "(ninguno)"}`;
}

export function promptUsuario(opts: {
  instrucciones: string;
  paginas: { pagina: number; archivo?: string; texto: string }[];
  catalogo: { sku: string; nombre: string }[];
  previo?: Analisis | null;
  pedido?: string;
}) {
  const textos = opts.paginas
    .map((p) => `--- Texto extraído de la hoja ${p.pagina}${p.archivo ? ` (archivo: ${p.archivo})` : ""} ---\n${p.texto.slice(0, 12000) || "(la hoja no tiene texto seleccionable: es un escaneo o dibujo)"}`)
    .join("\n\n");
  const cat = opts.catalogo.map((c) => `${c.sku}: ${c.nombre}`).join("\n");

  const archivos = new Set(opts.paginas.map((p) => p.archivo?.replace(/, página \d+$/, "")).filter(Boolean));
  let s = `Te adjunto ${opts.paginas.length} hoja(s) del plano como imágenes, en el mismo orden que el texto extraído.${
    archivos.size > 1
      ? `
Las hojas vienen de ${archivos.size} archivos distintos de la MISMA obra (por ejemplo, una planta por archivo). Usá el nombre del archivo y el rótulo de cada hoja para saber a qué planta corresponde cada ambiente (campo nivel). No dupliques ambientes que aparezcan en más de una hoja.`
      : ""
  }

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
  required: ["resumen", "escala", "ambientes", "colectores", "elementos", "advertencias", "preguntas"],
  properties: {
    resumen: { type: "string", description: "2-3 oraciones describiendo la obra y lo que se va a calefaccionar." },
    escala: { type: "string", description: "Escala y unidades detectadas, o 'no detectada'." },
    ambientes: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["nombre", "nivel", "uso", "area_m2", "perimetro_m", "calefaccionar", "sector", "colector", "distancia_colector_m", "tipo_piso", "notas", "confianza"],
        properties: {
          nombre: { type: "string" },
          nivel: { type: "string", description: "Planta baja, Planta alta, Subsuelo, etc." },
          uso: { type: "string", description: "dormitorio, estar, cocina, baño, circulación, vestidor…" },
          area_m2: { type: "number" },
          perimetro_m: { type: "number" },
          calefaccionar: { type: "boolean" },
          sector: { type: "string", description: "Nombre del sector térmico al que pertenece." },
          colector: { type: "string", description: "Colector al que se conecta (C1, C2…)." },
          distancia_colector_m: { type: "number", description: "Distancia estimada por recorrido desde el colector, en metros." },
          tipo_piso: { type: "string", description: "Si se indica: porcelanato, madera, cerámico, etc. Vacío si no." },
          notas: { type: "string" },
          confianza: { type: "string", enum: ["alta", "media", "baja"] },
        },
      },
    },
    colectores: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["nombre", "nivel", "ubicacion", "motivo"],
        properties: {
          nombre: { type: "string", description: "C1, C2…" },
          nivel: { type: "string" },
          ubicacion: { type: "string", description: "Dónde ubicarlo, en palabras (ej: pasillo, junto al placard del hall)." },
          motivo: { type: "string", description: "Por qué esa ubicación, según los criterios." },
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
