// Toma los precios bajados por `npm run precios` y guarda solo los que usa el catálogo base
// en lib/precios-iniciales.json (así la app arranca con precios reales sin cargar miles de productos).
import { readFileSync, writeFileSync } from "node:fs";
import { codigosBase } from "../lib/catalogo-base.ts";

const cods = codigosBase();
const out = { fecha: "", precios: {}, faltan: {} };
for (const [dist, set] of Object.entries(cods)) {
  const data = JSON.parse(readFileSync(`data/distribuidores/${dist}.json`, "utf8"));
  out.fecha = out.fecha > data.fecha ? out.fecha : data.fecha;
  const mapa = new Map(data.productos.map((p) => [p.codigo, p]));
  out.precios[dist] = {};
  out.faltan[dist] = [];
  for (const c of [...set].sort()) {
    const p = mapa.get(c);
    if (p && p.precio > 0) out.precios[dist][c] = p.precio;
    else out.faltan[dist].push(c);
  }
}
writeFileSync("lib/precios-iniciales.json", JSON.stringify(out, null, 1) + "\n");
for (const [d, f] of Object.entries(out.faltan)) {
  console.log(`${d}: ${Object.keys(out.precios[d]).length} precios${f.length ? ` · sin precio: ${f.join(", ")}` : ""}`);
}
