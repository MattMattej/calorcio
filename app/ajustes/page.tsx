"use client";

import { Building2, Database, Download, FileSignature, HardHat, Mail, Plus, Trash2, Upload } from "lucide-react";
import { useRef } from "react";
import {
  Button,
  Card,
  CardHeader,
  confirmar,
  Field,
  Input,
  NumberInput,
  PageHeader,
  Select,
  Textarea,
  toast,
} from "@/components/ui";
import { extraerDatos, useHydrated, useStore, type Datos } from "@/lib/store";
import type { Ajustes, Empresa } from "@/lib/types";

const VARIABLES = ["cliente", "clienteCompleto", "obra", "numero", "total", "iva", "validez", "empresa", "responsable", "fecha"];

export default function AjustesPage() {
  const hidratado = useHydrated();
  const { ajustes, set, reemplazar } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const cuerpoRef = useRef<HTMLTextAreaElement>(null);

  if (!hidratado) return <div className="skeleton h-96 rounded-3xl" />;

  const a = (p: Partial<Ajustes>) => set({ ajustes: { ...ajustes, ...p } });
  const e = (p: Partial<Empresa>) => a({ empresa: { ...ajustes.empresa, ...p } });

  const insertarVariable = (v: string) => {
    const el = cuerpoRef.current;
    const tag = `{{${v}}}`;
    if (!el) return a({ plantillaMail: ajustes.plantillaMail + tag });
    const { selectionStart: s, selectionEnd: f } = el;
    const nuevo = ajustes.plantillaMail.slice(0, s) + tag + ajustes.plantillaMail.slice(f);
    a({ plantillaMail: nuevo });
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(s + tag.length, s + tag.length);
    });
  };

  const exportar = () => {
    const datos = extraerDatos(useStore.getState());
    const blob = new Blob([JSON.stringify(datos, null, 2)], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `calorcio-respaldo-${new Date().toISOString().slice(0, 10)}.json`;
    link.click();
  };

  const importar = async (f: File) => {
    try {
      const d = JSON.parse(await f.text()) as Datos;
      if (!d.catalogo || !d.ajustes) throw new Error();
      if (!confirmar("Esto reemplaza TODOS los datos de este dispositivo por los del respaldo. ¿Seguir?")) return;
      reemplazar({ ...d, updatedAt: Date.now() });
      toast("Respaldo restaurado");
    } catch {
      toast("El archivo no es un respaldo válido", "bad");
    }
  };

  return (
    <div className="animate-fade-up">
      <PageHeader eyebrow="Ajustes" title="Empresa y reporte" subtitle="Los datos que aparecen en la cotización, el texto del mail y las condiciones comerciales." />

      <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
        <div className="space-y-5">
          <Card>
            <CardHeader icon={<Building2 className="size-[18px]" />} title="Datos de la empresa" />
            <div className="grid gap-3.5 p-5 sm:grid-cols-2 sm:p-6">
              <Field label="Nombre comercial">
                <Input value={ajustes.empresa.nombre} onChange={(ev) => e({ nombre: ev.target.value })} />
              </Field>
              <Field label="Responsable" hint="Firma el presupuesto y los mails">
                <Input value={ajustes.empresa.responsable} onChange={(ev) => e({ responsable: ev.target.value })} />
              </Field>
              <Field label="Razón social">
                <Input value={ajustes.empresa.razonSocial} onChange={(ev) => e({ razonSocial: ev.target.value })} />
              </Field>
              <Field label="RUT">
                <Input value={ajustes.empresa.cuit} onChange={(ev) => e({ cuit: ev.target.value })} />
              </Field>
              <Field label="Teléfono">
                <Input value={ajustes.empresa.telefono} onChange={(ev) => e({ telefono: ev.target.value })} />
              </Field>
              <Field label="Email">
                <Input value={ajustes.empresa.email} onChange={(ev) => e({ email: ev.target.value })} />
              </Field>
              <Field label="Web">
                <Input value={ajustes.empresa.web} onChange={(ev) => e({ web: ev.target.value })} />
              </Field>
              <Field label="Dirección">
                <Input value={ajustes.empresa.direccion} onChange={(ev) => e({ direccion: ev.target.value })} />
              </Field>
              <Field label="Ciudad" hint="Para la fecha del presupuesto">
                <Input value={ajustes.ciudad} onChange={(ev) => a({ ciudad: ev.target.value })} />
              </Field>
              <Field label="Renglones del membrete (uno por línea)" className="sm:col-span-2">
                <Textarea value={ajustes.encabezado} onChange={(ev) => a({ encabezado: ev.target.value })} rows={3} />
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader icon={<FileSignature className="size-[18px]" />} title="Condiciones comerciales" />
            <div className="grid gap-3.5 p-5 sm:p-6">
              <div className="grid grid-cols-3 gap-3">
                <Field label="Moneda">
                  <Select value={ajustes.moneda} onChange={(ev) => a({ moneda: ev.target.value })}>
                    <option value="USD">Dólares</option>
                    <option value="UYU">Pesos uruguayos</option>
                  </Select>
                </Field>
                <Field label="IVA">
                  <NumberInput value={ajustes.iva} min={0} onChange={(n) => a({ iva: n })} suffix="%" />
                </Field>
                <Field label="Validez">
                  <NumberInput value={ajustes.validezDias} min={1} onChange={(n) => a({ validezDias: n })} suffix="días" />
                </Field>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Margen sobre materiales" hint="Para el precio sugerido de cada trabajo">
                  <NumberInput value={ajustes.margen} min={0} onChange={(n) => a({ margen: n })} suffix="%" />
                </Field>
                <Field label="Redondear precios a">
                  <NumberInput value={ajustes.redondeo} min={1} onChange={(n) => a({ redondeo: n })} suffix={ajustes.moneda} />
                </Field>
              </div>
              <Field label="Condiciones de pago">
                <Input value={ajustes.condicionesPago} onChange={(ev) => a({ condicionesPago: ev.target.value })} />
              </Field>
              <Field label="Notas al presupuesto (una por línea; empezá con - para un sub-ítem)">
                <Textarea value={ajustes.condiciones} onChange={(ev) => a({ condiciones: ev.target.value })} rows={10} />
              </Field>
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card>
            <CardHeader icon={<Mail className="size-[18px]" />} title="Plantilla del mail" subtitle="Tocá una variable para insertarla donde está el cursor." />
            <div className="grid gap-3.5 p-5 sm:p-6">
              <Field label="Asunto">
                <Input value={ajustes.asuntoMail} onChange={(ev) => a({ asuntoMail: ev.target.value })} />
              </Field>
              <Field label="Mensaje">
                <Textarea ref={cuerpoRef} value={ajustes.plantillaMail} onChange={(ev) => a({ plantillaMail: ev.target.value })} rows={11} className="text-[14px]" />
              </Field>
              <div className="flex flex-wrap gap-1.5">
                {VARIABLES.map((v) => (
                  <button key={v} onClick={() => insertarVariable(v)} className="rounded-lg bg-ember-50 px-2 py-1 font-mono text-[11.5px] text-ember-700 hover:bg-ember-100">
                    {`{{${v}}}`}
                  </button>
                ))}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader
              icon={<HardHat className="size-[18px]" />}
              title="Mano de obra sugerida"
              subtitle="Aparecen como atajos al cotizar. Si la unidad es m², la cantidad se completa sola con los m² de la obra."
              action={
                <Button size="sm" variant="soft" icon={<Plus className="size-4" />} onClick={() => a({ manoObraSugerida: [...ajustes.manoObraSugerida, { descripcion: "", unidad: "gl", precioUnitario: 0 }] })}>
                  <span className="hidden sm:inline">Agregar</span>
                </Button>
              }
            />
            <div className="space-y-2 p-4 sm:p-5">
              {ajustes.manoObraSugerida.map((m, i) => {
                const upd = (p: Partial<typeof m>) => a({ manoObraSugerida: ajustes.manoObraSugerida.map((x, j) => (j === i ? { ...x, ...p } : x)) });
                return (
                  <div key={i} className="grid grid-cols-[1fr_64px_120px_auto] items-center gap-2">
                    <Input value={m.descripcion} onChange={(ev) => upd({ descripcion: ev.target.value })} className="h-10" placeholder="Descripción" />
                    <Input value={m.unidad} onChange={(ev) => upd({ unidad: ev.target.value })} className="h-10 text-center" />
                    <NumberInput value={m.precioUnitario} min={0} prefix="$" onChange={(n) => upd({ precioUnitario: n })} className="[&_input]:h-10" />
                    <button onClick={() => a({ manoObraSugerida: ajustes.manoObraSugerida.filter((_, j) => j !== i) })} className="rounded-lg p-2 text-muted hover:bg-bad-soft hover:text-bad" aria-label="Quitar">
                      <Trash2 className="size-4" />
                    </button>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card>
            <CardHeader
              icon={<Database className="size-[18px]" />}
              title="Respaldo de datos"
              subtitle="Bajá una copia de todo (catálogo, reglas, cotizaciones) o pasala a otro dispositivo."
            />
            <div className="flex flex-wrap gap-2 p-5 sm:p-6">
              <Button icon={<Download className="size-4" />} onClick={exportar}>
                Descargar respaldo
              </Button>
              <Button icon={<Upload className="size-4" />} onClick={() => fileRef.current?.click()}>
                Restaurar
              </Button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(ev) => {
                  const f = ev.target.files?.[0];
                  if (f) importar(f);
                  ev.target.value = "";
                }}
              />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
