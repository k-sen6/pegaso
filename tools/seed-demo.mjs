// Siembra un catálogo grande de demostración en Supabase (solo desarrollo).
// Deshabilitada por defecto para no reintroducir datos falsos en producción.
//
// Uso:
//   PERMITIR_SEED_DEMO=1 SUPABASE_SERVICE_KEY=eyJ... node tools/seed-demo.mjs
//
// Genera 24 vendedores y 1200 productos con portadas reales (los AVIF de
// public/img), usando las columnas de moneda/precio de la migración 0010.
// Las valoraciones NO se siembran: la app todavía no tiene reseñas reales.
// No borra vendedores ni productos que no pertenezcan a esta semilla.

import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

if (process.env.PERMITIR_SEED_DEMO !== "1") {
  console.error(
    "Semilla demo deshabilitada. Usa PERMITIR_SEED_DEMO=1 solo en un entorno de desarrollo."
  );
  process.exit(1);
}

const URL_BASE =
  process.env.SUPABASE_URL ?? "https://guptzbnzkprdrgilrdrx.supabase.co";
const KEY = process.env.SUPABASE_SERVICE_KEY;
if (!KEY) throw new Error("Falta SUPABASE_SERVICE_KEY");

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const RAIZ = path.resolve(AQUI, "..");

const CABECERAS = {
  apikey: KEY,
  Authorization: `Bearer ${KEY}`,
};

const VENDEDORES = [
  ["finca-la-palmera", "Finca La Palmera", "Pinar del Río", "Viñales", 22.6187, -83.7069, 48],
  ["aurora-textiles", "Aurora Textiles", "Villa Clara", "Santa Clara", 22.4067, -79.9647, 205],
  ["tecnohabana", "TecnoHabana", "La Habana", "Centro Habana", 23.1375, -82.3725, 255],
  ["casa-roble", "Casa Roble", "Matanzas", "Cárdenas", 23.0366, -81.2036, 28],
  ["estudio-maleza", "Estudio Maleza", "Santiago de Cuba", "Santiago de Cuba", 20.0247, -75.8213, 330],
  ["patio-animal", "Patio Animal", "La Habana", "Plaza de la Revolución", 23.1136, -82.3914, 120],
  ["brisa-y-miel", "Brisa y Miel", "Holguín", "Holguín", 20.8872, -76.2631, 18],
  ["ruta-verde", "Ruta Verde", "Granma", "Bayamo", 20.3818, -76.6411, 140],
  ["taller-guajiro", "Taller Guajiro", "Camagüey", "Camagüey", 21.3808, -77.9169, 80],
  ["papel-y-tinta", "Papel y Tinta", "Las Tunas", "Las Tunas", 20.9616, -77.0733, 295],
  ["sabores-del-valle", "Sabores del Valle", "Artemisa", "San Antonio de los Baños", 22.8136, -82.5044, 62],
  ["muebles-vedado", "Muebles Vedado", "La Habana", "Plaza de la Revolución", 23.126, -82.398, 35],
  ["energia-sol", "Energía Sol", "Matanzas", "Varadero", 23.1568, -81.2519, 52],
  ["salud-viva", "Salud Viva", "Cienfuegos", "Cienfuegos", 22.1461, -80.4356, 170],
  ["deporte-espirituano", "Deporte Espirituano", "Sancti Spíritus", "Sancti Spíritus", 21.9297, -79.4425, 195],
  ["juguete-arte", "Juguete Arte", "Ciego de Ávila", "Morón", 22.108, -78.626, 285],
  ["auto-piezas-camaguey", "Auto Piezas Camagüey", "Camagüey", "Camagüey", 21.378, -77.92, 15],
  ["electronica-tunas", "Electrónica Tunas", "Las Tunas", "Puerto Padre", 21.312, -76.838, 235],
  ["belleza-holguin", "Belleza Holguín", "Holguín", "Moa", 20.656, -74.941, 340],
  ["ferreteria-bayamo", "Ferretería Bayamo", "Granma", "Bayamo", 20.379, -76.645, 25],
  ["mascotas-santiago", "Mascotas Santiago", "Santiago de Cuba", "Palma Soriano", 20.213, -75.993, 110],
  ["libros-guantanamo", "Libros Guantánamo", "Guantánamo", "Guantánamo", 20.145, -75.209, 275],
  ["turismo-isla", "Turismo Isla", "Isla de la Juventud", "Nueva Gerona", 21.886, -82.805, 150],
  ["hogar-mayabeque", "Hogar Mayabeque", "Mayabeque", "Güines", 22.839, -82.019, 85],
].map(([slug, nombre, provincia, municipio, lat, lng, hue]) => ({
  slug,
  email: `demo.${slug}@pegaso.test`,
  nombre,
  provincia,
  municipio,
  descripcion:
    `${nombre} atiende en ${municipio}, ${provincia}. Catálogo de demostración con productos y precios variados en CUP y USD.`,
  telefono: `+53 5 000 ${String(1000 + hue).padStart(4, "0")}`,
  direccion: `Calle Principal, ${municipio}, ${provincia}`,
  lat,
  lng,
  hue,
}));

