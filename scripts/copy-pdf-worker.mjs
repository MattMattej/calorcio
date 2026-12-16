// Copia el worker de pdf.js a /public para que el navegador lo pueda cargar.
import { copyFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = join(root, "node_modules", "pdfjs-dist", "build", "pdf.worker.min.mjs");
const dest = join(root, "public", "pdf.worker.min.mjs");
if (existsSync(src)) {
  mkdirSync(join(root, "public"), { recursive: true });
  copyFileSync(src, dest);
  console.log("pdf.worker copiado a /public");
} else {
  console.warn("No se encontró pdf.worker.min.mjs; ¿se instaló pdfjs-dist?");
}
