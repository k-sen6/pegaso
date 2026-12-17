import { ES_APK } from "@/lib/base";

const PREFIJO = "pegaso.auth.";
const TIEMPO_PREFERENCIAS_MS = 1500;

function esNativo(): boolean {
  return ES_APK && typeof window !== "undefined";
}

async function preferencias() {
  const { Preferences } = await import("@capacitor/preferences");
  return Preferences;
}

function conTiempo<T>(promesa: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const id = globalThis.setTimeout(
      () => reject(new Error("Preferences no respondió a tiempo.")),
      ms
    );
    promesa.then(
      (valor) => {
        globalThis.clearTimeout(id);
        resolve(valor);
      },
      (error) => {
        globalThis.clearTimeout(id);
        reject(error);
      }
    );
  });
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
        const { value } = await conTiempo(
          preferencias().then((p) => p.get({ key: PREFIJO + clave })),
          TIEMPO_PREFERENCIAS_MS
        );
        if (value !== null) return value;
      } catch {
        // Si Preferences falla o tarda, se intenta localStorage.
      }
    }
    return leerLocal(clave);
  },

  async setItem(clave: string, valor: string): Promise<void> {
    escribirLocal(clave, valor);
    if (esNativo()) {
      try {
        await conTiempo(
          preferencias().then((p) =>
            p.set({ key: PREFIJO + clave, value: valor })
          ),
          TIEMPO_PREFERENCIAS_MS
        );
      } catch {
        // localStorage queda como respaldo.
      }
    }
  },

  async removeItem(clave: string): Promise<void> {
    borrarLocal(clave);
    if (esNativo()) {
      try {
        await conTiempo(
          preferencias().then((p) => p.remove({ key: PREFIJO + clave })),
          TIEMPO_PREFERENCIAS_MS
        );
      } catch {
        // localStorage ya quedó limpio.
      }
    }
  },
};