// 50 productos base × 24 variantes = 1200 productos. Cada base usa una foto
// real ya incluida en public/img; las variantes cambian presentación y precio.
const BASES = [
  { slug: "mango-criollo", nombre: "Mango criollo", sector: "agroalimentario", unidad: "kg", cup: 850, usd: 3.5, hue: 45, imagen: "p-mango", descripcion: "Mango de temporada seleccionado a mano." },
  { slug: "guayaba-fresca", nombre: "Guayaba fresca", sector: "agroalimentario", unidad: "kg", cup: 620, usd: 2.6, hue: 70, imagen: "p-guayaba", descripcion: "Guayaba criolla recolectada en la semana." },
  { slug: "cafe-serrano", nombre: "Café serrano", sector: "agroalimentario", unidad: "250 g", cup: 1200, usd: 4.2, hue: 25, imagen: "p-cafe", descripcion: "Café tostado y molido con tueste medio." },
  { slug: "miel-de-abeja", nombre: "Miel de abeja", sector: "agroalimentario", unidad: "500 ml", cup: 2500, usd: 8, hue: 38, imagen: "p-miel", descripcion: "Miel filtrada en frío de flores locales." },
  { slug: "queso-fresco", nombre: "Queso fresco", sector: "agroalimentario", unidad: "kg", cup: 1800, usd: 6.5, hue: 55, imagen: "p-queso", descripcion: "Queso fresco del día envasado al vacío." },
  { slug: "viandas-caseras", nombre: "Viandas caseras", sector: "agroalimentario", unidad: "bandeja", cup: 950, usd: 3.8, hue: 32, imagen: "p-viandas", descripcion: "Comida casera lista para llevar o recalentar." },
  { slug: "guayabera-lino", nombre: "Guayabera de lino", sector: "textil", unidad: "unidad", cup: 6500, usd: 22, hue: 205, imagen: "p-guayabera", descripcion: "Guayabera de lino con cuatro bolsillos." },
  { slug: "blusa-algodon", nombre: "Blusa de algodón", sector: "textil", unidad: "unidad", cup: 2800, usd: 10, hue: 330, imagen: "p-blusa", descripcion: "Blusa ligera de algodón para uso diario." },
  { slug: "bolso-yute", nombre: "Bolso de yute", sector: "textil", unidad: "unidad", cup: 1600, usd: 18, hue: 35, imagen: "p-bolso", descripcion: "Bolso de yute con forro y asas reforzadas." },
  { slug: "juego-lino", nombre: "Juego de lino", sector: "textil", unidad: "juego", cup: 3900, usd: 14, hue: 190, imagen: "p-lino", descripcion: "Mantel y servilletas de lino lavado." },
  { slug: "tela-algodon", nombre: "Tela de algodón", sector: "textil", unidad: "metro", cup: 450, usd: 1.8, hue: 210, imagen: "p-tela", descripcion: "Tela de algodón suave para confección." },
  { slug: "jarron-barro", nombre: "Jarrón de barro", sector: "artesania", unidad: "unidad", cup: 2200, usd: 9, hue: 20, imagen: "p-barro", descripcion: "Pieza de barro torneada y cocida a mano." },
  { slug: "jarra-ceramica", nombre: "Jarra de cerámica", sector: "artesania", unidad: "unidad", cup: 2800, usd: 11, hue: 160, imagen: "p-ceramica", descripcion: "Jarra vidriada con esmalte artesanal." },
  { slug: "manilla-artesanal", nombre: "Manilla artesanal", sector: "artesania", unidad: "unidad", cup: 700, usd: 3, hue: 300, imagen: "p-manilla", descripcion: "Manilla tejida a mano con material resistente." },
  { slug: "servicio-reparto", nombre: "Servicio de reparto", sector: "servicios", unidad: "entrega", cup: 500, usd: 2, hue: 210, imagen: "p-reparto", descripcion: "Reparto local coordinado por WhatsApp." },
  { slug: "sesion-fotografia", nombre: "Sesión de fotografía", sector: "servicios", unidad: "sesión", cup: 8000, usd: 35, hue: 265, imagen: "p-fotografia", descripcion: "Sesión fotográfica con edición digital incluida." },
  { slug: "kit-cumpleanos", nombre: "Kit de cumpleaños", sector: "servicios", unidad: "kit", cup: 4500, usd: 18, hue: 315, imagen: "p-cumpleanos", descripcion: "Decoración y detalles para celebrar en casa." },
  { slug: "menu-digital-tv", nombre: "Menú digital para TV", sector: "tic", unidad: "servicio", cup: 3500, usd: 15, hue: 240, imagen: "p-menu-tv", descripcion: "Menú digital para pantallas de negocios." },
  { slug: "pagina-web-negocio", nombre: "Página web para negocio", sector: "tic", unidad: "proyecto", cup: 18000, usd: 75, hue: 230, imagen: "p-web", descripcion: "Sitio web rápido y adaptable a móviles." },
  { slug: "instalacion-wifi", nombre: "Instalación de WiFi", sector: "tic", unidad: "servicio", cup: 3200, usd: 14, hue: 220, imagen: "p-wifi", descripcion: "Configuración de red y cobertura WiFi." },
  { slug: "sistema-pos", nombre: "Sistema POS", sector: "tic", unidad: "licencia", cup: 9500, usd: 40, hue: 250, imagen: "p-pos", descripcion: "Punto de venta sencillo para pequeños negocios." },
  { slug: "aceite-corporal", nombre: "Aceite corporal", sector: "belleza", unidad: "250 ml", cup: 1400, usd: 5.5, hue: 40, imagen: "p-miel", descripcion: "Aceite hidratante con ingredientes naturales." },
  { slug: "kit-cuidado-facial", nombre: "Kit de cuidado facial", sector: "belleza", unidad: "kit", cup: 3600, usd: 14, hue: 345, imagen: "p-velas", descripcion: "Rutina básica de limpieza e hidratación." },
  { slug: "juego-toallas", nombre: "Juego de toallas", sector: "hogar", unidad: "juego", cup: 4500, usd: 17, hue: 200, imagen: "p-toalla", descripcion: "Toallas de algodón peinado, colores neutros." },
  { slug: "kit-limpieza-hogar", nombre: "Kit de limpieza del hogar", sector: "hogar", unidad: "kit", cup: 2100, usd: 8, hue: 165, imagen: "p-jarra", descripcion: "Artículos prácticos para limpieza diaria." },
  { slug: "maceta-artesanal", nombre: "Maceta artesanal", sector: "muebles", unidad: "unidad", cup: 1300, usd: 5, hue: 90, imagen: "p-maceta", descripcion: "Maceta decorativa para interior o terraza." },
  { slug: "vasija-decorativa", nombre: "Vasija decorativa", sector: "muebles", unidad: "unidad", cup: 1900, usd: 7.5, hue: 30, imagen: "p-vasija", descripcion: "Vasija de cerámica para adornar espacios." },
  { slug: "licuadora-compacta", nombre: "Licuadora compacta", sector: "electrodomesticos", unidad: "unidad", cup: 14500, usd: 58, hue: 10, imagen: "p-jarra", descripcion: "Licuadora de vaso resistente, ideal para jugos." },
  { slug: "ventilador-portatil", nombre: "Ventilador portátil", sector: "electrodomesticos", unidad: "unidad", cup: 6800, usd: 27, hue: 195, imagen: "p-soporte", descripcion: "Ventilador recargable con varias velocidades." },
  { slug: "audifonos-bluetooth", nombre: "Audífonos Bluetooth", sector: "electronica", unidad: "unidad", cup: 12000, usd: 48, hue: 255, imagen: "p-estuche", descripcion: "Audífonos inalámbricos con estuche de carga." },
  { slug: "soporte-laptop", nombre: "Soporte para laptop", sector: "electronica", unidad: "unidad", cup: 2400, usd: 10, hue: 215, imagen: "p-soporte", descripcion: "Soporte plegable de aluminio para escritorio." },
  { slug: "taladro-inalambrico", nombre: "Taladro inalámbrico", sector: "ferreteria", unidad: "unidad", cup: 16000, usd: 64, hue: 75, imagen: "p-soporte", descripcion: "Taladro recargable con dos baterías y maletín." },
  { slug: "juego-herramientas", nombre: "Juego de herramientas", sector: "ferreteria", unidad: "juego", cup: 8800, usd: 35, hue: 55, imagen: "p-estuche", descripcion: "Maletín básico de llaves, destornilladores y alicates." },
  { slug: "bateria-auto", nombre: "Batería para auto", sector: "autopartes", unidad: "unidad", cup: 22000, usd: 88, hue: 100, imagen: "p-estuche", descripcion: "Batería libre de mantenimiento con garantía." },
  { slug: "kit-reparacion-bici", nombre: "Kit de reparación de bici", sector: "autopartes", unidad: "kit", cup: 1900, usd: 8, hue: 130, imagen: "p-soporte", descripcion: "Parches, llaves y bomba compacta para bicicleta." },
  { slug: "botiquin-basico", nombre: "Botiquín básico", sector: "salud", unidad: "kit", cup: 2600, usd: 10.5, hue: 355, imagen: "p-estuche", descripcion: "Elementos esenciales de primeros auxilios." },
  { slug: "termometro-digital", nombre: "Termómetro digital", sector: "salud", unidad: "unidad", cup: 1100, usd: 4.5, hue: 180, imagen: "p-soporte", descripcion: "Termómetro infrarrojo de lectura rápida." },
  { slug: "mochila-senderismo", nombre: "Mochila de senderismo", sector: "deportes", unidad: "unidad", cup: 5400, usd: 21, hue: 140, imagen: "p-bolso", descripcion: "Mochila ligera con compartimentos y correas acolchadas." },
  { slug: "pelota-entrenamiento", nombre: "Pelota de entrenamiento", sector: "deportes", unidad: "unidad", cup: 1500, usd: 6, hue: 15, imagen: "p-queso", descripcion: "Pelota resistente para ejercicio y juegos al aire libre." },
  { slug: "rompecabezas-madera", nombre: "Rompecabezas de madera", sector: "juguetes", unidad: "unidad", cup: 1200, usd: 4.8, hue: 280, imagen: "p-estuche", descripcion: "Juego didáctico de piezas de madera lijadas." },
  { slug: "muneca-tela", nombre: "Muñeca de tela", sector: "juguetes", unidad: "unidad", cup: 1600, usd: 6.2, hue: 335, imagen: "p-blusa", descripcion: "Muñeca artesanal cosida a mano con telas suaves." },
  { slug: "collar-reflectivo", nombre: "Collar reflectivo", sector: "mascotas", unidad: "unidad", cup: 650, usd: 2.7, hue: 115, imagen: "p-cinturon", descripcion: "Collar ajustable y visible para paseos nocturnos." },
  { slug: "rascador-gatos", nombre: "Rascador para gatos", sector: "mascotas", unidad: "unidad", cup: 3800, usd: 15, hue: 80, imagen: "p-maceta", descripcion: "Rascador de sisal con plataforma y juguete." },
  { slug: "cuaderno-artesanal", nombre: "Cuaderno artesanal", sector: "libros", unidad: "unidad", cup: 900, usd: 3.6, hue: 295, imagen: "p-inventario", descripcion: "Cuaderno cosido a mano con papel reciclado." },
  { slug: "cuadro-malecon", nombre: "Cuadro Malecón al amanecer", sector: "arte", unidad: "unidad", cup: 11000, usd: 45, hue: 330, imagen: "p-fotografia", descripcion: "Obra gráfica firmada por su autora." },
  { slug: "panel-solar-portatil", nombre: "Panel solar portátil", sector: "energia", unidad: "unidad", cup: 17500, usd: 70, hue: 50, imagen: "p-soporte", descripcion: "Panel plegable con salida USB para carga." },
  { slug: "linterna-recargable", nombre: "Linterna recargable", sector: "energia", unidad: "unidad", cup: 1900, usd: 7.8, hue: 60, imagen: "p-estuche", descripcion: "Linterna LED recargable de larga autonomía." },
  { slug: "noche-cabana", nombre: "Noche en cabaña", sector: "turismo", unidad: "noche", cup: 12000, usd: 48, hue: 145, imagen: "p-nube", descripcion: "Estancia con desayuno y senderos guiados." },
  { slug: "excursion-guiada", nombre: "Excursión guiada", sector: "turismo", unidad: "persona", cup: 5500, usd: 22, hue: 120, imagen: "p-reparto", descripcion: "Recorrido guiado por senderos y sitios históricos." },
  { slug: "servicio-general", nombre: "Servicio general", sector: "otros", unidad: "servicio", cup: 1500, usd: 6, hue: 200, imagen: "p-generica", descripcion: "Atención personalizada según necesidad del cliente." },
];

