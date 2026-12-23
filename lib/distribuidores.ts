/**
 * Lectores de las tiendas web de los distribuidores.
 *
 * - Climatización Integral (climatizacion.com.uy): WooCommerce con la Store API pública.
 *   Se leen los productos simples y las variantes (cada medida tiene su SKU y precio).
 * - CIR Calefacción (tienda.circalefaccion.com): web propia sin API. Se lee el HTML de cada
 *   categoría; la paginación depende de una cookie de sesión.
 *
 * Los precios vienen en dólares. Las webs no dicen si incluyen IVA (pendiente de confirmar).
 * Se usa desde el script `scripts/scrape-precios.mjs` y desde `/api/prices/sync`.
 */

export interface ProductoDistribuidor {
  /** Código del producto en el distribuidor (SKU). */
  codigo: string;
  nombre: string;
  marca: string;
  categoria: string;
  /** Precio final en USD (con la oferta aplicada si hay). 0 = "consultar". */
  precio: number;
  /** Precio de lista antes de la oferta. */
  precioLista: number;
  moneda: "USD";
  url: string;
  enStock: boolean | null;
}

export interface DistribuidorWeb {
  id: string;
  nombre: string;
  url: string;
  leer: (log?: (m: string) => void) => Promise<ProductoDistribuidor[]>;
}

const UA = "Mozilla/5.0 (compatible; Calorcio/1.0; cotizador interno)";

const decodificar = (s: string) =>
  s
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&#x([0-9a-f]+);/gi, (_, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();

// ---------------------------------------------------------------------------
// Climatización Integral (WooCommerce Store API)
// ---------------------------------------------------------------------------

interface WcProducto {
  id: number;
  name: string;
  sku: string;
  type: string;
  parent?: number;
  variation?: string;
  permalink: string;
  is_in_stock?: boolean;
  prices: { price: string; regular_price: string; currency_minor_unit: number };
  categories?: { name: string }[];
  brands?: { name: string }[];
}

async function wcTodos(base: string, extra: string, log?: (m: string) => void): Promise<WcProducto[]> {
  const out: WcProducto[] = [];
  for (let page = 1; page < 200; page++) {
    const r = await fetch(`${base}/wp-json/wc/store/v1/products?per_page=100&page=${page}${extra}`, {
      headers: { "User-Agent": UA, Accept: "application/json" },
    });
    if (!r.ok) throw new Error(`Climatización: HTTP ${r.status} en la página ${page}`);
    const lote = (await r.json()) as WcProducto[];
    out.push(...lote);
    const total = Number(r.headers.get("x-wp-totalpages") ?? 1);
    log?.(`climatizacion ${extra || "productos"}: página ${page}/${total}`);
    if (page >= total || !lote.length) break;
  }
  return out;
}

const wcPrecio = (p: WcProducto, k: "price" | "regular_price") =>
  Number(p.prices?.[k] ?? 0) / 10 ** (p.prices?.currency_minor_unit ?? 2);

