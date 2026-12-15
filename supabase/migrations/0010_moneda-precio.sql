-- Pegaso 0010: precio en CUP o USD, sin conversión interna.
--
-- Cada producto declara la moneda en la que vende. No se guarda una tasa de
-- cambio ni se muestran equivalencias: el comprador ve exactamente la moneda
-- elegida por el vendedor.
--
-- · moneda: 'CUP' (por defecto) o 'USD'.
-- · precio_usd / precio_anterior_usd: solo se usan cuando moneda = 'USD'.
-- · Los productos en USD dejan precio_cup en 0 y precio_anterior_cup en null.
-- · Se conservan las columnas CUP para no romper datos ni la app offline.
--
-- Idempotente: se puede volver a ejecutar sin perder datos.

-- ── 1) Columnas nuevas ───────────────────────────────────────────────────
alter table public.productos
  add column if not exists moneda text not null default 'CUP';
alter table public.productos
  add column if not exists precio_usd numeric(12, 2);
alter table public.productos
  add column if not exists precio_anterior_usd numeric(12, 2);

-- ── 2) Restricciones de coherencia ───────────────────────────────────────
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'productos_moneda_check'
  ) then
    alter table public.productos
      add constraint productos_moneda_check
      check (moneda in ('CUP', 'USD'));
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'productos_precio_usd_check'
  ) then
    alter table public.productos
      add constraint productos_precio_usd_check
      check (precio_usd is null or precio_usd > 0);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'productos_precio_anterior_usd_check'
  ) then
    alter table public.productos
      add constraint productos_precio_anterior_usd_check
      check (
        precio_anterior_usd is null
        or precio_usd is null
        or precio_anterior_usd > precio_usd
      );
  end if;
end;
$$;

-- ── 3) Índices para filtros por moneda y precio ──────────────────────────
create index if not exists productos_moneda_precio_usd_idx
  on public.productos (moneda, precio_usd);
create index if not exists productos_moneda_precio_cup_idx
  on public.productos (moneda, precio_cup);

-- ── 4) Vista del catálogo con las nuevas columnas ────────────────────────
-- CREATE OR REPLACE VIEW solo permite añadir columnas al final; por eso las
-- nuevas van después de foto_full.
create or replace view public.catalogo_productos
with (security_invoker = true)
as
select
  p.id,
  p.slug,
  p.nombre,
  p.descripcion,
  p.precio_cup,
  p.sector,
  p.destacado,
  p.hue,
  p.vendedor_id,
  p.created_at,
  p.updated_at,
  p.precio_anterior_cup,
  p.condicion,
  p.valoracion_promedio,
  p.valoraciones_count,
  p.envio_disponible,
  p.garantia_dias,
  p.etiquetas,
  p.busqueda,
  v.slug as vendedor_slug,
  v.nombre as vendedor_nombre,
  v.sector as vendedor_sector,
  v.provincia,
  v.municipio,
  v.descripcion as vendedor_descripcion,
  v.verificacion,
  v.foto_url as vendedor_foto_url,
  v.telefono,
  v.direccion,
  v.lat,
  v.lng,
  v.created_at as vendedor_created_at,
  f.thumb_url as foto_thumb,
  f.card_url as foto_card,
  f.url as foto_full,
  p.moneda,
  p.precio_usd,
  p.precio_anterior_usd
from public.productos p
join public.vendedores v on v.id = p.vendedor_id
left join lateral (
  select fo.url, fo.card_url, fo.thumb_url
  from public.fotos fo
  where fo.producto_id = p.id
    and fo.estado = 'sincronizada'
    and fo.url is not null
  order by fo.created_at desc
  limit 1
) f on true
where v.verificacion <> 'rechazado';

grant select on public.catalogo_productos to anon, authenticated;
