-- Pegaso 0011: cuentas universales, Plan Vendedor (1500 CUP / 30 días),
-- solicitudes de pago y panel de administración.
--
-- · Cualquier persona puede crear una cuenta para comprar, guardar favoritos
--   o solicitar el Plan Vendedor. La tienda deja de ser obligatoria al registrarse.
-- · La tienda solo es pública y solo permite publicar/editar productos cuando
--   tiene una suscripción activa (plan_activo).
-- · El pago es manual: el vendedor envía referencia/comprobante y un admin lo
--   aprueba desde /admin o desde el SQL Editor de Supabase.
--
-- Idempotente: se puede volver a ejecutar sin perder datos.

-- ── 1) Perfiles de cuenta (compradores y vendedores) ──────────────────────
create table if not exists public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null default '',
  telefono text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.perfiles enable row level security;

drop trigger if exists perfiles_updated_at on public.perfiles;
create trigger perfiles_updated_at
  before update on public.perfiles
  for each row execute function public.marcar_updated_at();

create or replace function public.crear_perfil_nuevo_usuario()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.perfiles (id, nombre)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'nombre'), ''),
      split_part(coalesce(new.email, ''), '@', 1)
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.crear_perfil_nuevo_usuario();

-- Rellena perfiles de cuentas que ya existían antes de esta migración.
insert into public.perfiles (id, nombre)
select
  u.id,
  coalesce(
    nullif(trim(u.raw_user_meta_data ->> 'nombre'), ''),
    split_part(coalesce(u.email, ''), '@', 1)
  )
from auth.users u
on conflict (id) do nothing;

-- ── 2) Administradores ────────────────────────────────────────────────────
create table if not exists public.administradores (
  user_id uuid primary key references auth.users (id) on delete cascade,
  creado_en timestamptz not null default now()
);

alter table public.administradores enable row level security;

create or replace function public.es_admin(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.administradores a where a.user_id = uid
  );
$$;

revoke all on function public.es_admin(uuid) from public;
grant execute on function public.es_admin(uuid) to anon, authenticated;

-- Cuenta admin inicial (debe existir en auth.users; si aún no existe, se añade
-- ejecutando el insert de abajo cuando se cree la cuenta).
insert into public.administradores (user_id)
select id from auth.users
where lower(email) = lower('solicitudes.pegaso@gmail.com')
on conflict (user_id) do nothing;

-- Políticas de perfiles (dependen de es_admin).
drop policy if exists "perfiles propios select" on public.perfiles;
drop policy if exists "perfiles propios insert" on public.perfiles;
drop policy if exists "perfiles propios update" on public.perfiles;
drop policy if exists "perfiles admin select" on public.perfiles;

create policy "perfiles propios select"
  on public.perfiles for select to authenticated
  using (id = auth.uid() or public.es_admin(auth.uid()));

create policy "perfiles propios insert"
  on public.perfiles for insert to authenticated
  with check (id = auth.uid());

create policy "perfiles propios update"
  on public.perfiles for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- ── 3) Plan activo ────────────────────────────────────────────────────────
create table if not exists public.pagos (
  id uuid primary key default gen_random_uuid(),
  vendedor_id uuid not null references public.vendedores (id) on delete cascade,
  monto_cup integer not null default 1500 check (monto_cup = 1500),
  metodo text not null default 'transferencia',
  referencia text,
  comprobante_url text,
  estado text not null default 'pendiente'
    check (estado in ('pendiente', 'aprobado', 'rechazado')),
  nota_admin text,
  creado_en timestamptz not null default now(),
  revisado_en timestamptz,
  revisado_por uuid references auth.users (id) on delete set null
);

create index if not exists pagos_vendedor_creado_idx
  on public.pagos (vendedor_id, creado_en desc);
create index if not exists pagos_estado_creado_idx
  on public.pagos (estado, creado_en desc);
create unique index if not exists pagos_un_pendiente_por_vendedor_idx
  on public.pagos (vendedor_id) where estado = 'pendiente';

alter table public.pagos enable row level security;

drop policy if exists "pagos propios select" on public.pagos;
drop policy if exists "pagos admin select" on public.pagos;
drop policy if exists "pagos propios insert" on public.pagos;

create policy "pagos propios select"
  on public.pagos for select to authenticated
  using (vendedor_id = auth.uid());

create policy "pagos admin select"
  on public.pagos for select to authenticated
  using (public.es_admin(auth.uid()));

create policy "pagos propios insert"
  on public.pagos for insert to authenticated
  with check (
    vendedor_id = auth.uid()
    and estado = 'pendiente'
    and monto_cup = 1500
  );

