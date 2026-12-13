// Regenera la marca (PWA + favicon) a partir de los PNG oficiales en public/brand.
// Uso: node tools/iconos-logo.mjs
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { extraerGlifo, glifoEscalado, mascara } from "./marca.mjs";

const SRC = "public/brand/pegaso-oscuro.png";
const BG = "#0B141A";
const LIGHT_BG = "#FEFEFE";

const { buffer: GLIFO } = await extraerGlifo(SRC);

async function icono(size, { fondo, padding = 0.18, radio = 0.22 }) {
  const interior = Math.max(1, Math.round(size * (1 - padding * 2)));
  const glifo = await glifoEscalado(GLIFO, interior);
  let img = await sharp({
    create: { width: size, height: size, channels: 4, background: fondo },
  })
    .composite([{ input: glifo, gravity: "center" }])
    .png()
    .toBuffer();
  if (radio > 0) {
    img = await sharp(img)
      .composite([{ input: mascara(size, Math.round(size * radio)), blend: "dest-in" }])
      .png()
      .toBuffer();
  }
  return img;
}

function escribir(ruta, buf) {
  writeFileSync(ruta, buf);
  console.log(`ok ${ruta} (${(buf.length / 1024).toFixed(1)} KB)`);
}

escribir("public/icons/icon-192.png", await icono(192, { fondo: BG, padding: 0.16, radio: 0 }));
escribir("public/icons/icon-512.png", await icono(512, { fondo: BG, padding: 0.16, radio: 0 }));
escribir(
  "public/icons/icon-maskable.png",
  await icono(432, { fondo: BG, padding: 0.23, radio: 0 })
);
escribir(
  "public/icons/apple-touch-icon.png",
  await icono(180, { fondo: BG, padding: 0.16, radio: 0 })
);

escribir(
  "public/icons/favicon-light-32.png",
  await icono(32, { fondo: LIGHT_BG, padding: 0.14 })
);
escribir(
  "public/icons/favicon-dark-32.png",
  await icono(32, { fondo: BG, padding: 0.14 })
);

// ICO multi-tamaño (16/32/48) con la variante clara: se ve en pestañas claras y oscuras.
const tamanos = [16, 32, 48];
const pngs = [];
for (const s of tamanos) {
  pngs.push(await icono(s, { fondo: LIGHT_BG, padding: 0.12, radio: 0.2 }));
}
const cabecera = Buffer.alloc(6);
cabecera.writeUInt16LE(0, 0);
cabecera.writeUInt16LE(1, 2);
cabecera.writeUInt16LE(pngs.length, 4);
const entradas = Buffer.alloc(16 * pngs.length);
let offset = 6 + entradas.length;
pngs.forEach((png, i) => {
  const base = i * 16;
  entradas[base] = tamanos[i];
  entradas[base + 1] = tamanos[i];
  entradas[base + 2] = 0;
  entradas[base + 3] = 0;
  entradas.writeUInt16LE(1, base + 4);
  entradas.writeUInt16LE(32, base + 6);
  entradas.writeUInt32LE(png.length, base + 8);
  entradas.writeUInt32LE(offset, base + 12);
  offset += png.length;
});
escribir("src/app/favicon.ico", Buffer.concat([cabecera, entradas, ...pngs]));
