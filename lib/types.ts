// ---------- Catálogo ----------

export interface Distribuidor {
  id: string;
  nombre: string;
  url: string;
}

/** Categorías del presupuesto (procedimiento, punto 8). */
export type GrupoPresupuesto = "sistema" | "generador" | "acs" | "complementarios" | "aislacion";

/** Equipos que el sistema elige solo según el cálculo. */
export type TipoEquipo =
  | ""
  | "bomba"
  | "caldera"
  | "caldera-mixta"
  | "radiador"
  | "colector"
  | "colector-rad"
  /** Bomba de calor de ACS con tanque incorporado (monobloc). */
  | "acs-monobloc"
  /** Bomba de calor de ACS split (va con un acumulador aparte). */
  | "acs-bomba"
  | "acumulador";

export type Fase = "mono" | "tri";

export interface CatalogItem {
  id: string;
  sku: string;
  nombre: string;
  categoria: string;
  grupo: GrupoPresupuesto;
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
  marca?: string;
  /** Código del producto en cada distribuidor (para actualizar el precio desde su web). */
  codigos?: Record<string, string>;
  /** Cuántas unidades del distribuidor forman una unidad de venta (ej: vende por metro y compramos rollo de 200 m → 200). */
  factores?: Record<string, number>;
  // Datos técnicos, para que el sistema elija equipos solo:
  tipoEquipo?: TipoEquipo;
  /** Bombas de calor y calderas: potencia térmica útil en kW (en las condiciones de diseño). */
  potenciaKw?: number;
  /** Radiadores: potencia por sección en W (según tabla del fabricante). */
  wPorSeccion?: number;
  /** Radiadores: altura en cm. */
  alturaCm?: number;
  /** Acumuladores y bombas de ACS: capacidad en litros (en bombas split: el tanque más grande que atienden). */
  litros?: number;
  /** Colectores: cantidad de vías (salidas). */
  salidas?: number;
  /** Bombas de calor: alimentación eléctrica. */
  fase?: Fase;
}

// ---------- Diseño de la instalación ----------

export type Sistema = "losa" | "radiadores";
/** Mixto: cada ambiente elige losa o radiadores (ej: losa en planta baja y radiadores arriba). */
export type SistemaObra = Sistema | "mixto";
export type Generador = "bomba" | "caldera";
export type Control = "planta" | "sector";
export type DistribucionRadiadores = "colector" | "ramificado";

export interface ConfigInstalacion {
  sistema: SistemaObra;
  /** Losa: separación entre caños por defecto, en cm (15 o 20). */
  separacionCm: number;
  /** W/m² para estimar la potencia de la losa (75–100, §3.7). */
  demandaWm2: number;
  /** W/m² para los ambientes con radiadores (100, §4.1). */
  demandaRadiadoresWm2: number;
  control: Control;
  /** Con control por planta: cotizar además la sectorización por ambiente como opcional. */
  ofrecerSectorizacion: boolean;
  /** Radiadores: id del modelo elegido en el catálogo. */
  modeloRadiador: string;
  distribucion: DistribucionRadiadores;
  generador: Generador;
  /** Generador elegido a mano (id de catálogo). Vacío = el sistema elige el más chico que alcance. */
  generadorElegido: string;
  /** Bomba de calor monofásica, trifásica, o cotizar las dos como alternativas. */
  fase: Fase | "ambas";
  acs: boolean;
  /** Personas que usan agua caliente (para dimensionar el acumulador). */
  acsPersonas: number;
  /** ACS con bomba de calor: monobloc (tanque incorporado), split con acumulador, o las dos como alternativas. */
  acsTipo: "monobloc" | "split" | "ambas";
  /** ACS split conectada a un anillo sanitario: suma una bomba de recirculación. */
  acsAnillo: boolean;
  /** Espuma de alta densidad y malla: incluida, como opcional aparte, o no se cotiza. */
  espuma: "incluida" | "opcional" | "no";
}

// ---------- Reglas de materiales ----------

export type BaseRegla =
  | "m2"
  | "perimetro"
  | "metrosCano"
  | "circuitos"
  | "colectores"
  | "termostatos"
  | "sectores"
  | "radiadores"
  | "secciones"
  | "metrosMulticapa"
  | "fijo";

export type Condicion =
  | "siempre"
  | "losa"
  | "radiadores"
  | "colector-radiadores"
  | "bomba"
  | "caldera"
  | "acs"
  | "acs-bomba"
  | "acs-split"
  | "acs-anillo"
  | "sectorizado"
  | "sectorizado-bomba"
  | "espuma";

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
  /** Cuándo aplica la regla. */
  cuando: Condicion;
  nota?: string;
}