create table if not exists public.suscripciones (
  id uuid primary key default gen_random_uuid(),
  vendedor_id uuid not null references public.vendedores (id) on delete cascade,
  pago_id uuid references public.pagos (id) on delete set null,
  estado text not null default 'activo'
    check (estado in ('activo', 'vencido', 'cancelado')),
  inicio_en timestamptz not null default now(),
  vence_en timestamptz not null,
  creado_en timestamptz not null default now()
);

create index if not exists suscripciones_vendedor_estado_idx
  on public.suscripciones (vendedor_id, estado, vence_en desc);

alter table public.suscripciones enable row level security;

drop policy if exists "suscripciones propios select" on public.suscripciones;
drop policy if exists "suscripciones admin select" on public.suscripciones;

create policy "suscripciones propios select"
  on public.suscripciones for select to authenticated
  using (vendedor_id = auth.uid());

create policy "suscripciones admin select"
  on public.suscripciones for select to authenticated
  using (public.es_admin(auth.uid()));

create or replace function public.plan_activo(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.suscripciones s
    where s.vendedor_id = uid
      and s.estado = 'activo'
      and s.vence_en > now()
  );
$$;

revoke all on function public.plan_activo(uuid) from public;
grant execute on function public.plan_activo(uuid) to anon, authenticated;

create or replace function public.producto_visible(p_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.productos p
    join public.vendedores v on v.id = p.vendedor_id
    where p.id = p_id
      and v.verificacion <> 'rechazado'
      and public.plan_activo(v.id)
  );
$$;

revoke all on function public.producto_visible(uuid) from public;
grant execute on function public.producto_visible(uuid) to anon, authenticated;

-- Aprobación y rechazo de pagos. Se puede llamar desde /admin (usuario admin)
-- o desde el SQL Editor de Supabase (sin auth.uid()).
create or replace function public.aprobar_pago(pago_id uuid)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  p public.pagos%rowtype;
  base timestamptz;
begin
  if auth.uid() is not null and not public.es_admin(auth.uid()) then
    raise exception 'Solo administradores pueden aprobar pagos';
  end if;

  select * into p from public.pagos where id = pago_id for update;
  if not found then
    raise exception 'Pago no encontrado';
  end if;
  if p.estado = 'aprobado' then
    return;
  end if;
  if p.estado = 'rechazado' then
    raise exception 'Este pago fue rechazado; el vendedor debe enviar uno nuevo';
  end if;

  select greatest(
    now(),
    coalesce(max(s.vence_en), now())
  ) into base
  from public.suscripciones s
  where s.vendedor_id = p.vendedor_id
    and s.estado = 'activo';

  update public.suscripciones
  set estado = 'vencido'
  where vendedor_id = p.vendedor_id
    and estado = 'activo';

  insert into public.suscripciones (vendedor_id, pago_id, estado, inicio_en, vence_en)
  values (p.vendedor_id, p.id, 'activo', now(), base + interval '30 days');

  update public.pagos
  set estado = 'aprobado',
      revisado_en = now(),
      revisado_por = auth.uid()
  where id = p.id;

  update public.vendedores
  set verificacion = 'verificado'
  where id = p.vendedor_id;
end;
$$;

revoke all on function public.aprobar_pago(uuid) from public, anon;
grant execute on function public.aprobar_pago(uuid) to authenticated;

create or replace function public.rechazar_pago(pago_id uuid, nota text default null)
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  p public.pagos%rowtype;
begin
  if auth.uid() is not null and not public.es_admin(auth.uid()) then
    raise exception 'Solo administradores pueden rechazar pagos';
  end if;

  select * into p from public.pagos where id = pago_id for update;
  if not found then
    raise exception 'Pago no encontrado';
  end if;
  if p.estado = 'aprobado' then
    raise exception 'Un pago aprobado no se puede rechazar';
  end if;

  update public.pagos
  set estado = 'rechazado',
      nota_admin = nullif(trim(coalesce(nota, '')), ''),
      revisado_en = now(),
      revisado_por = auth.uid()
  where id = p.id;
end;
$$;

revoke all on function public.rechazar_pago(uuid, text) from public, anon;
grant execute on function public.rechazar_pago(uuid, text) to authenticated;

-- ── 4) RLS: vendedores ────────────────────────────────────────────────────
drop policy if exists "lectura publica vendedores" on public.vendedores;
drop policy if exists "escritura vendedores autenticada" on public.vendedores;
drop policy if exists "vendedores propias insert" on public.vendedores;
drop policy if exists "vendedores propias update" on public.vendedores;
drop policy if exists "vendedores propias delete" on public.vendedores;
drop policy if exists "vendedores publicos select" on public.vendedores;
drop policy if exists "vendedores propios select" on public.vendedores;
drop policy if exists "vendedores admin select" on public.vendedores;

