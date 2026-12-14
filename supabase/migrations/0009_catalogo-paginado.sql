-- Pegaso 0009: catálogo paginado, búsqueda sin acentos y blindaje.
--
-- · Vista `catalogo_productos` (producto + vendedor + portada) para paginar
--   sin traer todo el catálogo.
-- · Columna generada `busqueda` (minúsculas, sin acentos) + índice trigram.
-- · Índices de orden/filtro y `updated_at` para sincronización incremental.
-- · Vistas auxiliares de provincias y vendedores con conteo.
-- · Límites y campos privilegiados protegidos en el servidor.
-- · Cuota de tamaño/MIME del bucket `fotos`.
--
-- Idempotente: se puede volver a ejecutar sin perder datos.

-- ── 1) Búsqueda normalizada ───────────────────────────────────────────────
alter table public.productos
  add column if not exists busqueda text
  generated always as (
    translate(
      lower(coalesce(nombre, '') || ' ' || coalesce(descripcion, '')),
      'áéíóúüñ',
      'aeiouun'
    )
  ) stored;

create extension if not exists pg_trgm with schema extensions;

create index if not exists productos_busqueda_trgm_idx
  on public.productos using gin (busqueda extensions.gin_trgm_ops);

-- ── 2) Índices de orden y filtro ──────────────────────────────────────────
create index if not exists productos_destacado_created_idx
  on public.productos (destacado desc, created_at desc);
create index if not exists productos_sector_idx
  on public.productos (sector);
create index if not exists productos_precio_idx
  on public.productos (precio_cup);
create index if not exists vendedores_provincia_idx
  on public.vendedores (provincia);
create index if not exists vendedores_verificacion_idx
  on public.vendedores (verificacion);

-- ── 3) updated_at para delta sync ─────────────────────────────────────────
alter table public.productos
  add column if not exists updated_at timestamptz not null default now();
alter table public.vendedores
  add column if not exists updated_at timestamptz not null default now();
alter table public.fotos
  add column if not exists updated_at timestamptz not null default now();

create or replace function public.marcar_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists productos_updated_at on public.productos;
create trigger productos_updated_at
  before update on public.productos
  for each row execute function public.marcar_updated_at();

drop trigger if exists vendedores_updated_at on public.vendedores;
create trigger vendedores_updated_at
  before update on public.vendedores
  for each row execute function public.marcar_updated_at();

drop trigger if exists fotos_updated_at on public.fotos;
create trigger fotos_updated_at
  before update on public.fotos
  for each row execute function public.marcar_updated_at();

-- ── 4) Vista principal del catálogo ───────────────────────────────────────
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
  f.url as foto_full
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

-- ── 5) Provincias con productos (para el filtro) ─────────────────────────
create or replace view public.catalogo_provincias
with (security_invoker = true)
as
select
  v.provincia,
  count(distinct p.id)::int as productos
from public.vendedores v
join public.productos p on p.vendedor_id = v.id
where v.verificacion <> 'rechazado'
group by v.provincia
order by v.provincia;

grant select on public.catalogo_provincias to anon, authenticated;

-- ── 6) Vendedores visibles con conteo de productos ───────────────────────
create or replace view public.catalogo_vendedores
with (security_invoker = true)
as
select
  v.id,
  v.slug,
  v.nombre,
  v.sector,
  v.provincia,
  v.municipio,
  v.descripcion,
  v.verificacion,
  v.foto_url,
  v.telefono,
  v.direccion,
  v.lat,
  v.lng,
  v.created_at,
  v.updated_at,
  count(p.id)::int as productos_count
from public.vendedores v
left join public.productos p on p.vendedor_id = v.id
where v.verificacion <> 'rechazado'
group by v.id;

grant select on public.catalogo_vendedores to anon, authenticated;

-- ── 7) Blindaje: campos privilegiados solo los cambia el equipo ─────────
create or replace function public.proteger_campos_vendedor()
returns trigger
language plpgsql
as $$
begin
  if current_user not in ('postgres', 'supabase_admin', 'service_role') then
    if tg_op = 'INSERT' then
      new.verificacion := 'pendiente';
    elsif new.verificacion is distinct from old.verificacion then
      raise exception 'La verificación solo la cambia el equipo de Pegaso';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists proteger_campos_vendedor on public.vendedores;
create trigger proteger_campos_vendedor
  before insert or update on public.vendedores
  for each row execute function public.proteger_campos_vendedor();

create or replace function public.proteger_campos_producto()
returns trigger
language plpgsql
as $$
declare
  total int;
begin
  if current_user not in ('postgres', 'supabase_admin', 'service_role') then
    if tg_op = 'INSERT' then
      select count(*) into total
      from public.productos
      where vendedor_id = new.vendedor_id;
      if total >= 50 then
        raise exception 'Límite de 50 productos por vendedor';
      end if;
      new.destacado := false;
      new.valoracion_promedio := null;
      new.valoraciones_count := 0;
    else
      if new.destacado is distinct from old.destacado
        or new.valoracion_promedio is distinct from old.valoracion_promedio
        or new.valoraciones_count is distinct from old.valoraciones_count then
        raise exception 'Esos campos solo los cambia el equipo de Pegaso';
      end if;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists proteger_campos_producto on public.productos;
create trigger proteger_campos_producto
  before insert or update on public.productos
  for each row execute function public.proteger_campos_producto();

create or replace function public.limitar_foto_por_producto()
returns trigger
language plpgsql
as $$
begin
  if current_user not in ('postgres', 'supabase_admin', 'service_role') then
    if exists (
      select 1 from public.fotos
      where producto_id = new.producto_id
        and id is distinct from new.id
    ) then
      raise exception 'Solo se permite una foto por producto';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists limitar_foto_por_producto on public.fotos;
create trigger limitar_foto_por_producto
  before insert or update on public.fotos
  for each row execute function public.limitar_foto_por_producto();

-- ── 8) Cuota del bucket: 1 MB y solo imágenes ────────────────────────────
update storage.buckets
set file_size_limit = 1048576,
    allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png']
where id = 'fotos';

-- ── 9) Reservas: sin uso público (solo service_role) ─────────────────────
drop policy if exists "escritura reservas autenticada" on public.reservas;

-- ── 10) Borrado de cuenta: limpiar metadata de Storage ───────────────────
create or replace function public.eliminar_mi_cuenta()
returns void
language plpgsql
security definer
set search_path = public, auth, storage
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'No autenticado';
  end if;

  delete from storage.objects
  where bucket_id = 'fotos'
    and (storage.foldername(name))[1] = uid::text;

  delete from public.productos where vendedor_id = uid;
  delete from public.vendedores where id = uid;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.eliminar_mi_cuenta() from public;
grant execute on function public.eliminar_mi_cuenta() to authenticated;
