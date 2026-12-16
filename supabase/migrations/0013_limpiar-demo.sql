-- Pegaso 0013: limpiar catálogo demo antes de abrir vendedores reales.
--
-- Esta migración elimina TODOS los productos, fotos, vendedores y archivos
-- del bucket `fotos`. Las cuentas de auth.users NO se borran: sus perfiles
-- permanecen y podrán solicitar el Plan Vendedor cuando quieran.
--
-- ⚠️ Ejecutar una sola vez, cuando se esté listo para vaciar el catálogo.
-- No hay marcha atrás: si hay datos reales, respalda antes o ajusta el filtro.
--
-- Idempotente.

-- Los objetos del bucket `fotos` se eliminan con la Storage API (service role),
-- porque Supabase bloquea el borrado directo sobre storage.objects.
-- Ver tools/limpiar-storage-demo.mjs.

delete from public.fotos;
delete from public.productos;
delete from public.vendedores;

-- Los pagos y suscripciones caen por ON DELETE CASCADE al borrar vendedores.
-- Refresca los datos empaquetados de la PWA (se regeneran en el próximo build).