create policy "vendedores publicos select"
  on public.vendedores for select to anon, authenticated
  using (verificacion <> 'rechazado' and public.plan_activo(id));

create policy "vendedores propios select"
  on public.vendedores for select to authenticated
  using (id = auth.uid());

create policy "vendedores admin select"
  on public.vendedores for select to authenticated
  using (public.es_admin(auth.uid()));

create policy "vendedores propias insert"
  on public.vendedores for insert to authenticated
  with check (id = auth.uid());

create policy "vendedores propias update"
  on public.vendedores for update to authenticated
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and (public.plan_activo(auth.uid()) or verificacion in ('pendiente', 'rechazado'))
  );

create policy "vendedores propias delete"
  on public.vendedores for delete to authenticated
  using (id = auth.uid());

-- ── 5) RLS: productos ─────────────────────────────────────────────────────
drop policy if exists "lectura publica productos" on public.productos;
drop policy if exists "escritura productos autenticada" on public.productos;
drop policy if exists "productos propios all" on public.productos;
drop policy if exists "productos publicos select" on public.productos;
drop policy if exists "productos propios select" on public.productos;
drop policy if exists "productos propios insert" on public.productos;
drop policy if exists "productos propios update" on public.productos;
drop policy if exists "productos propios delete" on public.productos;

create policy "productos publicos select"
  on public.productos for select to anon, authenticated
  using (public.producto_visible(id));

create policy "productos propios select"
  on public.productos for select to authenticated
  using (vendedor_id = auth.uid());

create policy "productos propios insert"
  on public.productos for insert to authenticated
  with check (vendedor_id = auth.uid() and public.plan_activo(auth.uid()));

create policy "productos propios update"
  on public.productos for update to authenticated
  using (vendedor_id = auth.uid() and public.plan_activo(auth.uid()))
  with check (vendedor_id = auth.uid() and public.plan_activo(auth.uid()));

create policy "productos propios delete"
  on public.productos for delete to authenticated
  using (vendedor_id = auth.uid());

-- ── 6) RLS: fotos ─────────────────────────────────────────────────────────
drop policy if exists "lectura publica fotos" on public.fotos;
drop policy if exists "escritura fotos autenticada" on public.fotos;
drop policy if exists "fotos propias all" on public.fotos;
drop policy if exists "fotos publicas select" on public.fotos;
drop policy if exists "fotos propias select" on public.fotos;
drop policy if exists "fotos propias insert" on public.fotos;
drop policy if exists "fotos propias update" on public.fotos;
drop policy if exists "fotos propias delete" on public.fotos;

create policy "fotos publicas select"
  on public.fotos for select to anon, authenticated
  using (public.producto_visible(producto_id));

create policy "fotos propias select"
  on public.fotos for select to authenticated
  using (
    exists (
      select 1 from public.productos p
      where p.id = fotos.producto_id and p.vendedor_id = auth.uid()
    )
  );

create policy "fotos propias insert"
  on public.fotos for insert to authenticated
  with check (
    exists (
      select 1 from public.productos p
      where p.id = fotos.producto_id
        and p.vendedor_id = auth.uid()
        and public.plan_activo(auth.uid())
    )
  );

create policy "fotos propias update"
  on public.fotos for update to authenticated
  using (
    exists (
      select 1 from public.productos p
      where p.id = fotos.producto_id
        and p.vendedor_id = auth.uid()
        and public.plan_activo(auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.productos p
      where p.id = fotos.producto_id
        and p.vendedor_id = auth.uid()
        and public.plan_activo(auth.uid())
    )
  );

create policy "fotos propias delete"
  on public.fotos for delete to authenticated
  using (
    exists (
      select 1 from public.productos p
      where p.id = fotos.producto_id and p.vendedor_id = auth.uid()
    )
  );

-- ── 7) Storage: bucket privado de comprobantes ────────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'comprobantes',
  'comprobantes',
  false,
  2097152,
  array['image/webp', 'image/jpeg', 'image/png']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "comprobantes subida propia" on storage.objects;
drop policy if exists "comprobantes lectura propia" on storage.objects;
drop policy if exists "comprobantes lectura admin" on storage.objects;
drop policy if exists "comprobantes borrado propio" on storage.objects;

create policy "comprobantes subida propia"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'comprobantes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "comprobantes lectura propia"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'comprobantes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