const VARIANTES = [
  "Estándar", "Premium", "Económico", "Familiar", "Pack doble", "Selección",
  "Edición especial", "Compacto", "Grande", "Kit completo", "Talla M", "Talla L",
  "Talla XL", "Unidad", "Pack x3", "Pack x5", "Caja", "Bolsillo", "Profesional",
  "Básico", "Reforzado", "Temporada", "Limitado", "Personalizado",
];

const MAX_LOTE = 200;
const CONCURRENCIA_IMAGENES = 16;

function hashUuid(texto) {
  const h = createHash("sha1").update(texto).digest("hex");
  const variante = (
    (parseInt(h.slice(16, 18), 16) & 0x3f) |
    0x80
  )
    .toString(16)
    .padStart(2, "0");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-${variante}${h.slice(18, 20)}-${h.slice(20, 32)}`;
}

function escaparXml(texto) {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function svgAvatar(vendedor) {
  const h = vendedor.hue;
  const iniciales = vendedor.nombre
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p.charAt(0).toUpperCase())
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="480" height="480" viewBox="0 0 480 480">
  <defs>
    <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(${h} 62% 84%)"/>
      <stop offset="1" stop-color="hsl(${(h + 38) % 360} 52% 58%)"/>
    </linearGradient>
  </defs>
  <rect width="480" height="480" fill="url(#g)"/>
  <circle cx="380" cy="100" r="130" fill="hsl(${(h + 60) % 360} 70% 78%)" opacity=".55"/>
  <text x="240" y="292" text-anchor="middle" font-family="Georgia, serif" font-size="172" font-weight="700" fill="hsl(${h} 46% 20%)">${escaparXml(
    iniciales
  )}</text>
</svg>`;
}

