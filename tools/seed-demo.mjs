// Siembra datos de demostración en Supabase (vendedores, productos y fotos).
//
// Uso:
//   SUPABASE_SERVICE_KEY=eyJ... npm run seed:demo
//
// Crea (o reutiliza) cuentas de auth para que los vendedores tengan un id real,
// reemplaza sus productos de demo y sube portadas SVG al bucket `fotos`.
// No borra vendedores ni productos que no pertenezcan a esta semilla.

import { createHash, randomUUID } from "node:crypto";
import sharp from "sharp";

const URL_BASE =
  process.env.SUPABASE_URL ?? "https://guptzbnzkprdrgilrdrx.supabase.co";
const KEY = process.env.SUPABASE_SERVICE_KEY;
if (!KEY) throw new Error("Falta SUPABASE_SERVICE_KEY");

const CABECERAS = {
  apikey: KEY,
  Authorization: `Bearer ${KEY}`,
};

const VENDEDORES = [
  {
    slug: "finca-la-palmera",
    email: "demo.finca@pegaso.test",
    nombre: "Finca La Palmera",
    sector: "agroalimentario",
    provincia: "Pinar del Río",
    municipio: "Viñales",
    descripcion:
      "Frutas, café y miel de la finca familiar. Cosecha de la semana y entrega coordinada por WhatsApp.",
    telefono: "+53 5 000 0101",
    direccion: "Carretera a Viñales, km 4, Pinar del Río",
    lat: 22.6187,
    lng: -83.7069,
    hue: 48,
  },
  {
    slug: "aurora-textiles",
    email: "demo.aurora@pegaso.test",
    nombre: "Aurora Textiles",
    sector: "textil",
    provincia: "Villa Clara",
    municipio: "Santa Clara",
    descripcion:
      "Guayaberas, manteles y piezas de lino cosidas a mano en talleres pequeños.",
    telefono: "+53 5 000 0102",
    direccion: "Calle Marta Abreu 218, Santa Clara",
    lat: 22.4067,
    lng: -79.9647,
    hue: 205,
  },
  {
    slug: "tecnohabana",
    email: "demo.tecnohabana@pegaso.test",
    nombre: "TecnoHabana",
    sector: "electronica",
    provincia: "La Habana",
    municipio: "Centro Habana",
    descripcion:
      "Accesorios y equipos probados antes de publicar. Garantía de tienda y soporte por WhatsApp.",
    telefono: "+53 5 000 0103",
    direccion: "San Rafael 415, Centro Habana",
    lat: 23.1375,
    lng: -82.3725,
    hue: 255,
  },
  {
    slug: "casa-roble",
    email: "demo.casaroble@pegaso.test",
    nombre: "Casa Roble",
    sector: "hogar",
    provincia: "Matanzas",
    municipio: "Cárdenas",
    descripcion:
      "Utensilios, textiles y detalles para la casa. Piezas duraderas, sin lujos innecesarios.",
    telefono: "+53 5 000 0104",
    direccion: "Calle Calzada 90, Cárdenas",
    lat: 23.0366,
    lng: -81.2036,
    hue: 28,
  },
  {
    slug: "estudio-maleza",
    email: "demo.maleza@pegaso.test",
    nombre: "Estudio Maleza",
    sector: "arte",
    provincia: "Santiago de Cuba",
    municipio: "Santiago de Cuba",
    descripcion:
      "Obra gráfica, cerámica y objetos de taller. Piezas únicas firmadas por sus autores.",
    telefono: "+53 5 000 0105",
    direccion: "Calle Bartolomé Masó 156, Santiago de Cuba",
    lat: 20.0247,
    lng: -75.8213,
    hue: 330,
  },
  {
    slug: "patio-animal",
    email: "demo.patioanimal@pegaso.test",
    nombre: "Patio Animal",
    sector: "mascotas",
    provincia: "La Habana",
    municipio: "Plaza de la Revolución",
    descripcion:
      "Alimento, juguetes y accesorios para perros y gatos. Asesoría antes de comprar.",
    telefono: "+53 5 000 0106",
    direccion: "Calle 23, Vedado, La Habana",
    lat: 23.1136,
    lng: -82.3914,
    hue: 120,
  },
  {
    slug: "brisa-y-miel",
    email: "demo.brisa@pegaso.test",
    nombre: "Brisa y Miel",
    sector: "belleza",
    provincia: "Holguín",
    municipio: "Holguín",
    descripcion:
      "Cuidado personal con ingredientes sencillos: aceites, cremas y kits de viaje.",
    telefono: "+53 5 000 0107",
    direccion: "Calle Maceo 302, Holguín",
    lat: 20.8872,
    lng: -76.2631,
    hue: 18,
  },
  {
    slug: "ruta-verde",
    email: "demo.rutaverde@pegaso.test",
    nombre: "Ruta Verde",
    sector: "turismo",
    provincia: "Granma",
    municipio: "Bayamo",
    descripcion:
      "Cabañas, caminatas y equipo básico para conocer la Sierra Maestra con guías locales.",
    telefono: "+53 5 000 0108",
    direccion: "Carretera a Guisa, Bayamo",
    lat: 20.3818,
    lng: -76.6411,
    hue: 140,
  },
  {
    slug: "taller-guajiro",
    email: "demo.taller@pegaso.test",
    nombre: "Taller Guajiro",
    sector: "ferreteria",
    provincia: "Camagüey",
    municipio: "Camagüey",
    descripcion:
      "Herramientas, repuestos y soluciones prácticas para mantener la casa y la bicicleta andando.",
    telefono: "+53 5 000 0109",
    direccion: "Avenida Finlay 88, Camagüey",
    lat: 21.3808,
    lng: -77.9169,
    hue: 80,
  },
  {
    slug: "papel-y-tinta",
    email: "demo.papel@pegaso.test",
    nombre: "Papel y Tinta",
    sector: "libros",
    provincia: "Las Tunas",
    municipio: "Las Tunas",
    descripcion:
      "Cuadernos, libros usados y juguetes de madera. Ideal para regalar sin gastar de más.",
    telefono: "+53 5 000 0110",
    direccion: "Calle Francisco Vega 54, Las Tunas",
    lat: 20.9616,
    lng: -77.0733,
    hue: 295,
  },
];

