import { ES_APK } from "@/lib/base";

const PREFIJO = "pegaso.auth.";

function esNativo(): boolean {
  return ES_APK && typeof window !== "undefined";
}

async function preferencias() {
  const { Preferences } = await import("@capacitor/preferences");
  return Preferences;
}

function leerLocal(clave: string): string | null {
  try {
    return window.localStorage.getItem(clave);
  } catch {
    return null;
  }
}

function escribirLocal(clave: string, valor: string): void {
  try {
    window.localStorage.setItem(clave, valor);
  } catch {
    // Sin almacenamiento local; Preferences sigue siendo la fuente en la APK.
  }
}

function borrarLocal(clave: string): void {
  try {
    window.localStorage.removeItem(clave);
  } catch {
    // Nada que borrar.
  }
}

/**
 * En la APK la sesión se guarda en Preferences (SharedPreferences nativo),
 * además de localStorage. Así sobrevive a que Android destruya el WebView al
 * cambiar de tarea o cerrar la app. En web usa localStorage normal.
 */
export const almacenamientoAuth = {
  async getItem(clave: string): Promise<string | null> {
    if (esNativo()) {
      try {
        const { value } = await (await preferencias()).get({
          key: PREFIJO + clave,
        });
        if (value !== null) return value;
      } catch {
        // Si Preferences falla, se intenta localStorage.
      }
    }
    return leerLocal(clave);
  },

  async setItem(clave: string, valor: string): Promise<void> {
    if (esNativo()) {
      try {
        await (await preferencias()).set({
          key: PREFIJO + clave,
          value: valor,
        });
      } catch {
        // localStorage queda como respaldo.
      }
    }
    escribirLocal(clave, valor);
  },

  async removeItem(clave: string): Promise<void> {
    if (esNativo()) {
      try {
        await (await preferencias()).remove({ key: PREFIJO + clave });
      } catch {
        // localStorage se limpia igualmente.
      }
    }
    borrarLocal(clave);
  },
};
