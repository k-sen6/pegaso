-- Pegaso 0008: datos comerciales opcionales del producto.
-- Todo es nullable o tiene un valor neutro para no romper productos existentes.
-- Las valoraciones se muestran solo cuando existan datos reales.

alter table public.productos
  add column if not exists precio_anterior_cup integer,
  add column if not exists condicion text,
  add column if not exists valoracion_promedio numeric(2,1),
  add column if not exists valoraciones_count integer not null default 0,
  add column if not exists envio_disponible boolean not null default false,
  add column if not exists garantia_dias integer,
  add column if not exists etiquetas text[] not null default '{}';

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'productos_precio_anterior_check'
  ) then
    alter table public.productos
      add constraint productos_precio_anterior_check
      check (precio_anterior_cup is null or precio_anterior_cup > precio_cup);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'productos_condicion_check'
  ) then
    alter table public.productos
      add constraint productos_condicion_check
      check (
        condicion is null
        or condicion in ('nuevo', 'usado', 'reacondicionado')
      );
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'productos_valoracion_check'
  ) then
    alter table public.productos
      add constraint productos_valoracion_check
      check (
        valoracion_promedio is null
        or (valoracion_promedio >= 0 and valoracion_promedio <= 5)
      );
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'productos_valoraciones_count_check'
  ) then
    alter table public.productos
      add constraint productos_valoraciones_count_check
      check (valoraciones_count >= 0);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'productos_garantia_check'
  ) then
    alter table public.productos
      add constraint productos_garantia_check
      check (garantia_dias is null or garantia_dias >= 0);
  end if;
end $$;
