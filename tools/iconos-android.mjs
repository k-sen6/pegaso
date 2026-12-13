// Genera iconos adaptativos, legacy, monocromo y splash de Android desde la
// marca oficial (public/brand). Uso: node tools/iconos-android.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { extraerGlifo, glifoEscalado } from "./marca.mjs";

const SRC = "public/brand/pegaso-claro.png";
const ICON_BG = "#FEFEFE";
const SPLASH_BG = "#081015";

const { buffer: GLIFO, teal: TEAL } = await extraerGlifo(SRC);

// Icono legacy: lienzo claro con el glifo centrado (sin máscaras propias; el
// launcher decide la forma final).
async function tile(size, { padding = 0.12 } = {}) {
  const interior = Math.round(size * (1 - padding * 2));
  const glifo = await glifoEscalado(GLIFO, interior);
  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: ICON_BG,
    },
  })
    .composite([{ input: glifo, gravity: "center" }])
    .png()
    .toBuffer();
}

// Contenido adaptativo: cabe dentro de la zona segura (círculo de 66dp del
// lienzo de 108dp), así ningún launcher recorta el caballo.
async function foreground(size) {
  const glifo = await glifoEscalado(GLIFO, Math.round(size * 0.5));
  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite([{ input: glifo, gravity: "center" }])
    .png()
    .toBuffer();
}

async function monocromo(size) {
  const glifo = await glifoEscalado(GLIFO, Math.round(size * 0.5));
  return sharp({
    create: {
      width: size,
      height: size,
      channels: 4,
      background: { r: 255, g: 255, b: 255, alpha: 1 },
    },
  })
    .composite([{ input: glifo, gravity: "center", blend: "dest-in" }])
    .png()
    .toBuffer();
}

async function splash(ancho, alto, factor = 0.3) {
  const lado = Math.round(Math.min(ancho, alto) * factor);
  const glifo = await glifoEscalado(GLIFO, lado);
  const brillo = Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${ancho}" height="${alto}" viewBox="0 0 ${ancho} ${alto}"><circle cx="${ancho / 2}" cy="${alto / 2}" r="${lado * 1.2}" fill="${TEAL}" opacity="0.10"/></svg>`
  );
  return sharp({ create: { width: ancho, height: alto, channels: 4, background: SPLASH_BG } })
    .composite([
      { input: brillo, top: 0, left: 0 },
      { input: glifo, gravity: "center" },
    ])
    .png()
    .toBuffer();
}

function png(buf, ruta) {
  mkdirSync(ruta.slice(0, ruta.lastIndexOf("/")), { recursive: true });
  writeFileSync(ruta, buf);
}

const DENSIDADES = [
  ["mdpi", 1],
  ["hdpi", 1.5],
  ["xhdpi", 2],
  ["xxhdpi", 3],
  ["xxxhdpi", 4],
];

const base = "android/app/src/main/res";

for (const [dens, factor] of DENSIDADES) {
  const legacy = Math.round(48 * factor);
  png(await tile(legacy), `${base}/mipmap-${dens}/ic_launcher.png`);
  png(await tile(legacy), `${base}/mipmap-${dens}/ic_launcher_round.png`);
  const fg = Math.round(108 * factor);
  png(await foreground(fg), `${base}/mipmap-${dens}/ic_launcher_foreground.png`);
  png(await monocromo(fg), `${base}/mipmap-${dens}/ic_launcher_monochrome.png`);
}

const SPLASH = {
  mdpi: [320, 480],
  hdpi: [480, 800],
  xhdpi: [720, 1280],
  xxhdpi: [960, 1600],
  xxxhdpi: [1280, 1920],
};

for (const [dens, [w, h]] of Object.entries(SPLASH)) {
  png(await splash(w, h), `${base}/drawable-port-${dens}/splash.png`);
  png(await splash(h, w), `${base}/drawable-land-${dens}/splash.png`);
}

png(await splash(1080, 1920), `${base}/drawable/splash.png`);
png(await glifoEscalado(GLIFO, 512), `${base}/drawable/splash_logo.png`);

writeFileSync(
  `${base}/drawable/ic_launcher_background.xml`,
  `<?xml version="1.0" encoding="utf-8"?>
<shape xmlns:android="http://schemas.android.com/apk/res/android" android:shape="rectangle">
  <solid android:color="#FEFEFE"/>
</shape>
`
);

for (const nombre of ["ic_launcher.xml", "ic_launcher_round.xml"]) {
  writeFileSync(
    `${base}/mipmap-anydpi-v26/${nombre}`,
    `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
  <background android:drawable="@drawable/ic_launcher_background"/>
  <foreground android:drawable="@mipmap/ic_launcher_foreground"/>
  <monochrome android:drawable="@mipmap/ic_launcher_monochrome"/>
</adaptive-icon>
`
  );
}

console.log(`ok iconos libres, monocromo y splash de Android (teal ${TEAL})`);
