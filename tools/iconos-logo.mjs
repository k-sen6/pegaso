// Regenera la marca (glifos, PWA y favicon) desde los PNG oficiales en public/brand.
// Uso: node tools/iconos-logo.mjs
import { writeFileSync } from "node:fs";
import sharp from "sharp";
import { extraerGlifo, glifoEscalado, glifoTintado, mascara } from "./marca.mjs";

const SRC = "public/brand/pegaso-oscuro.png";
const BG = "#081015";
const TINTE_CLARO = "#2f6f68";
const TINTE_OSCURO = "#74c3ba";

const { buffer: GLIFO } = await extraerGlifo(SRC);

async function icono(
  size,
  { fondo = null, padding = 0.16, radio = 0, tinte = null } = {}
) {
  const interior = Math.max(1, Math.round(size * (1 - padding * 2)));
  const glifo = tinte
    ? await glifoTintado(GLIFO, tinte, interior)
    : await glifoEscalado(GLIFO, interior);
  let img = await sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: fondo ?? { r: 0, g: 0, b: 0, alpha: 0 },
    },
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

// Glifos libres (fondo transparente) que usa el logo dentro de la app.
escribir(
  "public/brand/pegaso-glifo-claro.png",
  await icono(256, { tinte: TINTE_CLARO, padding: 0.02 })
);
escribir(
  "public/brand/pegaso-glifo-oscuro.png",
  await icono(256, { tinte: TINTE_OSCURO, padding: 0.02 })
);

// Iconos PWA: opacos (requisito de instalación y de iOS).
escribir("public/icons/icon-192.png", await icono(192, { fondo: BG, padding: 0.16 }));
escribir("public/icons/icon-512.png", await icono(512, { fondo: BG, padding: 0.16 }));
escribir(
  "public/icons/icon-maskable.png",
  await icono(432, { fondo: BG, padding: 0.23 })
);
escribir(
  "public/icons/apple-touch-icon.png",
  await icono(180, { fondo: BG, padding: 0.16 })
);

// Favicon: glifo libre con transparencia, variante por tema del sistema.
escribir(
  "public/icons/favicon-light-32.png",
  await icono(32, { tinte: TINTE_CLARO, padding: 0.04 })
);
escribir(
  "public/icons/favicon-dark-32.png",
  await icono(32, { tinte: TINTE_OSCURO, padding: 0.04 })
);

// ICO multi-tamaño (16/32/48) con glifo libre: se ve en cualquier pestaña.
const tamanos = [16, 32, 48];
const pngs = [];
for (const s of tamanos) {
  pngs.push(await icono(s, { tinte: TINTE_CLARO, padding: 0.04 }));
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
