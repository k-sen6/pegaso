import { ES_APK } from "@/lib/base";

const PREFIJO = "pegaso.auth.";
const TIEMPO_PREFERENCIAS_MS = 1500;
const MARCA_SOBRE = 1;

interface ValorGuardado {
  valor: string;
  ts: number;
}

interface SobreGuardado {
  __pegasoAuth: typeof MARCA_SOBRE;
  ts: number;
  valor: string;
}

let ultimoTs = 0;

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
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(clave);
  } catch {
    return null;
  }
}

function escribirLocal(clave: string, valor: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(clave, valor);
  } catch {
    // Sin almacenamiento local; Preferences sigue disponible en la APK.
  }
}

function borrarLocal(clave: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(clave);
  } catch {
    // Nada que borrar.
  }
}

function desenvolver(bruto: string | null): ValorGuardado | null {
  if (!bruto) return null;
  try {
    const dato = JSON.parse(bruto) as Partial<SobreGuardado> & {
      expires_at?: unknown;
    };
    if (
      dato &&
      dato.__pegasoAuth === MARCA_SOBRE &&
      typeof dato.valor === "string" &&
      typeof dato.ts === "number"
    ) {
      return { valor: dato.valor, ts: dato.ts };
    }
    const tsLegacy =
      typeof dato?.expires_at === "number" ? dato.expires_at * 1000 : 0;
    return { valor: bruto, ts: tsLegacy };
  } catch {
    return { valor: bruto, ts: 0 };
  }
}

function envolver(valor: string, ts: number): string {
  const sobre: SobreGuardado = { __pegasoAuth: MARCA_SOBRE, ts, valor };
  return JSON.stringify(sobre);
}

function siguienteTs(): number {
  ultimoTs = Math.max(Date.now(), ultimoTs + 1);
  return ultimoTs;
}

function elegir(
  preferenciasGuardadas: ValorGuardado | null,
  localGuardado: ValorGuardado | null
): { elegido: ValorGuardado; origen: "prefs" | "local" } | null {
  if (!preferenciasGuardadas) {
    return localGuardado ? { elegido: localGuardado, origen: "local" } : null;
  }
  if (!localGuardado) {
    return { elegido: preferenciasGuardadas, origen: "prefs" };
  }
  // En empate gana Preferences; si localStorage tiene un valor más reciente
  // (por ejemplo una escritura a Preferences que expiró), gana localStorage.
  if (localGuardado.ts > preferenciasGuardadas.ts) {
    return { elegido: localGuardado, origen: "local" };
  }
  return { elegido: preferenciasGuardadas, origen: "prefs" };
}

async function leerPreferencias(clave: string): Promise<ValorGuardado | null> {
  try {
    const { value } = await conTiempo(
      preferencias().then((p) => p.get({ key: PREFIJO + clave })),
      TIEMPO_PREFERENCIAS_MS
    );
    return desenvolver(value);
  } catch {
    return null;
  }
}

async function escribirPreferencias(
  clave: string,
  valor: string
): Promise<void> {
  try {
    await conTiempo(
      preferencias().then((p) =>
        p.set({ key: PREFIJO + clave, value: valor })
      ),
      TIEMPO_PREFERENCIAS_MS
    );
  } catch {
    // localStorage mantiene la copia más reciente.
  }
}

async function borrarPreferencias(clave: string): Promise<void> {
  try {
    await conTiempo(
      preferencias().then((p) => p.remove({ key: PREFIJO + clave })),
      TIEMPO_PREFERENCIAS_MS
    );
  } catch {
    // localStorage ya quedó limpio.
  }
}

/**
 * En la APK la sesión vive en Preferences (SharedPreferences nativo) y en
 * localStorage como réplica. Ambos guardan un sobre con marca de tiempo para
 * elegir siempre la versión más reciente y evitar resucitar un refresh token
 * viejo cuando una escritura nativa tarda o falla.
 */
export const almacenamientoAuth = {
  async getItem(clave: string): Promise<string | null> {
    if (!esNativo()) {
      return desenvolver(leerLocal(clave))?.valor ?? null;
    }

    const enMemoria = memoriaNativo.get(clave);
    if (enMemoria) return enMemoria.valor;

    const localGuardado = desenvolver(leerLocal(clave));
    const preferenciasGuardadas = await leerPreferencias(clave);
    const resultado = elegir(preferenciasGuardadas, localGuardado);
    if (!resultado) return null;

    const { elegido, origen } = resultado;
    ultimoTs = Math.max(ultimoTs, elegido.ts);
    memoriaNativo.set(clave, elegido);

    // Mantener ambas réplicas alineadas sin bloquear la lectura.
    if (origen === "prefs") {
      escribirLocal(clave, envolver(elegido.valor, elegido.ts));
    } else {
      void escribirPreferencias(clave, envolver(elegido.valor, elegido.ts));
    }

    return elegido.valor;
  },

  async setItem(clave: string, valor: string): Promise<void> {
    const ts = siguienteTs();
    const sobre = envolver(valor, ts);

    if (esNativo()) {
      memoriaNativo.set(clave, { valor, ts });
    }
    escribirLocal(clave, sobre);

    if (esNativo()) {
      await escribirPreferencias(clave, sobre);
    }
  },

  async removeItem(clave: string): Promise<void> {
    if (esNativo()) {
      memoriaNativo.delete(clave);
    }
    borrarLocal(clave);

    if (esNativo()) {
      await borrarPreferencias(clave);
    }
  },
};

const memoriaNativo = new Map<string, ValorGuardado>();