create policy "comprobantes lectura admin"
  on storage.objects for select to authenticated
  using (bucket_id = 'comprobantes' and public.es_admin(auth.uid()));

create policy "comprobantes borrado propio"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'comprobantes'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- Las fotos de productos solo se suben/actualizan con Plan Vendedor activo.
drop policy if exists "subida fotos autenticada" on storage.objects;
drop policy if exists "actualizar fotos autenticada" on storage.objects;
drop policy if exists "eliminar fotos autenticada" on storage.objects;

create policy "subida fotos autenticada"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'fotos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.plan_activo(auth.uid())
  );

create policy "actualizar fotos autenticada"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'fotos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.plan_activo(auth.uid())
  )
  with check (
    bucket_id = 'fotos'
    and (storage.foldername(name))[1] = auth.uid()::text
    and public.plan_activo(auth.uid())
  );

create policy "eliminar fotos autenticada"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'fotos'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- ── 8) Vistas del catálogo: solo tiendas con Plan Vendedor activo ─────────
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
where v.verificacion <> 'rechazado'
  and public.plan_activo(v.id);

grant select on public.catalogo_productos to anon, authenticated;

create or replace view public.catalogo_provincias
with (security_invoker = true)
as
select
  v.provincia,
  count(distinct p.id)::int as productos
from public.vendedores v
join public.productos p on p.vendedor_id = v.id
where v.verificacion <> 'rechazado'
  and public.plan_activo(v.id)
group by v.provincia
order by v.provincia;

grant select on public.catalogo_provincias to anon, authenticated;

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
  and public.plan_activo(v.id)
group by v.id;

grant select on public.catalogo_vendedores to anon, authenticated;

-- ── 9) Eliminar cuenta ────────────────────────────────────────────────────
-- Los archivos de Storage se borran desde el cliente con la Storage API
-- (Supabase bloquea el borrado directo sobre storage.objects).
create or replace function public.eliminar_mi_cuenta()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'No autenticado';
  end if;

  delete from public.productos where vendedor_id = uid;
  delete from public.vendedores where id = uid;
  delete from public.perfiles where id = uid;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.eliminar_mi_cuenta() from public, anon;
grant execute on function public.eliminar_mi_cuenta() to authenticated;

-- ── 10) Permisos de tablas nuevas ─────────────────────────────────────────
grant select, insert, update on public.perfiles to authenticated;
grant select, insert on public.pagos to authenticated;
grant select on public.suscripciones to authenticated;

-- Listado de pagos para el panel /admin (incluye correo de la cuenta).
create or replace function public.listar_pagos_admin()
returns table (
  pago_id uuid,
  vendedor_id uuid,
  email text,
  nombre_cuenta text,
  tienda_nombre text,
  tienda_slug text,
  telefono text,
  direccion text,
  provincia text,
  municipio text,
  monto_cup integer,
  metodo text,
  referencia text,
  comprobante_url text,
  estado text,
  nota_admin text,
  creado_en timestamptz,
  revisado_en timestamptz,
  vence_en timestamptz,
  plan_activo boolean
)
language plpgsql
security definer
set search_path = public, auth
as $$
begin
  if auth.uid() is not null and not public.es_admin(auth.uid()) then
    raise exception 'Solo administradores pueden ver los pagos';
  end if;

  return query
  select
    p.id as pago_id,
    p.vendedor_id,
    u.email::text as email,
    coalesce(pr.nombre, '') as nombre_cuenta,
    v.nombre as tienda_nombre,
    v.slug as tienda_slug,
    v.telefono,
    v.direccion,
    v.provincia,
    v.municipio,
    p.monto_cup,
    p.metodo,
    p.referencia,
    p.comprobante_url,
    p.estado,
    p.nota_admin,
    p.creado_en,
    p.revisado_en,
    s.vence_en,
    (s.vence_en is not null and s.vence_en > now()) as plan_activo
  from public.pagos p
  join public.vendedores v on v.id = p.vendedor_id
  left join auth.users u on u.id = p.vendedor_id
  left join public.perfiles pr on pr.id = p.vendedor_id
  left join lateral (
    select max(su.vence_en) as vence_en
    from public.suscripciones su
    where su.vendedor_id = p.vendedor_id
      and su.estado = 'activo'
      and su.vence_en > now()
  ) s on true
  order by
    case when p.estado = 'pendiente' then 0 else 1 end,
    p.creado_en desc;
end;
$$;

revoke all on function public.listar_pagos_admin() from public, anon;
grant execute on function public.listar_pagos_admin() to authenticated;
