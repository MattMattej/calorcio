// Baja todos los productos y precios de las webs de los distribuidores a data/distribuidores/*.json
// Uso: npm run precios            (los dos)
//      npm run precios -- cir     (uno solo)
// Necesita Node 22.18 o más nuevo (lee el .ts directo).
import { mkdirSync, writeFileSync } from "node:fs";
import { DISTRIBUIDORES_WEB } from "../lib/distribuidores.ts";

const solo = process.argv.slice(2);
mkdirSync("data/distribuidores", { recursive: true });

for (const d of DISTRIBUIDORES_WEB) {
  if (solo.length && !solo.includes(d.id)) continue;
  const t0 = Date.now();
  const productos = await d.leer((m) => process.stdout.write(`\r${m.padEnd(90)}`));
  productos.sort((a, b) => a.categoria.localeCompare(b.categoria) || a.nombre.localeCompare(b.nombre));
  const conPrecio = productos.filter((p) => p.precio > 0).length;
  writeFileSync(
    `data/distribuidores/${d.id}.json`,
    JSON.stringify({ distribuidor: d.nombre, url: d.url, fecha: new Date().toISOString(), productos }, null, 1),
  );
  console.log(`\n${d.nombre}: ${productos.length} productos (${conPrecio} con precio) en ${((Date.now() - t0) / 1000).toFixed(0)} s`);
}