export interface ParametrosCalculo {
  /** Largo que se busca por circuito de losa (m). */
  largoObjetivo: number;
  /** Largo máximo por circuito de losa (m). */
  largoMaximo: number;
  /** Distancia al colector cuando no está cargada (m). */
  distanciaColectorDefault: number;
  /** Salidas máximas por colector. */
  salidasPorColector: number;
  /** Radiadores: a partir de cuántas secciones se divide en dos. */
  maxSecciones: number;
  /** Radiadores ramificados: cañería respecto del punto a punto (0–1). */
  factorRamificado: number;
  /** ACS: litros de acumulador por persona. */
  litrosPorPersona: number;
  /** % de margen sobre la potencia calculada al elegir el generador. */
  margenGenerador: number;
}

// ---------- Análisis del plano ----------

export type Confianza = "alta" | "media" | "baja";

export interface Ambiente {
  id: string;
  nombre: string;
  nivel: string;
  uso: string;
  area: number;
  perimetro: number;
  calefaccionar: boolean;
  /** Sector térmico (los ambientes del mismo sector comparten termostato). */
  sector: string;
  /** Colector al que se conecta. */
  colector: string;
  /** Distancia aproximada al colector en m (para ida y vuelta de cada circuito). */
  distanciaColector: number;
  /** Losa: separación propia del ambiente en cm; 0 = la de la obra. */
  separacionCm: number;
  /** En obras mixtas: losa o radiadores para este ambiente ("" = losa). */
  sistema: "" | Sistema;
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

export interface ColectorSugerido {
  nombre: string;
  nivel: string;
  ubicacion: string;
  motivo: string;
}

export interface Analisis {
  resumen: string;
  escala: string;
  ambientes: Ambiente[];
  colectores: ColectorSugerido[];
  elementos: ElementoDetectado[];
  advertencias: string[];
  preguntas: string[];
  modelo?: string;
  fecha?: string;
}

// ---------- Cotización ----------

export type OrigenLinea = "regla" | "equipo" | "ia" | "manual";

export interface LineaMaterial {
  id: string;
  itemId: string | null;
  grupo: GrupoPresupuesto;
  descripcion: string;
  unidad: string;
  /** Detalle del cálculo, ej: "836 m de caño → 5 rollos". */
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
  /** A qué trabajo del presupuesto se suma (clave de Trabajo). Vacío = calefacción. */
  trabajo?: string;
}

/**
 * Un renglón de "Precios de los trabajos" del presupuesto al cliente.
 * Así cotiza la empresa: un precio global por trabajo, con alternativas y opcionales.
 */
export interface Trabajo {
  /** calefaccion · calefaccion-tri · acs · acs-monobloc · acs-split · espuma · sectorizacion · o manual-xxx */
  clave: string;
  titulo: string;
  tipo: "incluido" | "alternativa" | "opcional";
  /** Costo de materiales y equipos (precio de proveedor). */
  costo: number;
  /** Mano de obra asignada a este trabajo. */
  manoObra: number;
  /** Precio sugerido: costo × (1 + margen) + mano de obra, redondeado. */
  sugerido: number;
  /** Precio que se pone en el presupuesto (editable). null = usar el sugerido. */
  precio: number | null;
  /** Para opcionales y alternativas: cómo se calculó. */
  detalle: string;
  incluir: boolean;
}

/** Un bloque de texto del presupuesto (descripción de cada sistema). */
export interface SeccionTexto {
  clave: string;
  titulo: string;
  texto: string;
  /** Ficha técnica del equipo (renglones "Marca: …"), opcional. */
  ficha: string[];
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
  config: ConfigInstalacion;
  analisis: Analisis | null;
  /** Ubicación elegida de cada colector y termostato (texto libre). */
  ubicaciones: Record<string, string>;
  materiales: LineaMaterial[];
  manoObra: LineaManoObra[];
  descuentoGlobal: number;
  aplicarIva: boolean;
  notas: string;
  /** Huella del diseño con el que se generaron los materiales (para avisar si cambió). */
  firma?: string;
  /** Revisión final: puntos tildados a mano. */
  revision: Record<string, boolean>;
  /** Precios de los trabajos (lo que ve el cliente). */
  trabajos: Trabajo[];
  /** Textos de cada sección del presupuesto. Se generan del diseño y se pueden editar. */
  textos: SeccionTexto[];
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
  /** Ciudad para la fecha del presupuesto ("Montevideo, 4 de junio de 2026"). */
  ciudad: string;
  /** % que se suma al costo de materiales y equipos para el precio de cada trabajo. */
  margen: number;
  /** Redondear los precios de los trabajos a múltiplos de este valor. */
  redondeo: number;
  condicionesPago: string;
  /** Renglones extra del encabezado (ej: "Empresa afiliada a…"). */
  encabezado: string;
  moneda: string;
  iva: number;
  validezDias: number;
  condiciones: string;
  asuntoMail: string;
  plantillaMail: string;
  /** Criterios propios en texto libre que se le pasan a la IA (se suman al procedimiento). */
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
