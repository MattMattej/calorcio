import { readFileSync } from "node:fs";
import { join } from "node:path";
import { Markdown, titulos } from "@/components/Markdown";

// El manual se lee de content/procedimiento.md. Para actualizarlo, reemplazar ese archivo.
export const dynamic = "force-static";

export default function Procedimiento() {
  const md = readFileSync(join(process.cwd(), "content", "procedimiento.md"), "utf8");
  const indice = titulos(md);
  return (
    <div className="animate-fade-up">
      <div className="mb-6">
        <div className="mb-1.5 text-[13px] font-medium text-ember-600">Manual de trabajo</div>
        <p className="max-w-2xl text-[15px] leading-relaxed text-muted">
          El método completo para pasar del plano al presupuesto. Cada paso de la cotización enlaza a la sección que le corresponde.
        </p>
      </div>
      <div className="grid gap-8 lg:grid-cols-[220px_1fr]">
        <nav className="hidden lg:block">
          <div className="sticky top-8 space-y-0.5">
            <div className="mb-2 text-xs font-semibold tracking-wide text-muted uppercase">Contenido</div>
            {indice.map((t) => (
              <a key={t.id} href={`#${t.id}`} className="block rounded-lg px-2 py-1.5 text-[13px] leading-snug text-ink-soft hover:bg-sand hover:text-ink">
                {t.texto.replace(/^\d+\.\s*/, (m) => m).toLowerCase().replace(/^./, (c) => c.toUpperCase())}
              </a>
            ))}
          </div>
        </nav>
        <article className="max-w-3xl rounded-3xl border border-line bg-white p-6 shadow-soft sm:p-10">
          <Markdown md={md} />
        </article>
      </div>
    </div>
  );
}
