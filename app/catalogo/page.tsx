"use client";

import { Download, Pencil, Plus, RefreshCw, Search, Store, Trash2, TrendingDown, Upload } from "lucide-react";
import { useMemo, useState } from "react";
import {
  Badge,
  Button,
  Card,
  CardHeader,
  confirmar,
  Field,
  Input,
  Modal,
  NumberInput,
  PageHeader,
  Select,
  Textarea,
  toast,
} from "@/components/ui";
import { GRUPO_LABEL, GRUPOS, precioEfectivo } from "@/lib/calc";
import { useHydrated, useStore } from "@/lib/store";
import type { CatalogItem, Distribuidor, Fase, GrupoPresupuesto, TipoEquipo } from "@/lib/types";

const TIPO_LABEL: Record<TipoEquipo, string> = {
  "": "No es un equipo",
  radiador: "Radiador",
  bomba: "Bomba de calor",
  caldera: "Caldera (solo calefacción)",
  "caldera-mixta": "Caldera mixta (calefacción + ACS)",
  colector: "Colector de losa (por vías)",
  "colector-rad": "Colector de radiadores (por vías)",
  "acs-monobloc": "Bomba de calor ACS monobloc (con tanque)",
  "acs-bomba": "Bomba de calor ACS split",
  acumulador: "Tanque acumulador de ACS",
};
import { cx, fecha, money, uid } from "@/lib/util";

function masBarato(it: CatalogItem) {
  const entradas = Object.entries(it.precios).filter(([, v]) => v > 0);
  if (!entradas.length) return null;
  return entradas.reduce((a, b) => (b[1] < a[1] ? b : a))[0];
}

