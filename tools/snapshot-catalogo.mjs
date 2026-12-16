// Genera un snapshot reducido del catálogo para el primer arranque sin red.
// Uso: node tools/snapshot-catalogo.mjs
// Escribe public/data/catalogo.json (se copia a out/ en el build).
import { mkdirSync, writeFileSync } from "node:fs";

const URL_BASE =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://guptzbnzkprdrgilrdrx.supabase.co";
const ANON =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd1cHR6Ym56a3ByZHJnaWxyZHJ4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQwMTc0NDcsImV4cCI6MjEwOTU5MzQ0N30.-lIwFwPSCOp77QiiemTJL8PlR6fPaa3ir4-T-GnSpiE";

const MAX_PRODUCTOS = 48;
const MAX_VENDEDORES = 20;

const CABECERAS = { apikey: ANON, Authorization: `Bearer ${ANON}` };

async function traer(ruta) {
  const res = await fetch(`${URL_BASE}/rest/v1/${ruta}`, {
    headers: CABECERAS,
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status} en ${ruta}`);
  return res.json();
}

function vacio() {
  return { ts: Date.now(), productos: [], vendedores: [], fotos: {} };
}

function vendedorDesdeFila(v) {
  return {
    id: v.id,
    slug: v.slug,
    nombre: v.nombre,
    sector: v.sector,
    provincia: v.provincia,
    municipio: v.municipio,
    descripcion: v.descripcion,
    verificacion: v.verificacion,
    foto_url: v.foto_url,
    telefono: v.telefono ?? null,
    direccion: v.direccion ?? null,
    lat: v.lat ?? null,
    lng: v.lng ?? null,
    created_at: v.created_at,
  };
}

async function migracionDisponible() {
  const res = await fetch(`${URL_BASE}/rest/v1/suscripciones?select=id&limit=1`, {
    headers: CABECERAS,
    signal: AbortSignal.timeout(15000),
  });
  if (res.ok) return true;
  // Antes de 0011 la tabla no existe (404 PGRST205). Después existe pero
  // anon no tiene permiso de tabla (401/403): el backend ya está actualizado.
  return res.status === 401 || res.status === 403;
}

async function main() {
  let snap = vacio();
  try {
    // Si la migración 0011 aún no está aplicada, no se empaqueta el catálogo
    // demo antiguo: el snapshot queda vacío hasta que el backend esté listo.
    if (!(await migracionDisponible())) {
      throw new Error("migración 0011 no aplicada");
    }
    const [filasProductos, filasVendedores] = await Promise.all([
      traer(
        `catalogo_productos?select=*&order=destacado.desc,created_at.desc&limit=${MAX_PRODUCTOS}`
      ),
      traer(
        `catalogo_vendedores?select=*&order=productos_count.desc&limit=${MAX_VENDEDORES}`
      ),
    ]);

    const productos = [];
    const vendedores = new Map();
    const fotos = {};

    for (const v of filasVendedores) {
      vendedores.set(v.id, vendedorDesdeFila(v));
    }

    for (const p of filasProductos) {
      if (!vendedores.has(p.vendedor_id)) {
        vendedores.set(p.vendedor_id, {
          id: p.vendedor_id,
          slug: p.vendedor_slug,
          nombre: p.vendedor_nombre,
          sector: p.vendedor_sector,
          provincia: p.provincia,
          municipio: p.municipio,
          descripcion: p.vendedor_descripcion,
          verificacion: p.verificacion,
          foto_url: p.vendedor_foto_url,
          telefono: p.telefono ?? null,
          direccion: p.direccion ?? null,
          lat: p.lat ?? null,
          lng: p.lng ?? null,
          created_at: p.vendedor_created_at,
        });
      }

      productos.push({
        id: p.id,
        slug: p.slug,
        nombre: p.nombre,
        descripcion: p.descripcion,
        moneda: p.moneda === "USD" ? "USD" : "CUP",
        precio_cup: p.precio_cup,
        precio_usd: p.precio_usd ?? null,
        sector: p.sector,
        destacado: p.destacado,
        hue: p.hue ?? 225,
        vendedor_id: p.vendedor_id,
        created_at: p.created_at,
        precio_anterior_cup: p.precio_anterior_cup ?? null,
        precio_anterior_usd: p.precio_anterior_usd ?? null,
        condicion: p.condicion ?? null,
        valoracion_promedio: p.valoracion_promedio ?? null,
        valoraciones_count: p.valoraciones_count ?? 0,
        envio_disponible: p.envio_disponible ?? false,
        garantia_dias: p.garantia_dias ?? null,
        etiquetas: p.etiquetas ?? [],
      });

      if (p.foto_full) {
        fotos[p.id] = {
          thumb: p.foto_thumb ?? p.foto_full,
          card: p.foto_card ?? p.foto_full,
          full: p.foto_full,
        };
      }
    }

    snap = {
      ts: Date.now(),
      productos,
      vendedores: Array.from(vendedores.values()),
      fotos,
    };
  } catch (e) {
    console.warn(`snapshot: sin datos (${e.message}); se usa vacío`);
  }

  const ruta = "public/data/catalogo.json";
  mkdirSync("public/data", { recursive: true });
  writeFileSync(ruta, JSON.stringify(snap));
  console.log(
    `ok public/data/catalogo.json (${snap.vendedores.length} vendedores, ${snap.productos.length} productos)`
  );
}

main();
