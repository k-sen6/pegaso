// Configuración pública de Supabase. La anon key está diseñada para el cliente.
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ??
  "https://guptzbnzkprdrgilrdrx.supabase.co";

// Claves públicas de Supabase (la anon está diseñada para el cliente).
export const SUPABASE_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ??
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imd1cHR6Ym56a3ByZHJnaWxyZHJ4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTQwMTc0NDcsImV4cCI6MjEwOTU5MzQ0N30.-lIwFwPSCOp77QiiemTJL8PlR6fPaa3ir4-T-GnSpiE";

export const NUBE_CONFIGURADA = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

function claveSesionPara(url: string): string {
  try {
    const host = new URL(url).hostname;
    return `sb-${host.split(".")[0]}-auth-token`;
  } catch {
    return "sb-auth-token";
  }
}

/** Misma clave que usa por defecto @supabase/supabase-js para la sesión. */
export const CLAVE_SESION_AUTH = claveSesionPara(SUPABASE_URL);