export default function Catalogo() {
  const hidratado = useHydrated();
  const { catalogo, distribuidores, ajustes, set, actualizarItem, restaurarEjemplos } = useStore();
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<string>("");
  const [editando, setEditando] = useState<CatalogItem | null>(null);
  const [importar, setImportar] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const mon = ajustes.moneda;

  const categorias = useMemo(() => [...new Set(catalogo.map((c) => c.categoria))].sort(), [catalogo]);
  const lista = catalogo.filter(
    (c) =>
      (!cat || c.categoria === cat) &&
      `${c.nombre} ${c.sku} ${c.categoria}`.toLowerCase().includes(q.trim().toLowerCase()),
  );

  const setPrecio = (it: CatalogItem, dist: string, v: number) =>
    actualizarItem(it.id, { precios: { ...it.precios, [dist]: v }, actualizado: new Date().toISOString() });

  const sincronizar = async () => {
    setSincronizando(true);
    toast("Leyendo las tiendas de los distribuidores… tarda menos de un minuto", "neutral");
    try {
      const codigos: Record<string, string[]> = {};
      for (const it of catalogo) for (const [dist, cod] of Object.entries(it.codigos ?? {})) if (cod) (codigos[dist] ??= []).push(cod);
      if (!Object.keys(codigos).length) {
        toast("Ningún ítem tiene código de distribuidor cargado", "neutral");
        return;
      }
      const r = await fetch("/api/prices/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ codigos }),
      });
      if (!r.ok) throw new Error(String(r.status));
      const j = (await r.json()) as { resultados: Record<string, Record<string, number>>; errores: Record<string, string> };
      let n = 0;
      let faltan = 0;
      const ahora = new Date().toISOString();
      const nuevo = catalogo.map((it) => {
        const precios = { ...it.precios };
        let cambio = false;
        for (const [dist, cod] of Object.entries(it.codigos ?? {})) {
          const tabla = j.resultados[dist];
          if (!tabla || !cod) continue;
          const p = tabla[cod];
          if (!(p > 0)) {
            faltan++;
            continue;
          }
          const v = Math.round(p * (it.factores?.[dist] ?? 1) * 100) / 100;
          if (v !== precios[dist]) n++;
          precios[dist] = v;
          cambio = true;
        }
        return cambio ? { ...it, precios, actualizado: ahora } : it;
      });
      set({ catalogo: nuevo });
      const errs = Object.keys(j.errores ?? {}).map((id) => distribuidores.find((d) => d.id === id)?.nombre ?? id);
      toast(
        `${n ? `${n} precios cambiaron` : "Precios al día, sin cambios"}${faltan ? ` · ${faltan} códigos sin precio en la web` : ""}${errs.length ? ` · no se pudo leer: ${errs.join(", ")}` : ""}`,
        errs.length ? "bad" : undefined,
      );
    } catch {
      toast("No se pudo actualizar", "bad");
    } finally {
      setSincronizando(false);
    }
  };

  const exportar = () => {
    const cab = ["sku", "nombre", "categoria", "unidad_venta", ...distribuidores.map((d) => d.nombre), "precio_final"];
    const filas = catalogo.map((it) => [
      it.sku,
      it.nombre,
      it.categoria,
      it.unidadVenta,
      ...distribuidores.map((d) => String(it.precios[d.id] ?? "")),
      String(precioEfectivo(it)),
    ]);
    const csv = [cab, ...filas].map((f) => f.map((x) => `"${String(x).replace(/"/g, '""')}"`).join(";")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv" }));
    a.download = `catalogo-calorcio-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };

  const elegirMasBaratos = () => {
    set({
      catalogo: catalogo.map((it) => (it.fuente === "manual" ? it : { ...it, fuente: masBarato(it) ?? it.fuente })),
    });
    toast("Listo: cada ítem usa el distribuidor más barato");
  };

  const nuevoItem = (): CatalogItem => ({
    id: uid(),
    sku: "",
    nombre: "",
    categoria: categorias[0] ?? "General",
    grupo: "sistema",
    unidadBase: "u",
    unidadVenta: "u",
    contenido: 1,
    precios: Object.fromEntries(distribuidores.map((d) => [d.id, 0])),
    fuente: distribuidores[0]?.id ?? "manual",
    precioManual: null,
    descuento: 0,
    actualizado: new Date().toISOString(),
  });

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Catálogo"
        title="Materiales y precios"
        subtitle="Los precios de cada distribuidor, cuál se usa y los descuentos. Los cambios valen para las próximas cotizaciones (y al tocar “Recalcular”)."
        action={
          <>
            <Button icon={<Upload className="size-4" />} onClick={() => setImportar(true)}>
              Importar lista
            </Button>
            <Button icon={<RefreshCw className={cx("size-4", sincronizando && "animate-spin")} />} onClick={sincronizar} disabled={sincronizando}>
              Actualizar desde webs
            </Button>
            <Button variant="primary" icon={<Plus className="size-4" />} onClick={() => setEditando(nuevoItem())}>
              Nuevo ítem
            </Button>
          </>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar material o código" className="pl-10" />
        </div>
        <div className="scroll-x -mx-4 flex gap-1.5 px-4 pb-1 sm:mx-0 sm:px-0 sm:pb-0">
          {["", ...categorias].map((c) => (
            <button
              key={c || "todas"}
              onClick={() => setCat(c)}
              className={cx(
                "shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium transition",
                cat === c ? "bg-ink text-white" : "border border-line bg-white text-ink-soft hover:border-ember-200",
              )}
            >
              {c || "Todas"}
            </button>
          ))}
        </div>
      </div>

      {!hidratado ? (
        <div className="skeleton mt-4 h-96 rounded-3xl" />
      ) : (
        <Card className="mt-4 overflow-hidden">
          {/* Escritorio */}
          <div className="scroll-x hidden lg:block">
            <table className="w-full text-sm">
              <thead className="bg-cream/70">
                <tr className="text-left text-xs font-medium text-muted">
                  <th className="px-5 py-3">Material</th>
                  {distribuidores.map((d) => (
                    <th key={d.id} className="w-32 px-2 py-3 text-right">
                      {d.nombre}
                    </th>
                  ))}
                  <th className="w-48 px-2 py-3">Usar precio de</th>
                  <th className="w-24 px-2 py-3 text-right">Desc.</th>
                  <th className="w-32 px-2 py-3 text-right">Precio final</th>
                  <th className="w-20" />
                </tr>
              </thead>
              <tbody>
                {lista.map((it) => {
                  const barato = masBarato(it);
                  return (
                    <tr key={it.id} className="border-t border-line/70 align-middle transition hover:bg-cream/40">
                      <td className="px-5 py-3">
                        <div className="font-medium text-ink">{it.nombre}</div>
                        <div className="mt-0.5 text-xs text-muted">
                          {it.sku} · {it.categoria} · por {it.unidadVenta}
                        </div>
                      </td>
                      {distribuidores.map((d) => (
                        <td key={d.id} className="px-2 py-3">
                          <div className="relative">
                            <NumberInput
                              value={it.precios[d.id] ?? 0}
                              min={0}
                              prefix="$"
                              onChange={(n) => setPrecio(it, d.id, n)}
                              className={cx("[&_input]:h-9", it.fuente === d.id && "[&_input]:border-ember-300 [&_input]:bg-ember-50/40")}
                            />
                            {barato === d.id && distribuidores.length > 1 && (
                              <TrendingDown className="absolute -top-1.5 -right-1 size-3.5 rounded-full bg-ok p-0.5 text-white" />
                            )}
                          </div>
                        </td>
                      ))}
                      <td className="px-2 py-3">
                        <Select value={it.fuente} onChange={(e) => actualizarItem(it.id, { fuente: e.target.value })} className="h-9 text-sm">
                          {distribuidores.map((d) => (
                            <option key={d.id} value={d.id}>
                              {d.nombre}
                            </option>
                          ))}
                          <option value="manual">Precio a mano</option>
                        </Select>
                        {it.fuente === "manual" && (
                          <NumberInput
                            value={it.precioManual ?? 0}
                            min={0}
                            prefix="$"
                            onChange={(n) => actualizarItem(it.id, { precioManual: n })}
                            className="mt-1.5 [&_input]:h-9"
                          />
                        )}
                      </td>
                      <td className="px-2 py-3">
                        <NumberInput value={it.descuento} min={0} suffix="%" onChange={(n) => actualizarItem(it.id, { descuento: Math.min(100, n) })} className="[&_input]:h-9" />
                      </td>
                      <td className="num px-2 py-3 text-right font-semibold">{money(precioEfectivo(it), mon)}</td>
                      <td className="px-2 py-3">
                        <div className="flex justify-end">
                          <button onClick={() => setEditando(it)} className="rounded-lg p-2 text-muted hover:bg-sand hover:text-ink" aria-label="Editar">
                            <Pencil className="size-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {/* Móvil */}
          <div className="divide-y divide-line/70 lg:hidden">
            {lista.map((it) => (
              <button key={it.id} onClick={() => setEditando(it)} className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-sand/60">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-medium">{it.nombre}</div>
                  <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted">
                    <span>{it.fuente === "manual" ? "Precio a mano" : distribuidores.find((d) => d.id === it.fuente)?.nombre}</span>
                    {it.descuento > 0 && <Badge tone="ok">−{it.descuento}%</Badge>}
                    <span>· por {it.unidadVenta}</span>
                  </div>
                </div>
                <div className="num text-right font-semibold">{money(precioEfectivo(it), mon)}</div>
              </button>
            ))}
          </div>
          {lista.length === 0 && <p className="py-10 text-center text-sm text-muted">No hay ítems que coincidan.</p>}
        </Card>
      )}

      <div className="mt-4 flex flex-wrap gap-2">
        <Button size="sm" variant="ghost" icon={<TrendingDown className="size-4" />} onClick={elegirMasBaratos}>
          Usar siempre el más barato
        </Button>
        <Button size="sm" variant="ghost" icon={<Download className="size-4" />} onClick={exportar}>
          Exportar a Excel (CSV)
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => confirmar("¿Volver al catálogo de ejemplo? Se pierden los cambios del catálogo.") && restaurarEjemplos("catalogo")}
        >
          Restaurar ejemplo
        </Button>
      </div>

      <div className="mt-8">
        <Distribuidores distribuidores={distribuidores} onChange={(d) => set({ distribuidores: d })} />
      </div>

      {editando && (
        <EditarItem
          item={editando}
          esNuevo={!catalogo.some((c) => c.id === editando.id)}
          distribuidores={distribuidores}
          onClose={() => setEditando(null)}
          onSave={(it) => {
            const existe = catalogo.some((c) => c.id === it.id);
            set({ catalogo: existe ? catalogo.map((c) => (c.id === it.id ? it : c)) : [...catalogo, it] });
            setEditando(null);
            toast(existe ? "Ítem guardado" : "Ítem agregado");
          }}
          onDelete={() => {
            if (!confirmar(`¿Borrar “${editando.nombre}” del catálogo?`)) return;
            set({ catalogo: catalogo.filter((c) => c.id !== editando.id) });
            setEditando(null);
          }}
        />
      )}
      {importar && <Importar onClose={() => setImportar(false)} />}
    </div>
  );
}

function Distribuidores({ distribuidores, onChange }: { distribuidores: Distribuidor[]; onChange: (d: Distribuidor[]) => void }) {
  return (
    <Card>
      <CardHeader icon={<Store className="size-[18px]" />} title="Distribuidores" subtitle="Nombre y web de cada uno. Más adelante se conecta la actualización automática." />
      <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-6">
        {distribuidores.map((d, i) => (
          <div key={d.id} className="flex gap-2 rounded-2xl border border-line p-3">
            <div className="grid flex-1 gap-2">
              <Input value={d.nombre} onChange={(e) => onChange(distribuidores.map((x, j) => (j === i ? { ...x, nombre: e.target.value } : x)))} className="h-9 font-medium" placeholder="Nombre" />
              <Input value={d.url} onChange={(e) => onChange(distribuidores.map((x, j) => (j === i ? { ...x, url: e.target.value } : x)))} className="h-9 text-sm" placeholder="https://…" />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
}

function EditarItem({
  item,
  esNuevo,
  distribuidores,
  onClose,
  onSave,
  onDelete,
}: {
  item: CatalogItem;
  esNuevo: boolean;
  distribuidores: Distribuidor[];
  onClose: () => void;
  onSave: (it: CatalogItem) => void;
  onDelete: () => void;
}) {
  const [it, setIt] = useState(item);
  const s = (p: Partial<CatalogItem>) => setIt((x) => ({ ...x, ...p }));
  return (
    <Modal
      open
      onClose={onClose}
      title={esNuevo ? "Nuevo ítem" : "Editar ítem"}
      footer={
        <div className="flex w-full justify-between">
          {!esNuevo ? (
            <Button variant="danger" icon={<Trash2 className="size-4" />} onClick={onDelete}>
              Borrar
            </Button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose}>
              Cancelar
            </Button>
            <Button variant="primary" disabled={!it.nombre.trim()} onClick={() => onSave({ ...it, actualizado: new Date().toISOString() })}>
              Guardar
            </Button>
          </div>
        </div>
      }
    >
      <div className="grid gap-3.5">
        <Field label="Nombre">
          <Input value={it.nombre} onChange={(e) => s({ nombre: e.target.value })} autoFocus={esNuevo} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Código interno">
            <Input value={it.sku} onChange={(e) => s({ sku: e.target.value })} />
          </Field>
          <Field label="Categoría">
            <Input value={it.categoria} onChange={(e) => s({ categoria: e.target.value })} />
          </Field>
        </div>
        <Field label="Marca" hint="Sale en la ficha técnica del presupuesto">
          <Input value={it.marca ?? ""} onChange={(e) => s({ marca: e.target.value })} />
        </Field>
        <Field label="Va en el presupuesto como" hint="Categoría del presupuesto (procedimiento §8).">
          <Select value={it.grupo} onChange={(e) => s({ grupo: e.target.value as GrupoPresupuesto })}>
            {GRUPOS.map((g) => (
              <option key={g} value={g}>
                {GRUPO_LABEL[g]}
              </option>
            ))}
          </Select>
        </Field>
        <div className="rounded-2xl border border-line p-4">
          <Field label="Tipo de equipo" hint="Si es un equipo, el sistema lo puede elegir solo según el cálculo.">
            <Select value={it.tipoEquipo ?? ""} onChange={(e) => s({ tipoEquipo: e.target.value as TipoEquipo })}>
              {Object.entries(TIPO_LABEL).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </Select>
          </Field>
          {it.tipoEquipo === "radiador" && (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Field label="Potencia por sección" hint="Tabla del fabricante">
                <NumberInput value={it.wPorSeccion ?? 0} min={0} suffix="W" onChange={(n) => s({ wPorSeccion: n })} />
              </Field>
              <Field label="Altura">
                <NumberInput value={it.alturaCm ?? 0} min={0} suffix="cm" onChange={(n) => s({ alturaCm: n })} />
              </Field>
            </div>
          )}
          {(it.tipoEquipo === "bomba" || it.tipoEquipo === "caldera" || it.tipoEquipo === "caldera-mixta" || it.tipoEquipo === "acs-bomba") && (
            <div className="mt-3 grid grid-cols-2 gap-3">
              <Field label="Potencia térmica útil" hint="En las condiciones de diseño">
                <NumberInput value={it.potenciaKw ?? 0} min={0} suffix="kW" onChange={(n) => s({ potenciaKw: n })} />
              </Field>
              {it.tipoEquipo === "bomba" && (
                <Field label="Conexión eléctrica">
                  <Select value={it.fase ?? "mono"} onChange={(e) => s({ fase: e.target.value as Fase })}>
                    <option value="mono">Monofásica</option>
                    <option value="tri">Trifásica</option>
                  </Select>
                </Field>
              )}
              {it.tipoEquipo === "acs-bomba" && (
                <Field label="Para tanques de hasta" hint="Litros">
                  <NumberInput value={it.litros ?? 0} min={0} suffix="L" onChange={(n) => s({ litros: n })} />
                </Field>
              )}
            </div>
          )}
          {(it.tipoEquipo === "acumulador" || it.tipoEquipo === "acs-monobloc") && (
            <Field label="Capacidad" className="mt-3">
              <NumberInput value={it.litros ?? 0} min={0} suffix="L" onChange={(n) => s({ litros: n })} />
            </Field>
          )}
          {(it.tipoEquipo === "colector" || it.tipoEquipo === "colector-rad") && (
            <Field label="Vías (salidas)" className="mt-3">
              <NumberInput value={it.salidas ?? 0} min={0} onChange={(n) => s({ salidas: n })} />
            </Field>
          )}
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Se calcula en" hint="m, m², u">
            <Input value={it.unidadBase} onChange={(e) => s({ unidadBase: e.target.value })} />
          </Field>
          <Field label="Se compra por" hint="rollo, placa…">
            <Input value={it.unidadVenta} onChange={(e) => s({ unidadVenta: e.target.value })} />
          </Field>
          <Field label="Contenido" hint={`${it.unidadBase} por ${it.unidadVenta}`}>
            <NumberInput value={it.contenido} min={0} onChange={(n) => s({ contenido: n || 1 })} />
          </Field>
        </div>
        <div className="rounded-2xl bg-cream p-4">
          <div className="mb-2.5 text-[13px] font-medium text-ink-soft">Precio por {it.unidadVenta}</div>
          <div className="grid grid-cols-2 gap-3">
            {distribuidores.map((d) => (
              <Field key={d.id} label={d.nombre}>
                <NumberInput value={it.precios[d.id] ?? 0} min={0} prefix="$" onChange={(n) => s({ precios: { ...it.precios, [d.id]: n } })} />
              </Field>
            ))}
            {distribuidores.map((d) => (
              <Field key={`cod-${d.id}`} label={`Código en ${d.nombre}`} hint="Para actualizar el precio desde la web">
                <Input
                  value={it.codigos?.[d.id] ?? ""}
                  onChange={(e) => s({ codigos: { ...(it.codigos ?? {}), [d.id]: e.target.value.trim() } })}
                  placeholder="—"
                />
              </Field>
            ))}
            {distribuidores.map((d) => (
              <Field key={`fac-${d.id}`} label={`Multiplicador (${d.nombre})`} hint={`Artículos de la web que hacen 1 ${it.unidadVenta}`}>
                <NumberInput
                  value={it.factores?.[d.id] ?? 1}
                  min={0}
                  onChange={(n) => s({ factores: { ...(it.factores ?? {}), [d.id]: n || 1 } })}
                />
              </Field>
            ))}
            <Field label="Usar precio de">
              <Select value={it.fuente} onChange={(e) => s({ fuente: e.target.value })}>
                {distribuidores.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.nombre}
                  </option>
                ))}
                <option value="manual">Precio a mano</option>
              </Select>
            </Field>
            {it.fuente === "manual" ? (
              <Field label="Precio a mano">
                <NumberInput value={it.precioManual ?? 0} min={0} prefix="$" onChange={(n) => s({ precioManual: n })} />
              </Field>
            ) : (
              <Field label="Descuento">
                <NumberInput value={it.descuento} min={0} suffix="%" onChange={(n) => s({ descuento: Math.min(100, n) })} />
              </Field>
            )}
          </div>
          {it.fuente === "manual" && (
            <Field label="Descuento" className="mt-3">
              <NumberInput value={it.descuento} min={0} suffix="%" onChange={(n) => s({ descuento: Math.min(100, n) })} />
            </Field>
          )}
          <div className="mt-3 flex items-center justify-between border-t border-line pt-3 text-sm">
            <span className="text-muted">Precio final</span>
            <span className="num font-display text-lg font-semibold">{money(precioEfectivo(it))}</span>
          </div>
        </div>
        <Field label="Notas">
          <Textarea value={it.notas ?? ""} onChange={(e) => s({ notas: e.target.value })} rows={2} className="min-h-16" />
        </Field>
        {!esNuevo && <p className="text-xs text-muted">Última actualización de precio: {fecha(it.actualizado)}</p>}
      </div>
    </Modal>
  );
}

function parsePrecio(s: string) {
  let t = s.replace(/[^\d.,-]/g, "");
  if (t.includes(",") && t.includes(".")) t = t.lastIndexOf(",") > t.lastIndexOf(".") ? t.replace(/\./g, "").replace(",", ".") : t.replace(/,/g, "");
  else if (t.includes(",")) t = t.replace(",", ".");
  else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
  return parseFloat(t);
}

function Importar({ onClose }: { onClose: () => void }) {
  const { catalogo, distribuidores, set } = useStore();
  const [dist, setDist] = useState(distribuidores[0]?.id ?? "");
  const [texto, setTexto] = useState("");
  const [crear, setCrear] = useState(true);

  const filas = useMemo(
    () =>
      texto
        .split(/\r?\n/)
        .map((l) => l.split(/[;\t]/.test(l) ? /[;\t]/ : ",").map((x) => x.trim().replace(/^"|"$/g, "")))
        .filter((f) => f.length >= 2 && f[0] && !Number.isNaN(parsePrecio(f[1]))),
    [texto],
  );
  const existentes = filas.filter((f) => catalogo.some((c) => c.sku.toLowerCase() === f[0].toLowerCase()));
  const nuevas = filas.filter((f) => !catalogo.some((c) => c.sku.toLowerCase() === f[0].toLowerCase()) && f[2]);

  const aplicar = () => {
    const ahora = new Date().toISOString();
    let cat = catalogo.map((it) => {
      const f = filas.find((x) => x[0].toLowerCase() === it.sku.toLowerCase());
      return f ? { ...it, precios: { ...it.precios, [dist]: parsePrecio(f[1]) }, actualizado: ahora } : it;
    });
    if (crear) {
      cat = [
        ...cat,
        ...nuevas.map(
          (f): CatalogItem => ({
            id: uid(),
            sku: f[0],
            nombre: f[2],
            categoria: f[3] || "Importados",
            grupo: "complementarios",
            unidadBase: "u",
            unidadVenta: "u",
            contenido: 1,
            precios: { [dist]: parsePrecio(f[1]) },
            fuente: dist,
            precioManual: null,
            descuento: 0,
            actualizado: ahora,
          }),
        ),
      ];
    }
    set({ catalogo: cat });
    toast(`${existentes.length} precios actualizados${crear && nuevas.length ? ` · ${nuevas.length} ítems nuevos` : ""}`);
    onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title="Importar lista de precios"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button variant="primary" disabled={!filas.length} onClick={aplicar}>
            Importar {filas.length ? `${filas.length} filas` : ""}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Distribuidor">
          <Select value={dist} onChange={(e) => setDist(e.target.value)}>
            {distribuidores.map((d) => (
              <option key={d.id} value={d.id}>
                {d.nombre}
              </option>
            ))}
          </Select>
        </Field>
        <Field
          label="Pegá la lista (desde Excel o un CSV)"
          hint="Una fila por material: código ; precio ; descripción (opcional) ; categoría (opcional). Se puede copiar directo de Excel."
        >
          <Textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={8}
            className="font-mono text-[13px]"
            placeholder={"PERT-16;255000;Caño PE-RT 16 mm\nEPS-20;5100\nTERM-AMB;79500"}
          />
        </Field>
        <label className="flex items-center gap-2 text-sm">
          <input type="file" accept=".csv,.txt" className="text-xs" onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) setTexto(await f.text());
          }} />
        </label>
        {filas.length > 0 && (
          <div className="rounded-2xl bg-cream p-4 text-sm">
            <div>
              <b>{existentes.length}</b> códigos coinciden con el catálogo.
            </div>
            {nuevas.length > 0 && (
              <label className="mt-2 flex items-center gap-2">
                <input type="checkbox" checked={crear} onChange={(e) => setCrear(e.target.checked)} className="accent-ember-500" />
                Crear {nuevas.length} ítems nuevos con los códigos que no existen
              </label>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