async function rest(ruta, opciones = {}) {
  const res = await fetch(`${URL_BASE}${ruta}`, {
    ...opciones,
    headers: {
      ...CABECERAS,
      ...(opciones.body ? { "Content-Type": "application/json" } : {}),
      ...(opciones.headers ?? {}),
    },
    signal: AbortSignal.timeout(120000),
  });
  if (!res.ok) {
    const detalle = await res.text();
    throw new Error(`${opciones.method ?? "GET"} ${ruta}: ${res.status} ${detalle.slice(0, 300)}`);
  }
  if (res.status === 204) return null;
  const texto = await res.text();
  return texto ? JSON.parse(texto) : null;
}

async function listarUsuarios() {
  const usuarios = [];
  for (let pagina = 1; ; pagina += 1) {
    const json = await rest(`/auth/v1/admin/users?page=${pagina}&per_page=100`);
    const lote = json.users ?? [];
    usuarios.push(...lote);
    if (lote.length < 100) break;
  }
  return usuarios;
}

async function asegurarUsuario(vendedor, usuarios) {
  const existente = usuarios.find((u) => u.email === vendedor.email);
  if (existente) return existente.id;

  const res = await fetch(`${URL_BASE}/auth/v1/admin/users`, {
    method: "POST",
    headers: { ...CABECERAS, "Content-Type": "application/json" },
    body: JSON.stringify({
      email: vendedor.email,
      password: `Pegaso-${randomUUID()}-Aa1!`,
      email_confirm: true,
      user_metadata: { nombre_tienda: vendedor.nombre, demo: true },
    }),
  });
  const texto = await res.text();
  if (!res.ok) {
    if (res.status === 422) {
      const actuales = await listarUsuarios();
      const encontrado = actuales.find((u) => u.email === vendedor.email);
      if (encontrado) return encontrado.id;
    }
    throw new Error(`crear usuario ${vendedor.email}: ${res.status} ${texto.slice(0, 300)}`);
  }
  return JSON.parse(texto).id;
}