const PRODUCTOS = [
  {
    slug: "mango-criollo-1-kg",
    vendedor: "finca-la-palmera",
    nombre: "Mango criollo 1 kg",
    descripcion:
      "Mango de temporada recogido en Viñales. Se entrega maduro para consumir en dos o tres días.",
    sector: "agroalimentario",
    moneda: "CUP",
    precio_cup: 850,
    precio_anterior_cup: 1000,
    condicion: "nuevo",
    hue: 45,
    destacado: true,
    envio_disponible: true,
    garantia_dias: null,
    valoracion_promedio: 4.8,
    valoraciones_count: 24,
    etiquetas: ["demo", "temporada"],
  },
  {
    slug: "aguacate-criollo-1-kg",
    vendedor: "finca-la-palmera",
    nombre: "Aguacate criollo 1 kg",
    descripcion:
      "Aguacate de pulpa cremosa, seleccionado a mano. Precio por kilogramo.",
    sector: "agroalimentario",
    moneda: "USD",
    precio_usd: 3.5,
    condicion: "nuevo",
    hue: 95,
    destacado: false,
    envio_disponible: true,
    garantia_dias: null,
    valoracion_promedio: 4.6,
    valoraciones_count: 11,
    etiquetas: ["demo", "fresco"],
  },
  {
    slug: "miel-de-abeja-500-ml",
    vendedor: "finca-la-palmera",
    nombre: "Miel de abeja 500 ml",
    descripcion:
      "Miel de flores de la zona, filtrada en frío. Frasco de vidrio con tapa hermética.",
    sector: "agroalimentario",
    moneda: "CUP",
    precio_cup: 2500,
    condicion: "nuevo",
    hue: 38,
    destacado: true,
    envio_disponible: true,
    garantia_dias: null,
    valoracion_promedio: 4.9,
    valoraciones_count: 32,
    etiquetas: ["demo", "artesanal"],
  },
  {
    slug: "cafe-serrano-250-g",
    vendedor: "finca-la-palmera",
    nombre: "Café serrano 250 g",
    descripcion:
      "Café tostado y molido en la finca. Notas de cacao y panela, tueste medio.",
    sector: "agroalimentario",
    moneda: "USD",
    precio_usd: 4.2,
    precio_anterior_usd: 5,
    condicion: "nuevo",
    hue: 25,
    destacado: false,
    envio_disponible: true,
    garantia_dias: null,
    valoracion_promedio: 4.7,
    valoraciones_count: 18,
    etiquetas: ["demo", "cafe"],
  },
  {
    slug: "guayabera-de-lino",
    vendedor: "aurora-textiles",
    nombre: "Guayabera de lino",
    descripcion:
      "Guayabera de lino con cuatro bolsillos, corte clásico. Tallas M, L y XL.",
    sector: "textil",
    moneda: "CUP",
    precio_cup: 6500,
    precio_anterior_cup: 7800,
    condicion: "nuevo",
    hue: 205,
    destacado: true,
    envio_disponible: true,
    garantia_dias: 30,
    valoracion_promedio: 4.8,
    valoraciones_count: 15,
    etiquetas: ["demo", "hecho-a-mano"],
  },
  {
    slug: "bolso-de-yute",
    vendedor: "aurora-textiles",
    nombre: "Bolso de yute",
    descripcion:
      "Bolso de yute con forro interior y asas reforzadas. Caben libros y compras del día.",
    sector: "textil",
    moneda: "USD",
    precio_usd: 18,
    condicion: "nuevo",
    hue: 35,
    destacado: false,
    envio_disponible: true,
    garantia_dias: 15,
    valoracion_promedio: 4.5,
    valoraciones_count: 8,
    etiquetas: ["demo", "yute"],
  },
  {
    slug: "manteles-bordados",
    vendedor: "aurora-textiles",
    nombre: "Juego de manteles bordados",
    descripcion:
      "Mantel y cuatro servilletas de algodón con bordado floral. Lavar a mano.",
    sector: "textil",
    moneda: "CUP",
    precio_cup: 3500,
    condicion: "nuevo",
    hue: 330,
    destacado: false,
    envio_disponible: true,
    garantia_dias: null,
    valoracion_promedio: 4.7,
    valoraciones_count: 9,
    etiquetas: ["demo", "hogar"],
  },
  {
    slug: "audifonos-bluetooth",
    vendedor: "tecnohabana",
    nombre: "Audífonos Bluetooth",
    descripcion:
      "Audífonos inalámbricos con estuche de carga. Probados uno por uno antes de entregar.",
    sector: "electronica",
    moneda: "USD",
    precio_usd: 22,
    precio_anterior_usd: 28,
    condicion: "nuevo",
    hue: 250,
    destacado: true,
    envio_disponible: true,
    garantia_dias: 30,
    valoracion_promedio: 4.4,
    valoraciones_count: 21,
    etiquetas: ["demo", "audio"],
  },
  {
    slug: "cargador-20w",
    vendedor: "tecnohabana",
    nombre: "Cargador rápido 20 W",
    descripcion:
      "Cargador de pared USB-C de 20 W con protección contra sobrecarga.",
    sector: "electronica",
    moneda: "CUP",
    precio_cup: 4200,
    condicion: "nuevo",
    hue: 210,
    destacado: false,
    envio_disponible: true,
    garantia_dias: 15,
    valoracion_promedio: 4.5,
    valoraciones_count: 17,
    etiquetas: ["demo", "carga"],
  },
  {
    slug: "power-bank-10000",
    vendedor: "tecnohabana",
    nombre: "Power bank 10 000 mAh",
    descripcion:
      "Batería portátil con dos salidas USB. Carga un teléfono dos veces.",
    sector: "electronica",
    moneda: "USD",
    precio_usd: 28,
    condicion: "nuevo",
    hue: 265,
    destacado: false,
    envio_disponible: true,
    garantia_dias: 30,
    valoracion_promedio: 4.6,
    valoraciones_count: 13,
    etiquetas: ["demo", "bateria"],
  },
  {
    slug: "juego-de-sartenes",
    vendedor: "casa-roble",
    nombre: "Juego de sartenes antiadherentes",
    descripcion:
      "Tres sartenes de 20, 24 y 28 cm con base gruesa. Apta para cocina eléctrica.",
    sector: "hogar",
    moneda: "CUP",
    precio_cup: 8900,
    precio_anterior_cup: 10500,
    condicion: "nuevo",
    hue: 15,
    destacado: true,
    envio_disponible: false,
    garantia_dias: 30,
    valoracion_promedio: 4.7,
    valoraciones_count: 12,
    etiquetas: ["demo", "cocina"],
  },
  {
    slug: "lampara-de-mesa",
    vendedor: "casa-roble",
    nombre: "Lámpara de mesa",
    descripcion:
      "Lámpara de lectura con brazo articulado y bombilla LED incluida.",
    sector: "hogar",
    moneda: "USD",
    precio_usd: 16,
    condicion: "nuevo",
    hue: 45,
    destacado: false,
    envio_disponible: true,
    garantia_dias: 15,
    valoracion_promedio: 4.3,
    valoraciones_count: 7,
    etiquetas: ["demo", "luz"],
  },
  {
    slug: "set-de-toallas",
    vendedor: "casa-roble",
    nombre: "Set de toallas de algodón",
    descripcion:
      "Dos toallas de baño y dos de manos en algodón peinado. Colores neutros.",
    sector: "hogar",
    moneda: "CUP",
    precio_cup: 4500,
    condicion: "nuevo",
    hue: 200,
    destacado: false,
    envio_disponible: true,
    garantia_dias: null,
    valoracion_promedio: 4.6,
    valoraciones_count: 10,
    etiquetas: ["demo", "baño"],
  },
  {
    slug: "organizador-de-cocina",
    vendedor: "casa-roble",
    nombre: "Organizador de cocina",
    descripcion:
      "Estante de dos niveles para platos y especias. Ahorra espacio en encimeras pequeñas.",
    sector: "hogar",
    moneda: "CUP",
    precio_cup: 1900,
    condicion: "nuevo",
    hue: 165,
    destacado: false,
    envio_disponible: true,
    garantia_dias: null,
    valoracion_promedio: 4.2,
    valoraciones_count: 6,
    etiquetas: ["demo", "orden"],
  },
  {
    slug: "cuadro-malecon-al-amanecer",
    vendedor: "estudio-maleza",
    nombre: "Cuadro «Malecón al amanecer»",
    descripcion:
      "Obra original en acrílico sobre lienzo, 40 × 50 cm. Firmada por la autora.",
    sector: "arte",
    moneda: "USD",
    precio_usd: 45,
    condicion: "nuevo",
    hue: 330,
    destacado: true,
    envio_disponible: true,
    garantia_dias: null,
    valoracion_promedio: 5,
    valoraciones_count: 4,
    etiquetas: ["demo", "obra-original"],
  },
  {
    slug: "guitarra-acustica",
    vendedor: "estudio-maleza",
    nombre: "Guitarra acústica",
    descripcion:
      "Guitarra de concierto con cuerdas nuevas y estuche blando. Sonido cálido.",
    sector: "arte",
    moneda: "CUP",
    precio_cup: 24000,
    precio_anterior_cup: 28000,
    condicion: "usado",
    hue: 25,
    destacado: false,
    envio_disponible: false,
    garantia_dias: 15,
    valoracion_promedio: 4.8,
    valoraciones_count: 5,
    etiquetas: ["demo", "musica"],
  },
  {
    slug: "ceramica-vidriada",
    vendedor: "estudio-maleza",
    nombre: "Jarrón de cerámica vidriada",
    descripcion:
      "Pieza torneada a mano con esmalte azul verdoso. Cada unidad tiene variaciones.",
    sector: "arte",
    moneda: "CUP",
    precio_cup: 6800,
    condicion: "nuevo",
    hue: 190,
    destacado: false,
    envio_disponible: true,
    garantia_dias: null,
    valoracion_promedio: 4.9,
    valoraciones_count: 8,
    etiquetas: ["demo", "ceramica"],
  },
  {
    slug: "alimento-para-gatos-1-kg",
    vendedor: "patio-animal",
    nombre: "Alimento para gatos 1 kg",
    descripcion:
      "Pienso completo para gatos adultos. Bolsa sellada, fecha de vencimiento visible.",
    sector: "mascotas",
    moneda: "CUP",
    precio_cup: 3200,
    condicion: "nuevo",
    hue: 120,
    destacado: false,
    envio_disponible: true,
    garantia_dias: null,
    valoracion_promedio: 4.5,
    valoraciones_count: 19,
    etiquetas: ["demo", "gatos"],
  },
  {
    slug: "rascador-para-gatos",
    vendedor: "patio-animal",
    nombre: "Rascador para gatos",
    descripcion:
      "Rascador de sisal con plataforma y juguete colgante. Fácil de armar.",
    sector: "mascotas",
    moneda: "USD",
    precio_usd: 19,
    condicion: "nuevo",
    hue: 80,
    destacado: true,
    envio_disponible: false,
    garantia_dias: null,
    valoracion_promedio: 4.4,
    valoraciones_count: 7,
    etiquetas: ["demo", "gatos"],
  },
  {
    slug: "collar-reflectivo",
    vendedor: "patio-animal",
    nombre: "Collar reflectivo",
    descripcion:
      "Collar ajustable con cinta reflectiva. Disponible en talla pequeña y mediana.",
    sector: "mascotas",
    moneda: "CUP",
    precio_cup: 950,
    condicion: "nuevo",
    hue: 50,
    destacado: false,
    envio_disponible: true,
    garantia_dias: null,
    valoracion_promedio: 4.1,
    valoraciones_count: 5,
    etiquetas: ["demo", "perros"],
  },
  {
    slug: "crema-corporal-de-cacao",
    vendedor: "brisa-y-miel",
    nombre: "Crema corporal de cacao",
    descripcion:
      "Crema de textura ligera con manteca de cacao y aceite de coco. 250 ml.",
    sector: "belleza",
    moneda: "CUP",
    precio_cup: 1800,
    condicion: "nuevo",
    hue: 20,
    destacado: false,
    envio_disponible: true,
    garantia_dias: null,
    valoracion_promedio: 4.7,
    valoraciones_count: 14,
    etiquetas: ["demo", "cuidado"],
  },
  {
    slug: "kit-de-cuidado-facial",
    vendedor: "brisa-y-miel",
    nombre: "Kit de cuidado facial",
    descripcion:
      "Limpiador suave, tónico y paño de algodón. Para pieles normales.",
    sector: "belleza",
    moneda: "USD",
    precio_usd: 12,
    condicion: "nuevo",
    hue: 340,
    destacado: true,
    envio_disponible: true,
    garantia_dias: null,
    valoracion_promedio: 4.6,
    valoraciones_count: 9,
    etiquetas: ["demo", "rostro"],
  },
  {
    slug: "botiquin-basico",
    vendedor: "brisa-y-miel",
    nombre: "Botiquín básico de primeros auxilios",
    descripcion:
      "Gasas, vendas, antiséptico y tijeras en un estuche compacto para casa o viaje.",
    sector: "salud",
    moneda: "CUP",
    precio_cup: 2400,
    condicion: "nuevo",
    hue: 0,
    destacado: false,
    envio_disponible: true,
    garantia_dias: null,
    valoracion_promedio: 4.5,
    valoraciones_count: 6,
    etiquetas: ["demo", "salud"],
  },
  {
    slug: "noche-en-cabana",
    vendedor: "ruta-verde",
    nombre: "Noche en cabaña de montaña",
    descripcion:
      "Cabaña para dos personas con desayuno local. Coordinamos transporte desde Bayamo.",
    sector: "turismo",
    moneda: "USD",
    precio_usd: 35,
    condicion: null,
    hue: 140,
    destacado: true,
    envio_disponible: false,
    garantia_dias: null,
    valoracion_promedio: 4.9,
    valoraciones_count: 22,
    etiquetas: ["demo", "alojamiento"],
  },
  {
    slug: "mochila-de-senderismo",
    vendedor: "ruta-verde",
    nombre: "Mochila de senderismo 35 L",
    descripcion:
      "Mochila ligera con espalda ventilada y cubierta de lluvia. Ideal para rutas de un día.",
    sector: "deportes",
    moneda: "CUP",
    precio_cup: 7200,
    condicion: "nuevo",
    hue: 150,
    destacado: false,
    envio_disponible: true,
    garantia_dias: 30,
    valoracion_promedio: 4.6,
    valoraciones_count: 8,
    etiquetas: ["demo", "senderismo"],
  },
  {
    slug: "taladro-inalambrico",
    vendedor: "taller-guajiro",
    nombre: "Taladro inalámbrico",
    descripcion:
      "Taladro de 18 V con dos baterías, cargador y juego de brocas.",
    sector: "ferreteria",
    moneda: "CUP",
    precio_cup: 11500,
    condicion: "nuevo",
    hue: 80,
    destacado: false,
    envio_disponible: false,
    garantia_dias: 30,
    valoracion_promedio: 4.7,
    valoraciones_count: 11,
    etiquetas: ["demo", "herramienta"],
  },
  {
    slug: "panel-solar-portatil",
    vendedor: "taller-guajiro",
    nombre: "Panel solar portátil 20 W",
    descripcion:
      "Panel plegable con salida USB para cargar teléfonos y lámparas durante una emergencia.",
    sector: "energia",
    moneda: "USD",
    precio_usd: 32,
    condicion: "nuevo",
    hue: 55,
    destacado: true,
    envio_disponible: true,
    garantia_dias: 30,
    valoracion_promedio: 4.8,
    valoraciones_count: 10,
    etiquetas: ["demo", "solar"],
  },
  {
    slug: "kit-de-reparacion-de-bicicleta",
    vendedor: "taller-guajiro",
    nombre: "Kit de reparación de bicicleta",
    descripcion:
      "Parches, desmontables, bomba pequeña y llave múltiple. Todo cabe en una bolsa de sillín.",
    sector: "otros",
    moneda: "CUP",
    precio_cup: 3600,
    condicion: "nuevo",
    hue: 100,
    destacado: false,
    envio_disponible: true,
    garantia_dias: null,
    valoracion_promedio: 4.4,
    valoraciones_count: 7,
    etiquetas: ["demo", "bicicleta"],
  },
  {
    slug: "cuaderno-artesanal",
    vendedor: "papel-y-tinta",
    nombre: "Cuaderno artesanal A5",
    descripcion:
      "Cuaderno cosido a mano con papel reciclado y cubierta de cartón. 96 páginas.",
    sector: "libros",
    moneda: "CUP",
    precio_cup: 1200,
    condicion: "nuevo",
    hue: 295,
    destacado: false,
    envio_disponible: true,
    garantia_dias: null,
    valoracion_promedio: 4.8,
    valoraciones_count: 13,
    etiquetas: ["demo", "papeleria"],
  },
  {
    slug: "rompecabezas-de-madera",
    vendedor: "papel-y-tinta",
    nombre: "Rompecabezas de madera",
    descripcion:
      "Rompecabezas de 48 piezas con figuras de animales. Pintura al agua.",
    sector: "juguetes",
    moneda: "CUP",
    precio_cup: 2800,
    condicion: "nuevo",
    hue: 310,
    destacado: false,
    envio_disponible: true,
    garantia_dias: null,
    valoracion_promedio: 4.5,
    valoraciones_count: 5,
    etiquetas: ["demo", "niños"],
  },
];