export const CLIMATIZACION: DistribuidorWeb = {
  id: "climatizacion",
  nombre: "Climatización Integral",
  url: "https://www.climatizacion.com.uy/tienda/",
  async leer(log) {
    const base = "https://www.climatizacion.com.uy";
    const [productos, variantes] = await Promise.all([wcTodos(base, "", log), wcTodos(base, "&type=variation", log)]);
    const padres = new Map(productos.map((p) => [p.id, p]));
    const out: ProductoDistribuidor[] = [];
    for (const p of productos) {
      if (p.type === "variable") continue; // se cargan sus variantes
      out.push({
        codigo: p.sku || `wc-${p.id}`,
        nombre: decodificar(p.name),
        marca: p.brands?.[0]?.name ?? "",
        categoria: p.categories?.map((c) => decodificar(c.name)).join(" / ") ?? "",
        precio: wcPrecio(p, "price"),
        precioLista: wcPrecio(p, "regular_price"),
        moneda: "USD",
        url: p.permalink,
        enStock: p.is_in_stock ?? null,
      });
    }
    for (const v of variantes) {
      const padre = v.parent ? padres.get(v.parent) : undefined;
      const variante = decodificar((v.variation ?? "").replace(/&#8243;/g, '"').replace(/&#8242;/g, "'"));
      out.push({
        codigo: v.sku || `wc-${v.id}`,
        nombre: `${decodificar(v.name)}${variante ? ` · ${variante}` : ""}`,
        marca: padre?.brands?.[0]?.name ?? "",
        categoria: padre?.categories?.map((c) => decodificar(c.name)).join(" / ") ?? "",
        precio: wcPrecio(v, "price"),
        precioLista: wcPrecio(v, "regular_price"),
        moneda: "USD",
        url: v.permalink,
        enStock: v.is_in_stock ?? padre?.is_in_stock ?? null,
      });
    }
    return out;
  },
};

// ---------------------------------------------------------------------------
// CIR Calefacción (HTML)
// ---------------------------------------------------------------------------

const CIR_BASE = "https://tienda.circalefaccion.com";

/** "11224,00" → 11224 · "1.790,50" → 1790.5 */
const numUY = (s: string | undefined) => {
  if (!s) return 0;
  const n = Number(s.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

class Sesion {
  private cookies = new Map<string, string>();
  async get(url: string) {
    const r = await fetch(url, {
      headers: { "User-Agent": UA, Cookie: [...this.cookies].map(([k, v]) => `${k}=${v}`).join("; ") },
      redirect: "follow",
    });
    const set = (r.headers as Headers & { getSetCookie?: () => string[] }).getSetCookie?.() ?? [];
    for (const c of set) {
      const [kv] = c.split(";");
      const i = kv.indexOf("=");
      if (i > 0) this.cookies.set(kv.slice(0, i).trim(), kv.slice(i + 1).trim());
    }
    const buf = await r.arrayBuffer();
    // La tienda sirve ISO-8859-1.
    return new TextDecoder("latin1").decode(buf);
  }
}

/** Algunos productos de CIR vienen en UTF-8 dentro de una página latin-1 ("monofÃ¡sica"): se reparan. */
function repararTexto(s: string) {
  if (!/[ÃÂâ]/.test(s) || [...s].some((c) => c.charCodeAt(0) > 255)) return s;
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(Uint8Array.from([...s].map((c) => c.charCodeAt(0))));
  } catch {
    return s;
  }
}

function cirTarjetas(html: string, categoria: string): ProductoDistribuidor[] {
  const out: ProductoDistribuidor[] = [];
  const partes = html.split('class="card itemsCart"').slice(1);
  for (const t of partes) {
    const codigo = t.match(/data-bs-code="([^"]+)"/)?.[1];
    if (!codigo) continue;
    const href = t.match(/href="(product\/[^"]+)"/)?.[1] ?? "";
    const marca = repararTexto(decodificar(t.match(/product-short-name">([^<]*)</)?.[1] ?? ""));
    const nombre = repararTexto(decodificar(t.match(/product-short-title">([^<]*)</)?.[1] ?? ""));
    const lista = numUY(t.match(/data-bs-price="([^"]*)"/)?.[1]);
    const off = Number(t.match(/data-bs-off="([^"]*)"/)?.[1] ?? 0);
    const oferta = numUY(t.match(/data-bs-oferta="([^"]*)"/)?.[1]);
    out.push({
      codigo,
      nombre,
      marca,
      categoria,
      precio: off > 0 && oferta > 0 ? oferta : lista,
      precioLista: lista,
      moneda: "USD",
      url: href ? `${CIR_BASE}/${href}` : CIR_BASE,
      enStock: null,
    });
  }
  return out;
}

const cirNombreCategoria = (path: string) =>
  path
    .split("/")
    .slice(1, 3)
    .map((s) => s.replace(/___/g, " / ").replace(/_/g, " ").toUpperCase())
    .join(" / ");

export const CIR: DistribuidorWeb = {
  id: "cir",
  nombre: "CIR Calefacción",
  url: `${CIR_BASE}/`,
  async leer(log) {
    const home = await new Sesion().get(`${CIR_BASE}/`);
    const categorias = [...new Set([...home.matchAll(/href="(?:https:\/\/tienda\.circalefaccion\.com\/)?(products\/[^"/]+\/[^"/]+\/[A-Z0-9]+\/1)"/g)].map((m) => m[1]))];
    const vistos = new Map<string, ProductoDistribuidor>();
    for (const [i, cat] of categorias.entries()) {
      const s = new Sesion();
      const nombreCat = cirNombreCategoria(cat);
      let html = await s.get(`${CIR_BASE}/${cat}`);
      for (let page = 1; page < 50; page++) {
        for (const p of cirTarjetas(html, nombreCat)) if (!vistos.has(p.codigo)) vistos.set(p.codigo, p);
        const siguiente = html.match(/page-link" href="products\/(\d+)">Next/)?.[1];
        if (!siguiente || Number(siguiente) <= page) break;
        html = await s.get(`${CIR_BASE}/products/${siguiente}`);
      }
      log?.(`cir: ${i + 1}/${categorias.length} ${nombreCat} (${vistos.size} productos)`);
    }
    return [...vistos.values()];
  },
};

export const DISTRIBUIDORES_WEB: DistribuidorWeb[] = [CIR, CLIMATIZACION];
