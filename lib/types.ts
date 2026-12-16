// ---------- Catálogo ----------

export interface Distribuidor {
  id: string;
  nombre: string;
  url: string;
}

export interface CatalogItem {
  id: string;
  sku: string;
  nombre: string;
  categoria: string;
  /** Unidad en la que se calcula (m, m², u). */
  unidadBase: string;
  /** Unidad en la que se compra (rollo, placa, u). */
  unidadVenta: string;
  /** Cuántas unidades base trae una unidad de venta (ej: rollo de 200 m → 200). */
  contenido: number;
  /** Precio por unidad de venta, por distribuidor. */
  precios: Record<string, number>;
  /** id de distribuidor, o "manual". */
  fuente: string;
  precioManual: number | null;
  /** Descuento % sobre el precio de lista. */
  descuento: number;
  actualizado: string;
  notas?: string;
}

// ---------- Directrices / reglas ----------

export type BaseRegla =
  | "m2"
  | "perimetro"
  | "ambientes"
  | "circuitos"
  | "colectores"
  | "fijo";

export interface Regla {
  id: string;
  nombre: string;
  itemId: string;
  base: BaseRegla;
  /** Cantidad (en unidad base del ítem) por cada unidad de la base. */
  factor: number;
  /** % de desperdicio a sumar. */
  desperdicio: number;
  activa: boolean;
  nota?: string;
}

export interface ParametrosCalculo {
  /** m² máximos que cubre un circuito. */
  m2PorCircuito: number;
  /** Salidas máximas por colector. */
  salidasPorColector: number;
  /** Paso del caño en cm (informativo, se le pasa a la IA). */
  pasoCm: number;
}

// ---------- Análisis del plano ----------

export type Confianza = "alta" | "media" | "baja";

export interface Ambiente {
  id: string;
  nombre: string;
  nivel: string;
  area: number;
  perimetro: number;
  calefaccionar: boolean;
  tipoPiso: string;
  notas: string;
  confianza: Confianza;
}

export interface ElementoDetectado {
  id: string;
  tipo: string;
  descripcion: string;
  cantidad: number;
  ubicacion: string;
  sku: string;
}

export interface Analisis {
  resumen: string;
  escala: string;
  ambientes: Ambiente[];
  elementos: ElementoDetectado[];
  advertencias: string[];
  preguntas: string[];
  modelo?: string;
  fecha?: string;
}

// ---------- Cotización ----------

export type OrigenLinea = "regla" | "ia" | "manual";

export interface LineaMaterial {
  id: string;
  itemId: string | null;
  descripcion: string;
  unidad: string;
  /** Detalle del cálculo, ej: "152 m² × 5 m/m² + 10% = 836 m → 5 rollos". */
  detalle: string;
  cantidad: number;
  precioUnitario: number;
  descuento: number;
  origen: OrigenLinea;
}

export interface LineaManoObra {
  id: string;
  descripcion: string;
  unidad: string;
  cantidad: number;
  precioUnitario: number;
}

export type EstadoCotizacion = "borrador" | "analizada" | "cotizada" | "enviada";

export interface Cotizacion {
  id: string;
  numero: string;
  creada: string;
  actualizada: string;
  estado: EstadoCotizacion;
  cliente: string;
  email: string;
  telefono: string;
  obra: string;
  direccion: string;
  archivo: string | null;
  instrucciones: string;
  analisis: Analisis | null;
  materiales: LineaMaterial[];
  manoObra: LineaManoObra[];
  descuentoGlobal: number;
  aplicarIva: boolean;
  notas: string;
}

// ---------- Ajustes ----------

export interface Empresa {
  nombre: string;
  razonSocial: string;
  cuit: string;
  condicionIva: string;
  telefono: string;
  email: string;
  web: string;
  direccion: string;
  responsable: string;
}

export interface Ajustes {
  empresa: Empresa;
  moneda: string;
  iva: number;
  validezDias: number;
  condiciones: string;
  asuntoMail: string;
  plantillaMail: string;
  /** Directrices en texto libre que se le pasan a la IA. */
  directricesIA: string;
  manoObraSugerida: { descripcion: string; unidad: string; precioUnitario: number }[];
}

export interface Pendiente {
  id: string;
  grupo: string;
  texto: string;
  detalle?: string;
  hecho: boolean;
}
