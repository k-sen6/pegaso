-- Pegaso 0012: reseñas solo con estrellas (sin comentarios).
--
-- · Solo usuarios autenticados pueden crear/editar/borrar su reseña.
-- · Una reseña por usuario y producto, con calificación entera de 1 a 5.
-- · No existe columna de comentario ni texto libre.
-- · Invitados solo pueden leer el resumen y las estrellas.
-- · El promedio y el conteo se recalculan en el servidor.
--
-- Idempotente: se puede volver a ejecutar sin perder reseñas.

create table if not exists public.resenas (
  id uuid primary key default gen_random_uuid(),
  producto_id uuid not null references public.productos (id) on delete cascade,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  calificacion smallint not null check (calificacion between 1 and 5),
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  unique (producto_id, usuario_id)
);

create index if not exists resenas_producto_idx
  on public.resenas (producto_id, creado_en desc);

create index if not exists resenas_usuario_idx
  on public.resenas (usuario_id);

alter table public.resenas enable row level security;

create or replace function public.marcar_actualizado_en()
returns trigger
language plpgsql
as $$
begin
  new.actualizado_en := now();
  return new;
end;
$$;

drop trigger if exists resenas_updated_at on public.resenas;
create trigger resenas_updated_at
  before update on public.resenas
  for each row execute function public.marcar_actualizado_en();

-- Solo se puede editar la calificación; el producto y el autor no cambian.
create or replace function public.proteger_campos_resena()
returns trigger
language plpgsql
as $$
begin
  if current_user not in ('postgres', 'supabase_admin', 'service_role') then
    if new.producto_id is distinct from old.producto_id
      or new.usuario_id is distinct from old.usuario_id then
      raise exception 'No se puede cambiar el producto ni el autor de una reseña';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists proteger_campos_resena on public.resenas;
create trigger proteger_campos_resena
  before update on public.resenas
  for each row execute function public.proteger_campos_resena();

-- Recalcula el promedio y el total de estrellas del producto.
create or replace function public.actualizar_valoracion_producto()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  pid uuid;
begin
  if tg_op = 'DELETE' then
    pid := old.producto_id;
  else
    pid := new.producto_id;
  end if;

  update public.productos p
  set valoracion_promedio = (
        select round(avg(r.calificacion)::numeric, 1)
        from public.resenas r
        where r.producto_id = pid
      ),
      valoraciones_count = (
        select count(*)::int
        from public.resenas r
        where r.producto_id = pid
      )
  where p.id = pid;

  return null;
end;
$$;

revoke all on function public.actualizar_valoracion_producto() from public, anon, authenticated;

drop trigger if exists resenas_actualizar_producto on public.resenas;
create trigger resenas_actualizar_producto
  after insert or update or delete on public.resenas
  for each row execute function public.actualizar_valoracion_producto();

-- Si un producto cambia de dueño (no ocurre en el flujo normal), las reseñas
-- siguen ligadas al producto; el trigger de producto solo protege campos.

drop policy if exists "resenas publicas select" on public.resenas;
drop policy if exists "resenas propias select" on public.resenas;
drop policy if exists "resenas propias insert" on public.resenas;
drop policy if exists "resenas propias update" on public.resenas;
drop policy if exists "resenas propias delete" on public.resenas;

create policy "resenas publicas select"
  on public.resenas for select to anon, authenticated
  using (public.producto_visible(producto_id));

create policy "resenas propias select"
  on public.resenas for select to authenticated
  using (usuario_id = auth.uid());

create policy "resenas propias insert"
  on public.resenas for insert to authenticated
  with check (
    usuario_id = auth.uid()
    and public.producto_visible(producto_id)
    and not exists (
      select 1 from public.productos p
      where p.id = resenas.producto_id
        and p.vendedor_id = auth.uid()
    )
  );

create policy "resenas propias update"
  on public.resenas for update to authenticated
  using (usuario_id = auth.uid())
  with check (
    usuario_id = auth.uid()
    and public.producto_visible(producto_id)
    and not exists (
      select 1 from public.productos p
      where p.id = resenas.producto_id
        and p.vendedor_id = auth.uid()
    )
  );

create policy "resenas propias delete"
  on public.resenas for delete to authenticated
  using (usuario_id = auth.uid());

grant select on public.resenas to anon, authenticated;

grant select on public.resenas to anon;
grant select, insert, update, delete on public.resenas to authenticated;
