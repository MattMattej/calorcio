import type { Diseno } from "./calc";
import type { CatalogItem, Cotizacion, SeccionTexto } from "./types";

// ============================================================================
//  TEXTOS DEL PRESUPUESTO — con el estilo de los presupuestos que manda la empresa.
//  Se arman a partir del diseño; después se pueden editar en el paso Revisión.
// ============================================================================

const numeros = ["cero", "un", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce"];
const enLetras = (n: number) => numeros[n] ?? String(n);
const kw = (n?: number) => (n ?? 0).toLocaleString("es-AR", { maximumFractionDigits: 1 });

function ficha(item: CatalogItem | null): string[] {
  if (!item) return [];
  const out: string[] = [];
  if (item.marca) out.push(`Marca: ${item.marca}`);
  out.push(`Modelo: ${item.nombre.replace(/^(Bomba de calor( ACS)?( monobloc| split)?|Caldera mixta de condensación|Tanque acumulador de ACS)\s*/i, "") || item.nombre}`);
  if (item.potenciaKw) out.push(`Potencia nominal de calentamiento: ${kw(item.potenciaKw)} kW`);
  if (item.litros && item.tipoEquipo !== "acs-bomba") out.push(`Capacidad: ${item.litros} L`);
  if (item.fase) out.push(`Conexión: ${item.fase === "tri" ? "trifásica 380 V" : "monofásica 220–230 V"}`);
  return out;
}

export function generarTextos(c: Cotizacion, d: Diseno): SeccionTexto[] {
  const cfg = d.config;
  const out: SeccionTexto[] = [];
  const nCol = d.colectores.filter((x) => x.sistema === "losa").length;
  const nTerm = d.termostatos.length;
  const plantasLosa = [...new Set(d.losa.map((l) => l.nivel))];
  const plantasRad = [...new Set(d.radiadores.map((r) => r.nivel))];
  const sectorizado = cfg.control === "sector";

  const termostatos = sectorizado
    ? `Se prevé la instalación de un total de ${enLetras(nTerm)} termostato${nTerm === 1 ? "" : "s"} de ambiente para regular la temperatura interior y optimizar el rendimiento energético del sistema mediante la sectorización de la calefacción: ${d.termostatos.map((t) => t.nombre.toLowerCase()).join("; ")}.`
    : `Complementariamente, se prevé la instalación de ${nTerm === 1 ? "un termostato" : `un total de ${enLetras(nTerm)} termostatos`} de ambiente para regular la temperatura interior${nTerm > 1 ? ", uno por planta" : ""}.${cfg.ofrecerSectorizacion ? " En caso de querer sectorizar por ambiente, se adjunta un extra por la sectorización total por ambientes." : ""}`;

  if (d.hayLosa) {
    const dondeLosa = d.hayRadiadores && plantasLosa.length ? ` para ${plantasLosa.join(" y ").toLowerCase()}` : "";
    out.push({
      clave: "losa",
      titulo: d.hayRadiadores ? "Sistema de calefacción" : "Sistema de calefacción por losa radiante",
      texto: [
        `Se prevé el suministro e instalación del sistema de losa radiante por agua${dondeLosa}, incluyendo todas las cañerías, accesorios y elementos necesarios para asegurar un funcionamiento eficiente, seguro y homogéneo en la climatización del ambiente. El tendido se realizará siguiendo el diseño térmico correspondiente, garantizando una correcta distribución del calor en toda la superficie.`,
        `Se instalará${nCol === 1 ? " un colector" : `n ${enLetras(nCol)} colectores`} de distribución equipado${nCol === 1 ? "" : "s"} con válvulas, purgadores y accesorios de control.${d.hayRadiadores ? "" : ` ${termostatos}`}`,
        `La losa radiante hidráulica consta de tuberías de 20 mm de PE-RT con barrera de oxígeno, a ${cfg.separacionCm} cm de separación, centradas en ${nCol === 1 ? "el colector" : "los colectores"} de distribución. Espesor requerido para la losa radiante: 8 cm + terminación de piso.`,
        cfg.espuma === "opcional"
          ? "La provisión e instalación de espuma de alta densidad con malla electrosoldada se cotiza por separado. Este componente resulta fundamental para asegurar una adecuada aislación térmica, evitando pérdidas de calor hacia el subsuelo y mejorando la eficiencia global del sistema."
          : cfg.espuma === "incluida"
            ? "Se incluye la provisión e instalación de espuma de alta densidad con malla electrosoldada, fundamental para asegurar una adecuada aislación térmica y evitar pérdidas de calor hacia el subsuelo."
            : "",
      ]
        .filter(Boolean)
        .join("\n\n"),
      ficha: [],
    });
  }

  if (d.hayRadiadores) {
    const modelo = d.modeloRadiador;
    out.push({
      clave: "radiadores",
      titulo: "Suministro e instalación de radiadores",
      texto: [
        `Suministro e instalación de ${d.metricas.radiadores} radiadores de aluminio${modelo?.marca ? ` ${modelo.marca}` : ""}${plantasRad.length && d.hayLosa ? ` en ${plantasRad.join(" y ").toLowerCase()}` : ""}, de medidas y ubicaciones a confirmar en obra, con sus respectivos accesorios para asegurar un correcto funcionamiento. ${cfg.distribucion === "colector" ? "La conexión se prevé desde colectores, con un caño de ida y uno de vuelta por radiador." : "La conexión se prevé por zócalo con una línea principal y derivaciones; en algunas secciones puntuales puede ser necesario levantar los pisos, esto se definirá en obra."}`,
        termostatos,
      ].join("\n\n"),
      ficha: modelo ? [`Modelo: ${modelo.nombre.replace(/\s*\(por sección\)/, "")}`, `Altura: ${modelo.alturaCm ? modelo.alturaCm * 10 : "—"} mm`] : [],
    });
  } else if (!d.hayLosa) {
    // sin sistema: nada
  }

  const gens = d.generadores.filter((g) => g.item);
  if (gens.length) {
    const esBomba = cfg.generador === "bomba";
    const total = gens.reduce((s, g) => s + g.cantidad, 0);
    const para = gens.length > 1 ? `, una para la losa radiante y otra para los radiadores` : "";
    out.push({
      clave: "generador",
      titulo: esBomba ? `Suministro e instalación de bomba${total > 1 ? "s" : ""} de calor` : "Suministro e instalación de caldera",
      texto: esBomba
        ? [
            `Se incluye el suministro e instalación de ${total === 1 ? "una bomba de calor y su kit hidráulico" : `${enLetras(total)} bombas de calor y sus kits hidráulicos${para}`}. La${total > 1 ? "s" : ""} unidad${total > 1 ? "es" : ""} se ubicará${total > 1 ? "n" : ""} respetando las distancias mínimas de separación indicadas por el fabricante (frente > 2,00 m; fondo > 0,50 m; laterales > 0,50 m) para garantizar una correcta ventilación. En la zona de instalación deberá preverse un desagüe adecuado para la evacuación de los condensados. La conexión hidráulica se realizará mediante cañería apta para este tipo de instalaciones, incluyendo los accesorios necesarios.`,
            "Debe dejarse previsto un espacio denominado sala de máquinas donde pueda entrar el tanque de expansión y el tablero eléctrico; se recomienda de 1 m de altura por 1 m de ancho y 40 cm de profundidad.",
          ].join("\n\n")
        : `Se incluye el suministro e instalación de ${total === 1 ? "una caldera" : `${enLetras(total)} calderas`} de condensación a gas${d.acsTipo === "caldera" ? " mixta, que produce también el agua caliente sanitaria" : ""}, con su conexión hidráulica, evacuación de gases y puesta en marcha.`,
      ficha: ficha(gens[0].item),
    });
  }

  if (cfg.control === "planta" && cfg.ofrecerSectorizacion) {
    out.push({
      clave: "sectorizacion",
      titulo: "Sectorización de calefacción por ambiente",
      texto: `En caso de implementar un sistema de sectorización por ambientes, el presente presupuesto contempla el suministro e instalación de termostatos independientes, uno por cada espacio. Esta configuración permite regular la temperatura de forma individualizada, optimizando el consumo energético y garantizando un confort térmico adaptado a las necesidades de cada zona.${cfg.generador === "bomba" ? " Se contempla además la instalación de un tanque inercial, componente esencial para garantizar el correcto funcionamiento de la bomba de calor: estabiliza la temperatura del circuito, reduce los ciclos de arranque y parada del equipo y mejora la eficiencia energética del sistema." : ""}`,
      ficha: [],
    });
  }

  if (cfg.acs && d.acsTipo && d.acsTipo !== "caldera") {
    if (d.acsTipo === "monobloc" || cfg.acsTipo === "ambas") {
      const eq = d.acsTipo === "monobloc" ? d.equipoAcs : null;
      out.push({
        clave: "acs-monobloc",
        titulo: "Agua caliente sanitaria por bomba de calor",
        texto: `Suministro e instalación de bomba de calor monobloc${eq?.marca ? ` ${eq.marca}` : ""}${eq?.litros ? ` con depósito integrado de ${eq.litros} L` : ""}. La unidad se propone ubicar en un depósito o sala con ventilación al exterior, según lo requerido por el fabricante, lo más cerca posible de los baños principales para asegurar un suministro inmediato de agua caliente.`,
        ficha: ficha(eq),
      });
    }
    if (d.acsTipo === "split" || cfg.acsTipo === "ambas") {
      const eq = d.acsTipo === "split" ? d.equipoAcs : null;
      const acu = d.acsTipo === "split" ? d.acumulador : null;
      out.push({
        clave: "acs-split",
        titulo: "Agua caliente sanitaria por bomba de calor con tanque de acumulación",
        texto: [
          `Se prevé el suministro e instalación de un tanque de acumulación${acu?.litros ? ` de ${acu.litros} litros` : ""}, el cual será conectado a la bomba de calor${eq?.potenciaKw ? ` de ${kw(eq.potenciaKw)} kW` : ""}. La unidad exterior deberá instalarse en un lugar con adecuada ventilación para garantizar su correcto funcionamiento y rendimiento óptimo. El tanque debe instalarse dentro de una sala de máquinas, sin quedar a la intemperie.`,
          cfg.acsAnillo || cfg.acsTipo === "ambas"
            ? "El sistema se conectará a un anillo sanitario, previéndose la instalación de una bomba sanitaria a la salida del tanque de agua caliente, lo cual asegurará presión y temperatura constante en todos los puntos de consumo de la vivienda."
            : "",
        ]
          .filter(Boolean)
          .join("\n\n"),
        ficha: [...ficha(eq), ...(acu ? [`Tanque acumulador: ${acu.litros} L`] : [])],
      });
    }
  }

  return out;
}

// ---------- Números en letras (para "Dólares americanos, quince mil más IVA") ----------

const UNI = ["", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve"];
const DEC = ["", "", "", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
const CEN = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos", "setecientos", "ochocientos", "novecientos"];

function hasta999(n: number): string {
  if (n === 0) return "";
  if (n === 100) return "cien";
  const c = Math.floor(n / 100);
  const r = n % 100;
  let s = CEN[c];
  if (r) {
    const t = r < 30 ? UNI[r] : `${DEC[Math.floor(r / 10)]}${r % 10 ? ` y ${UNI[r % 10]}` : ""}`;
    s = s ? `${s} ${t}` : t;
  }
  return s;
}

/** 15000 → "quince mil" · 2830 → "dos mil ochocientos treinta" · 1 → "uno" */
export function numeroALetras(n: number): string {
  n = Math.round(Math.abs(n));
  if (n === 0) return "cero";
  const millones = Math.floor(n / 1_000_000);
  const miles = Math.floor((n % 1_000_000) / 1000);
  const resto = n % 1000;
  const partes: string[] = [];
  if (millones) partes.push(millones === 1 ? "un millón" : `${hasta999(millones).replace(/uno$/, "un")} millones`);
  if (miles) partes.push(miles === 1 ? "mil" : `${hasta999(miles).replace(/veintiuno$/, "veintiún").replace(/uno$/, "un")} mil`);
  if (resto) partes.push(hasta999(resto));
  return partes.join(" ");
}

export function capitalizar(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
