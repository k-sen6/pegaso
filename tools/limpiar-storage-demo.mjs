// Borra los objetos del bucket `fotos` usando la Storage API.
// Uso:
//   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node tools/limpiar-storage-demo.mjs
// La service role key va SOLO en variable de entorno; nunca en el repo.

import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const bucket = "fotos";

if (!url || !key) {
  console.error("Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY");
  process.exit(1);
}

const supabase = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const paths = [];

async function listar(prefix = "") {
  let offset = 0;
  while (true) {
    const { data, error } = await supabase.storage
      .from(bucket)
      .list(prefix, { limit: 100, offset, sortBy: { column: "name", order: "asc" } });

    if (error) throw error;
    if (!data?.length) break;

    for (const item of data) {
      const path = prefix ? `${prefix}/${item.name}` : item.name;
      if (item.id) paths.push(path);
      else await listar(path);
    }

    if (data.length < 100) break;
    offset += data.length;
  }
}

await listar();

for (let i = 0; i < paths.length; i += 100) {
  const lote = paths.slice(i, i + 100);
  const { error } = await supabase.storage.from(bucket).remove(lote);
  if (error) throw error;
}

console.log(`objetos eliminados: ${paths.length}`);