function hashUuid(texto) {
  const hex = createHash("sha256").update(texto).digest("hex");
  return [
    hex.slice(0, 8),
    hex.slice(8, 12),
    `5${hex.slice(13, 16)}`,
    `a${hex.slice(17, 20)}`,
    hex.slice(20, 32),
  ].join("-");
}

async function rest(ruta, opciones = {}) {
  const res = await fetch(`${URL_BASE}${ruta}`, {
    ...opciones,
    headers: {
      ...CABECERAS,
      "Content-Type": "application/json",
      ...(opciones.headers ?? {}),
    },
  });
  const texto = await res.text();
  if (!res.ok) {
    throw new Error(`${res.status} ${ruta}: ${texto.slice(0, 300)}`);
  }
  return texto ? JSON.parse(texto) : null;
}

async function listarUsuarios() {
  const usuarios = [];
  for (let pagina = 1; pagina <= 10; pagina += 1) {
    const res = await fetch(
      `${URL_BASE}/auth/v1/admin/users?page=${pagina}&per_page=100`,
      { headers: CABECERAS }
    );
    if (!res.ok) throw new Error(`auth ${res.status}: ${await res.text()}`);
    const json = await res.json();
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
      user_metadata: {
        nombre_tienda: vendedor.nombre,
        demo: true,
      },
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

function escaparXml(texto) {
  return texto
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function lineas(texto, maximo = 18, maxLineas = 4) {
  const palabras = texto.split(/\s+/);
  const resultado = [];
  let actual = "";
  for (const palabra of palabras) {
    const siguiente = actual ? `${actual} ${palabra}` : palabra;
    if (siguiente.length > maximo && actual) {
      resultado.push(actual);
      actual = palabra;
    } else {
      actual = siguiente;
    }
  }
  if (actual) resultado.push(actual);
  return resultado.slice(0, maxLineas);
}

function svgProducto(producto, vendedor) {
  const h = producto.hue;
  const fondoA = `hsl(${h} 62% 88%)`;
  const fondoB = `hsl(${(h + 38) % 360} 52% 66%)`;
  const tinta = `hsl(${h} 46% 20%)`;
  const lineasNombre = lineas(producto.nombre);
  const nombre = lineasNombre
    .map(
      (linea, i) =>
        `<tspan x="90" dy="${i === 0 ? 0 : 74}">${escaparXml(linea)}</tspan>`
    )
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1125" viewBox="0 0 900 1125">
  <defs>
    <linearGradient id="fondo" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${fondoA}"/>
      <stop offset="1" stop-color="${fondoB}"/>
    </linearGradient>
  </defs>
  <rect width="900" height="1125" fill="url(#fondo)"/>
  <circle cx="770" cy="180" r="230" fill="hsl(${(h + 60) % 360} 70% 78%)" opacity=".55"/>
  <circle cx="120" cy="960" r="260" fill="hsl(${h} 55% 52%)" opacity=".22"/>
  <path d="M0 760 C 210 650, 480 900, 900 690 L900 1125 L0 1125 Z" fill="hsl(${h} 42% 24%)" opacity=".16"/>
  <rect x="72" y="72" width="756" height="981" rx="46" fill="hsl(0 0% 100%)" opacity=".16"/>
  <text x="90" y="170" font-family="Georgia, serif" font-size="30" letter-spacing="4" fill="${tinta}" opacity=".72">${escaparXml(
    vendedor.nombre.toUpperCase()
  )}</text>
  <text x="90" y="560" font-family="Georgia, serif" font-size="68" font-weight="700" fill="${tinta}">${nombre}</text>
  <text x="90" y="930" font-family="Helvetica, Arial, sans-serif" font-size="26" letter-spacing="3" fill="${tinta}" opacity=".78">${escaparXml(
    producto.sector.toUpperCase()
  )} · DEMO</text>
</svg>`;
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

async function subirSvg(ruta, svg) {
  const destino = ruta.replace(/\.svg$/i, ".webp");
  const webp = await sharp(Buffer.from(svg)).webp({ quality: 82 }).toBuffer();
  const res = await fetch(
    `${URL_BASE}/storage/v1/object/fotos/${encodeURIComponent(destino)}`,
    {
      method: "POST",
      headers: {
        ...CABECERAS,
        "Content-Type": "image/webp",
        "x-upsert": "true",
        "cache-control": "3600",
      },
      body: webp,
    }
  );
  if (!res.ok) {
    const detalle = await res.text();
    throw new Error(`storage ${destino}: ${res.status} ${detalle.slice(0, 200)}`);
  }
  return {
    url: `${URL_BASE}/storage/v1/object/public/fotos/${destino
      .split("/")
      .map(encodeURIComponent)
      .join("/")}`,
    peso: webp.length,
  };
}

async function main() {
  const usuarios = await listarUsuarios();
  const ids = new Map();

  for (const vendedor of VENDEDORES) {
    const id = await asegurarUsuario(vendedor, usuarios);
    ids.set(vendedor.slug, id);

    const avatarSvg = svgAvatar(vendedor);
    const avatar = await subirSvg(`demo/${vendedor.slug}/avatar.svg`, avatarSvg);

    const fila = {
      id,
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

  const idsVendedores = VENDEDORES.map((v) => ids.get(v.slug));
  await rest(
    `/rest/v1/productos?vendedor_id=in.(${idsVendedores.join(",")})`,
    { method: "DELETE" }
  );

  const productos = [];
  const fotos = [];
  for (const [indice, producto] of PRODUCTOS.entries()) {
    const vendedor = VENDEDORES.find((v) => v.slug === producto.vendedor);
    if (!vendedor) throw new Error(`Vendedor desconocido: ${producto.vendedor}`);
    const id = hashUuid(`producto:${producto.slug}`);
    const idFoto = hashUuid(`foto:${producto.slug}`);
    const svg = svgProducto(producto, vendedor);
    const imagen = await subirSvg(`demo/${vendedor.slug}/${producto.slug}.svg`, svg);
    const creado = new Date(Date.now() - indice * 36e5).toISOString();

    productos.push({
      id,
      slug: producto.slug,
      nombre: producto.nombre,
      descripcion: producto.descripcion,
      moneda: producto.moneda,
      precio_cup: producto.moneda === "USD" ? 0 : producto.precio_cup,
      precio_usd: producto.moneda === "USD" ? producto.precio_usd : null,
      precio_anterior_cup:
        producto.moneda === "CUP" ? producto.precio_anterior_cup ?? null : null,
      precio_anterior_usd:
        producto.moneda === "USD" ? producto.precio_anterior_usd ?? null : null,
      sector: producto.sector,
      destacado: producto.destacado,
      hue: producto.hue,
      vendedor_id: ids.get(vendedor.slug),
      condicion: producto.condicion,
      valoracion_promedio: producto.valoracion_promedio,
      valoraciones_count: producto.valoraciones_count,
      envio_disponible: producto.envio_disponible,
      garantia_dias: producto.garantia_dias,
      etiquetas: producto.etiquetas,
      created_at: creado,
    });
    fotos.push({
      id: idFoto,
      producto_id: id,
      nombre_producto: producto.nombre,
      url: imagen.url,
      card_url: imagen.url,
      thumb_url: imagen.url,
      peso_bytes: imagen.peso,
      ancho: 900,
      alto: 1125,
      estado: "sincronizada",
    });
  }

  await rest("/rest/v1/productos", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(productos),
  });
  await rest("/rest/v1/fotos", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify(fotos),
  });

  console.log(
    `listo: ${VENDEDORES.length} vendedores, ${PRODUCTOS.length} productos y ${fotos.length} fotos`
  );
  console.log(
    "Los vendedores demo usan correos @pegaso.test y contraseñas aleatorias."
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
