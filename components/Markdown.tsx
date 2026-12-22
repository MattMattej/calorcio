import type { ReactNode } from "react";

// Renderizador mínimo de markdown para el manual del procedimiento:
// títulos (#, ##, ###), listas (- y 1.), negritas (**), separadores (---) y párrafos.

export function slug(s: string) {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function inline(t: string): ReactNode[] {
  return t.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? (
      <strong key={i} className="font-semibold text-ink">
        {part.slice(2, -2)}
      </strong>
    ) : (
      part
    ),
  );
}

export function titulos(md: string) {
  return md
    .split("\n")
    .filter((l) => l.startsWith("## "))
    .map((l) => ({ texto: l.slice(3).trim(), id: slug(l.slice(3)) }));
}

export function Markdown({ md }: { md: string }) {
  const lineas = md.split(/\r?\n/);
  const out: ReactNode[] = [];
  let lista: { tipo: "ul" | "ol"; items: string[] } | null = null;
  let k = 0;

  const cerrarLista = () => {
    if (!lista) return;
    const items = lista.items.map((it, i) => <li key={i}>{inline(it)}</li>);
    out.push(
      lista.tipo === "ul" ? (
        <ul key={k++} className="my-3 list-disc space-y-1.5 pl-5 marker:text-ember-400">
          {items}
        </ul>
      ) : (
        <ol key={k++} className="my-3 list-decimal space-y-1.5 pl-5 marker:font-semibold marker:text-ember-500">
          {items}
        </ol>
      ),
    );
    lista = null;
  };

  for (const raw of lineas) {
    const l = raw.trim();
    const ul = l.match(/^- (.*)/);
    const ol = l.match(/^\d+\. (.*)/);
    if (ul || ol) {
      const tipo = ul ? "ul" : "ol";
      if (lista && lista.tipo !== tipo) cerrarLista();
      if (!lista) lista = { tipo, items: [] };
      lista.items.push((ul ?? ol)![1]);
      continue;
    }
    cerrarLista();
    if (!l) continue;
    if (l === "---") out.push(<hr key={k++} className="my-8 border-line" />);
    else if (l.startsWith("### "))
      out.push(
        <h3 key={k++} id={slug(l.slice(4))} className="mt-7 mb-2 scroll-mt-24 font-display text-[17px] font-semibold text-ink">
          {l.slice(4)}
        </h3>,
      );
    else if (l.startsWith("## "))
      out.push(
        <h2 key={k++} id={slug(l.slice(3))} className="mt-10 mb-3 scroll-mt-24 font-display text-xl font-semibold tracking-tight text-ember-700">
          {l.slice(3)}
        </h2>,
      );
    else if (l.startsWith("# "))
      out.push(
        <h1 key={k++} className="font-display text-xl leading-tight font-bold tracking-tight text-balance sm:text-3xl">
          {l.slice(2)}
        </h1>,
      );
    else
      out.push(
        <p key={k++} className="my-3">
          {inline(l)}
        </p>,
      );
  }
  cerrarLista();
  return <div className="text-[15px] leading-relaxed text-ink-soft">{out}</div>;
}
