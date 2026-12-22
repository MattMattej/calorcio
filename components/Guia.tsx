"use client";

import { BookOpen, ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { cx } from "@/lib/util";

export interface ContenidoGuia {
  titulo: string;
  pasos: string[];
  /** Ancla de la sección del manual (id del título ## en content/procedimiento.md). */
  seccion?: { ancla: string; label: string }[];
}

/** "¿Cómo se hace este paso?": resumen del procedimiento, plegable, con enlace al manual. */
export function Guia({ g, abierta = false }: { g: ContenidoGuia; abierta?: boolean }) {
  const [open, setOpen] = useState(abierta);
  return (
    <div className="mb-5 overflow-hidden rounded-2xl border border-ember-100 bg-ember-50/50">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-center gap-2.5 px-4 py-3 text-left">
        <BookOpen className="size-4 shrink-0 text-ember-500" />
        <span className="flex-1 text-[13.5px] font-medium text-ember-800">{g.titulo}</span>
        <ChevronDown className={cx("size-4 text-ember-500 transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="animate-fade-up border-t border-ember-100 px-4 pt-3 pb-4">
          <ol className="space-y-2">
            {g.pasos.map((p, i) => (
              <li key={i} className="flex gap-2.5 text-[13.5px] leading-relaxed text-ink-soft">
                <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full bg-white text-[11px] font-semibold text-ember-600 ring-1 ring-ember-200">
                  {i + 1}
                </span>
                <span dangerouslySetInnerHTML={{ __html: p.replace(/\*\*([^*]+)\*\*/g, "<b class='text-ink'>$1</b>") }} />
              </li>
            ))}
          </ol>
          {g.seccion && (
            <div className="mt-3 flex flex-wrap gap-1.5 pl-7">
              {g.seccion.map((s) => (
                <Link key={s.ancla} href={`/procedimiento#${s.ancla}`} target="_blank" className="rounded-full bg-white px-2.5 py-1 text-xs text-ember-700 ring-1 ring-ember-200 hover:bg-ember-100">
                  Manual: {s.label} →
                </Link>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ---- Contenido de cada paso (resumen del procedimiento) ----

export const GUIAS: Record<string, ContenidoGuia> = {
  plano: {
    titulo: "Paso 1 · Cómo se hace: recibir el plano",
    pasos: [
      "Subí el PDF y elegí **solo las hojas con plantas** (las de cortes, fachadas o detalles no hacen falta).",
      "Contale a la IA qué se cotiza: qué plantas, qué ambientes quedan afuera, si hay zonas marcadas.",
      "Completá cliente y obra: salen en el presupuesto y en el mail.",
    ],
    seccion: [{ ancla: "2-recepcion-e-interpretacion-del-plano", label: "§2 Interpretación del plano" }],
  },
  ambientes: {
    titulo: "Paso 2 · Cómo se hace: ambientes, superficies y sectores",
    pasos: [
      "Revisá que estén **todos los ambientes** a calefaccionar, con su planta y su superficie en m². Las de confianza baja o media conviene verificarlas con las cotas.",
      "Armá los **sectores térmicos**: living-comedor es un solo ambiente; cada dormitorio es su sector; una **suite** comparte sector con su baño; el **vestidor** con su dormitorio.",
      "Ambiente, sector y circuito **no son lo mismo**: un ambiente puede tener varios circuitos y un sector puede juntar varios ambientes.",
      "Asigná cada ambiente a un **colector** y cargá la **distancia** por recorrido hasta él: se usa para la ida y vuelta de cada circuito.",
    ],
    seccion: [
      { ancla: "2-1-identificacion-de-ambientes", label: "§2.1 Sectores" },
      { ancla: "3-5-seleccion-de-la-ubicacion-del-colector", label: "§3.5 Colector" },
    ],
  },
  losa: {
    titulo: "Paso 3 · Cómo se hace: diseño de losa radiante",
    pasos: [
      "Elegí la **separación** entre caños: 15 cm (más caño, más potencia) o 20 cm. Se puede cambiar por ambiente.",
      "Caño de cada ambiente = **superficie ÷ separación** (20 m² a 20 cm = 100 m), más la **ida y vuelta al colector**.",
      "Cada circuito busca **80–90 m** y **nunca más de 100 m**: si se pasa, el ambiente se divide en más circuitos (120 m → 2 circuitos de 60 m).",
      "Cada circuito ocupa **una salida** del colector. Si un colector pasa de las salidas máximas, hace falta otro.",
      "Ubicá el **colector**: central, accesible, fuera de dormitorios y baños, en pared con espesor para la caja (12–18 cm) y no debajo del tablero.",
      "**Termostatos**: uno por planta (control general) o uno por sector (control independiente). Lejos de ventanas, sol, corrientes y fuentes de calor.",
      "**Potencia** = superficie × 75 a 100 W/m². Con ese número se elige el generador.",
    ],
    seccion: [{ ancla: "3-dimensionamiento-de-losa-radiante", label: "§3 Losa radiante" }],
  },
  radiadores: {
    titulo: "Paso 3 · Cómo se hace: diseño con radiadores",
    pasos: [
      "**Potencia** de cada ambiente = superficie × 100 W/m² (15 m² → 1.500 W).",
      "Elegí el **modelo** (altura 35, 50, 60 o 70 cm). Los **W por sección** salen de la tabla del fabricante: anotá a qué temperaturas.",
      "**Secciones** = potencia ÷ W por sección, **redondeando para arriba** (1.500 W ÷ 100 W = 15).",
      "Si un radiador pasa de **12 secciones**, conviene dividirlo en dos, según ventanas, paredes y espacio.",
      "Cada radiador lleva **válvula, detentor, ménsulas y purgador**. Las válvulas manuales son las habituales; las termostatizables son una opción.",
      "**Distribución**: con colector (punto a punto, más caño y más ordenado) o ramificada (línea principal con derivaciones, más económica).",
    ],
    seccion: [{ ancla: "4-dimensionamiento-de-calefaccion-por-radiadores", label: "§4 Radiadores" }],
  },
  generador: {
    titulo: "Cómo se elige el generador y el ACS",
    pasos: [
      "Potencia total ≈ **superficie total × 100 W/m²** (100 m² → 10 kW). El sistema propone el equipo **más chico que alcanza**.",
      "**Bomba de calor**: verificá la potencia en la tabla del fabricante a la temperatura exterior de diseño y de impulsión, no solo la nominal.",
      "**Caldera**: se priorizan las de **condensación**. Verificá la evacuación de gases y el suministro de gas.",
      "**ACS** es opcional. Con caldera, se usa una **caldera mixta**. Con bomba de calor, un **acumulador** compatible, dimensionado por la cantidad de personas.",
    ],
    seccion: [
      { ancla: "5-seleccion-del-equipo-generador-de-calor", label: "§5 Generador" },
      { ancla: "6-incorporacion-de-agua-caliente-sanitaria-acs", label: "§6 ACS" },
    ],
  },
  presupuesto: {
    titulo: "Paso 4 · Cómo se hace: el presupuesto",
    pasos: [
      "Los materiales salen solos del diseño y quedan ordenados en las categorías del procedimiento: **sistema, generador, ACS y complementarios**.",
      "En **complementarios**, revisá que no se dupliquen elementos que el generador ya trae (vaso de expansión, válvula de seguridad, bomba).",
      "Podés ajustar cantidades, precios y descuentos **solo para esta obra**: el catálogo no cambia.",
      "Cargá la **mano de obra y los servicios**: instalación, montaje, conexiones, puesta en marcha y pruebas.",
    ],
    seccion: [
      { ancla: "7-determinacion-de-materiales-y-componentes", label: "§7 Materiales" },
      { ancla: "8-elaboracion-del-presupuesto", label: "§8 Presupuesto" },
    ],
  },
  revision: {
    titulo: "Paso 5 · Cómo se hace: revisión final",
    pasos: [
      "Antes de mandar, repasá la **lista de verificación**: lo que se puede comprobar con números aparece en verde o en amarillo solo.",
      "Los puntos que dependen de tu criterio (ubicación de colectores, régimen de temperaturas, diámetros) se tildan **a mano**.",
      "Cuando no queden alertas, descargá el PDF y mandalo.",
    ],
    seccion: [{ ancla: "9-criterios-generales-de-verificacion", label: "§9 Verificación" }],
  },
};
