// Utilidades compartidas para generar la marca desde public/brand.
import sharp from "sharp";

/**
 * Extrae el glifo con fondo transparente a partir de una captura con fondo
 * plano (negro o blanco). Ignora artefactos de borde y devuelve el recorte
 * exacto del caballo, centrado y listo para escalar.
 */
export async function extraerGlifo(src) {
  const { data, info } = await sharp(src)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;

  const esOscuro = await esFondoOscuro(data, width, height, channels);
  const intensidad = (r, g, b) =>
    esOscuro ? Math.max(r, g, b) : 255 - Math.min(r, g, b);

  let sr = 0;
  let sg = 0;
  let sb = 0;
  let n = 0;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * channels;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      if (intensidad(r, g, b) > 60) {
        sr += r;
        sg += g;
        sb += b;
        n += 1;
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (n === 0 || maxX < 0) throw new Error(`No se encontró el glifo en ${src}`);

  const tr = Math.round(sr / n);
  const tg = Math.round(sg / n);
  const tb = Math.round(sb / n);
  const gmax = Math.max(tr, tg, tb) || 1;

  const bw = maxX - minX + 1;
  const bh = maxY - minY + 1;
  const out = Buffer.alloc(bw * bh * 4);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      const i = (y * width + x) * channels;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const m = esOscuro ? Math.max(r, g, b) : 255 - Math.min(r, g, b);
      let a = m / (esOscuro ? gmax : 255 - Math.min(tr, tg, tb));
      a = Math.max(0, Math.min(1, (a - 0.18) / 0.82));
      const o = ((y - minY) * bw + (x - minX)) * 4;
      out[o] = tr;
      out[o + 1] = tg;
      out[o + 2] = tb;
      out[o + 3] = Math.round(a * 255);
    }
  }

  return {
    buffer: await sharp(out, { raw: { width: bw, height: bh, channels: 4 } })
      .png()
      .toBuffer(),
    teal: `#${[tr, tg, tb].map((v) => v.toString(16).padStart(2, "0")).join("")}`,
    width: bw,
    height: bh,
  };
}

async function esFondoOscuro(data, width, height, channels) {
  let suma = 0;
  let n = 0;
  for (let y = 0; y < height; y += 8) {
    for (let x = 0; x < width; x += 8) {
      const i = (y * width + x) * channels;
      suma += (data[i] + data[i + 1] + data[i + 2]) / 3;
      n += 1;
    }
  }
  return suma / n < 128;
}

export async function glifoEscalado(buffer, interior) {
  return sharp(buffer)
    .resize(interior, interior, {
      fit: "contain",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .png()
    .toBuffer();
}

export async function glifoTintado(buffer, color, interior) {
  const escalado = await glifoEscalado(buffer, interior);
  const { data, info } = await sharp(escalado)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { r, g, b } = hexARgb(color);
  for (let i = 0; i < data.length; i += 4) {
    data[i] = r;
    data[i + 1] = g;
    data[i + 2] = b;
  }
  return sharp(data, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .toBuffer();
}

function hexARgb(color) {
  const limpio = color.replace("#", "");
  return {
    r: parseInt(limpio.slice(0, 2), 16),
    g: parseInt(limpio.slice(2, 4), 16),
    b: parseInt(limpio.slice(4, 6), 16),
  };
}

export function mascara(size, radio) {
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><rect width="${size}" height="${size}" rx="${radio}" fill="#fff"/></svg>`
  );
}