function urlPublica(destino) {
  return `${URL_BASE}/storage/v1/object/public/fotos/${destino
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

async function subirWebp(destino, buffer, intento = 1) {
  if (process.env.SEED_REUSE_UPLOADS === "1") {
    const existente = await fetch(
      `${URL_BASE}/storage/v1/object/fotos/${encodeURIComponent(destino)}`,
      { method: "HEAD", headers: CABECERAS }
    );
    if (existente.ok) {
      return { url: urlPublica(destino), peso: buffer.length };
    }
  }
  let res;
  try {
    res = await fetch(
      `${URL_BASE}/storage/v1/object/fotos/${encodeURIComponent(destino)}`,
      {
        method: "POST",
        headers: {
          ...CABECERAS,
          "Content-Type": "image/webp",
          "x-upsert": "true",
          "cache-control": "3600",
        },
        body: buffer,
      }
    );
  } catch (error) {
    if (intento < 3) {
      await new Promise((r) => setTimeout(r, 600 * intento));
      return subirWebp(destino, buffer, intento + 1);
    }
    throw error;
  }
  if (!res.ok) {
    const detalle = await res.text();
    if (intento < 3 && (res.status === 429 || res.status >= 500)) {
      await new Promise((r) => setTimeout(r, 600 * intento));
      return subirWebp(destino, buffer, intento + 1);
    }
    throw new Error(`storage ${destino}: ${res.status} ${detalle.slice(0, 200)}`);
  }
  return { url: urlPublica(destino), peso: buffer.length };
}

async function mapLimit(lista, limite, fn) {
  const resultado = new Array(lista.length);
  let siguiente = 0;
  let hechos = 0;
  const trabajadores = Array.from(
    { length: Math.min(limite, lista.length) },
    async () => {
      while (true) {
        const i = siguiente;
        siguiente += 1;
        if (i >= lista.length) return;
        resultado[i] = await fn(lista[i], i);
        hechos += 1;
        if (hechos % 200 === 0 || hechos === lista.length) {
          console.log(`imágenes: ${hechos}/${lista.length}`);
        }
      }
    }
  );
  await Promise.all(trabajadores);
  return resultado;
}

async function main() {
  const usuarios = await listarUsuarios();
  const ids = new Map();

  for (const vendedor of VENDEDORES) {
    const id = await asegurarUsuario(vendedor, usuarios);
    ids.set(vendedor.slug, id);
  }

  const slugsDemo = VENDEDORES.map((v) => v.slug);
  const existentes = await rest(
    `/rest/v1/vendedores?select=id,slug&slug=in.(${slugsDemo.join(",")})`
  );
  const idsExistentes = (existentes ?? []).map((v) => v.id);
  if (idsExistentes.length > 0) {
    await rest(
      `/rest/v1/productos?vendedor_id=in.(${idsExistentes.join(",")})`,
      { method: "DELETE" }
    );
  }
  await rest(`/rest/v1/vendedores?slug=in.(${slugsDemo.join(",")})`, {
    method: "DELETE",
  });

  const productos = [];
  const pendientesFoto = [];

  BASES.forEach((base, indiceBase) => {
    for (let variante = 0; variante < VARIANTES.length; variante += 1) {
      const indice = indiceBase * VARIANTES.length + variante;
      const vendedor = VENDEDORES[(indice * 7 + 3) % VENDEDORES.length];
      const nombreVariante = VARIANTES[variante];
      const factor = 0.85 + (variante % 7) * 0.06;
      const esUsd = (indice + indiceBase) % 4 === 0;
      const esOferta = variante % 5 === 0;
      const condicion = variante === 11 ? "usado" : variante === 13 ? "reacondicionado" : "nuevo";
      const slug = `${base.slug}-${String(variante + 1).padStart(2, "0")}`;
      const id = hashUuid(`producto:${slug}`);
      const nombre = `${base.nombre} · ${nombreVariante}`;
      const descripcion = `${base.descripcion} Presentación: ${nombreVariante.toLowerCase()} (${base.unidad}).`;
      const precioCup = Math.max(5, Math.round((base.cup * factor) / 5) * 5);
      const precioUsd = Math.max(0.5, Math.round(base.usd * factor * 100) / 100);
      const precioAnteriorCup = esOferta
        ? Math.ceil((precioCup * 1.18) / 5) * 5
        : null;
      const precioAnteriorUsd = esOferta
        ? Math.round(precioUsd * 1.18 * 100) / 100
        : null;
      const etiquetas = ["demo"];
      if (esOferta) etiquetas.push("oferta");
      if (variante === 17) etiquetas.push("exclusivo");

      productos.push({
        id,
        slug,
        nombre,
        descripcion,
        moneda: esUsd ? "USD" : "CUP",
        precio_cup: esUsd ? 0 : precioCup,
        precio_usd: esUsd ? precioUsd : null,
        precio_anterior_cup: esUsd ? null : precioAnteriorCup,
        precio_anterior_usd: esUsd ? precioAnteriorUsd : null,
        sector: base.sector,
        destacado: variante === 0 || (indice % 53 === 0),
        hue: (base.hue + variante * 11) % 360,
        vendedor_id: ids.get(vendedor.slug),
        condicion,
        envio_disponible: variante % 4 !== 0,
        garantia_dias: variante % 3 === 0 ? 30 : variante % 3 === 1 ? 15 : null,
        etiquetas,
        created_at: new Date(Date.now() - indice * 53 * 60_000).toISOString(),
      });
      pendientesFoto.push({
        id: hashUuid(`foto:${slug}`),
        producto_id: id,
        nombre_producto: nombre,
        slug,
        vendedor: vendedor.slug,
        imagen: base.imagen,
      });
    }
  });

  if (productos.length !== 1200) {
    throw new Error(`Se esperaban 1200 productos y se generaron ${productos.length}`);
  }

  const ordenVendedores = VENDEDORES.map((v) => ({
    ...v,
    sector: productos.find((p) => p.vendedor_id === ids.get(v.slug))?.sector ?? "otros",
  }));

  for (const vendedor of ordenVendedores) {
    const avatarSvg = svgAvatar(vendedor);
    const avatarBuffer = await sharp(Buffer.from(avatarSvg)).webp({ quality: 82 }).toBuffer();
    const avatar = await subirWebp(`demo/${vendedor.slug}/avatar.webp`, avatarBuffer);
    const fila = {
      id: ids.get(vendedor.slug),
      slug: vendedor.slug,
      nombre: vendedor.nombre,
      sector: vendedor.sector,
      provincia: vendedor.provincia,
      municipio: vendedor.municipio,
      descripcion: vendedor.descripcion,
      verificacion: "verificado",
      foto_url: avatar.url,
      telefono: vendedor.telefono,
      direccion: vendedor.direccion,
      lat: vendedor.lat,
      lng: vendedor.lng,
    };
    await rest("/rest/v1/vendedores?on_conflict=id", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify(fila),
    });
    console.log(`vendedor: ${vendedor.nombre}`);
  }

  const buffers = new Map();
  for (const imagen of new Set(pendientesFoto.map((f) => f.imagen))) {
    const ruta = path.join(RAIZ, "public", "img", `${imagen}.avif`);
    const original = await readFile(ruta);
    const meta = await sharp(original).metadata();
    const variante = (max, quality) =>
      sharp(original)
        .rotate()
        .resize({
          width: max,
          height: max,
          fit: "inside",
          withoutEnlargement: true,
        })
        .webp({ quality })
        .toBuffer();
    const [full, card, thumb] = await Promise.all([
      variante(1280, 78),
      variante(640, 75),
      variante(320, 70),
    ]);
    buffers.set(imagen, {
      full,
      card,
      thumb,
      ancho: meta.width ?? 640,
      alto: meta.height ?? 480,
    });
  }
  console.log(`portadas base listas: ${buffers.size}`);

  const fotos = await mapLimit(pendientesFoto, CONCURRENCIA_IMAGENES, async (foto) => {
    const base = `demo/${foto.vendedor}/${foto.slug}`;
    const [full, card, thumb] = await Promise.all([
      subirWebp(`${base}.webp`, buffers.get(foto.imagen).full),
      subirWebp(`${base}-card.webp`, buffers.get(foto.imagen).card),
      subirWebp(`${base}-thumb.webp`, buffers.get(foto.imagen).thumb),
    ]);
    return {
      id: foto.id,
      producto_id: foto.producto_id,
      nombre_producto: foto.nombre_producto,
      url: full.url,
      card_url: card.url,
      thumb_url: thumb.url,
      peso_bytes: full.peso,
      ancho: buffers.get(foto.imagen).ancho,
      alto: buffers.get(foto.imagen).alto,
      estado: "sincronizada",
    };
  });

  for (let i = 0; i < productos.length; i += MAX_LOTE) {
    await rest("/rest/v1/productos", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify(productos.slice(i, i + MAX_LOTE)),
    });
    console.log(`productos insertados: ${Math.min(i + MAX_LOTE, productos.length)}/${productos.length}`);
  }
  for (let i = 0; i < fotos.length; i += MAX_LOTE) {
    await rest("/rest/v1/fotos", {
      method: "POST",
      headers: { Prefer: "return=minimal" },
      body: JSON.stringify(fotos.slice(i, i + MAX_LOTE)),
    });
  }

  console.log(
    `listo: ${VENDEDORES.length} vendedores, ${productos.length} productos y ${fotos.length} fotos`
  );
  console.log("Los vendedores demo usan correos @pegaso.test y contraseñas aleatorias.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
