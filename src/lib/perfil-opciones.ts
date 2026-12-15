export const SECTORES = [
  { valor: "agroalimentario", etiqueta: "Agroalimentario" },
  { valor: "textil", etiqueta: "Textil" },
  { valor: "artesania", etiqueta: "Artesanía" },
  { valor: "servicios", etiqueta: "Servicios" },
  { valor: "tic", etiqueta: "TIC" },
  { valor: "belleza", etiqueta: "Belleza y cuidado" },
  { valor: "hogar", etiqueta: "Hogar y limpieza" },
  { valor: "muebles", etiqueta: "Muebles y decoración" },
  { valor: "electrodomesticos", etiqueta: "Electrodomésticos" },
  { valor: "electronica", etiqueta: "Electrónica y telefonía" },
  { valor: "ferreteria", etiqueta: "Ferretería y construcción" },
  { valor: "autopartes", etiqueta: "Autopartes y transporte" },
  { valor: "salud", etiqueta: "Salud y bienestar" },
  { valor: "deportes", etiqueta: "Deportes y aire libre" },
  { valor: "juguetes", etiqueta: "Juguetes y juegos" },
  { valor: "mascotas", etiqueta: "Mascotas" },
  { valor: "libros", etiqueta: "Libros y papelería" },
  { valor: "arte", etiqueta: "Arte e instrumentos" },
  { valor: "energia", etiqueta: "Energía y equipos" },
  { valor: "turismo", etiqueta: "Turismo y alojamiento" },
  { valor: "otros", etiqueta: "Otros" },
] as const;

export const PROVINCIAS = [
  "Pinar del Río",
  "Artemisa",
  "La Habana",
  "Mayabeque",
  "Matanzas",
  "Cienfuegos",
  "Villa Clara",
  "Sancti Spíritus",
  "Ciego de Ávila",
  "Camagüey",
  "Las Tunas",
  "Holguín",
  "Granma",
  "Santiago de Cuba",
  "Guantánamo",
  "Isla de la Juventud",
] as const;

export const MUNICIPIOS_LA_HABANA = [
  "Arroyo Naranjo",
  "Boyeros",
  "Centro Habana",
  "Cerro",
  "Cotorro",
  "Diez de Octubre",
  "Guanabacoa",
  "Habana del Este",
  "Habana Vieja",
  "La Lisa",
  "Marianao",
  "Playa",
  "Plaza de la Revolución",
  "Regla",
  "San Miguel del Padrón",
] as const;

export const SECTOR_LABELS: Record<string, string> = Object.fromEntries(
  SECTORES.map((s) => [s.valor, s.etiqueta])
);
