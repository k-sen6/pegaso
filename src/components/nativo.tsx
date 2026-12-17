"use client";

import { useEffect } from "react";
import { useTheme } from "next-themes";
import { ES_APK } from "@/lib/base";
import { actualizarRed } from "@/store/red";
import { procesarPendientes } from "@/lib/outbox";
import { invalidarCatalogo } from "@/lib/catalogo";
import { cerrarOverlaySuperior } from "@/lib/overlays";

/**
 * Puente nativo: barra de estado transparente, splash con salida suave,
 * botón atrás de Android, red real y vaciado de la cola offline.
 */
export function Nativo() {
  const { resolvedTheme } = useTheme();

  useEffect(() => {
    void (async () => {
      const { Capacitor } = await import("@capacitor/core");
      if (!Capacitor.isNativePlatform()) return;
      const status = await import("@capacitor/status-bar");
      try {
        await status.StatusBar.setStyle({
          style: resolvedTheme === "light" ? status.Style.Light : status.Style.Dark,
        });
      } catch {
        // Algunos Android ignoran el estilo; el tema nativo sigue siendo oscuro.
      }
    })();
  }, [resolvedTheme]);

  useEffect(() => {
    const enApp =
      ES_APK || window.matchMedia("(display-mode: standalone)").matches;
    if (!enApp) return;

    function bloquearMenu(event: MouseEvent) {
      const objetivo = event.target;
      if (
        objetivo instanceof Element &&
        objetivo.closest(
          "input, textarea, select, [contenteditable='true']"
        )
      ) {
        return;
      }
      event.preventDefault();
    }

    document.addEventListener("contextmenu", bloquearMenu, { passive: false });
    return () => document.removeEventListener("contextmenu", bloquearMenu);
  }, []);

  useEffect(() => {
    let limpiar: (() => void) | undefined;
    let vivo = true;

    function vaciarCola() {
      void procesarPendientes().then((hechos) => {
        if (hechos > 0) invalidarCatalogo();
      });
    }

    void vaciarCola();
    window.addEventListener("online", vaciarCola);

    async function configurarNativo() {
      const [{ Capacitor }, red] = await Promise.all([
        import("@capacitor/core"),
        import("@capacitor/network"),
      ]);

      let quitarAtras: (() => void) | undefined;

      if (Capacitor.isNativePlatform()) {
        // El splash nunca debe depender de que la red o los listeners nativos
        // respondan: se oculta en paralelo en cuanto el WebView está listo.
        window.setTimeout(() => {
          void import("@capacitor/splash-screen")
            .then(({ SplashScreen }) =>
              SplashScreen.hide({ fadeOutDuration: 260 })
            )
            .catch(() => {});
        }, 250);
      }

      const quitarRed = await red.Network.addListener(
        "networkStatusChange",
        (s) => actualizarRed(s.connected)
      );
      const inicial = await red.Network.getStatus();
      actualizarRed(inicial.connected);

      if (Capacitor.isNativePlatform()) {
        const [splash, status, app, keyboard] = await Promise.all([
          import("@capacitor/splash-screen"),
          import("@capacitor/status-bar"),
          import("@capacitor/app"),
          import("@capacitor/keyboard"),
        ]);

        try {
          await keyboard.Keyboard.setStyle({ style: keyboard.KeyboardStyle.Dark });
          await keyboard.Keyboard.setResizeMode({ mode: keyboard.KeyboardResize.Body });
        } catch {
          // La configuración de capacitor.config.ts ya pide resize: body.
        }

        try {
          await status.StatusBar.setOverlaysWebView({ overlay: true });
          await status.StatusBar.setBackgroundColor({ color: "#00000000" });
        } catch {
          // El tema nativo ya es oscuro; algunos Android ignoran el color.
        }

        window.setTimeout(() => {
          void splash.SplashScreen.hide({ fadeOutDuration: 260 });
        }, 140);

        const hAtras = await app.App.addListener("backButton", ({ canGoBack }) => {
          if (cerrarOverlaySuperior()) return;

          const enInicio =
            window.location.pathname === "/" ||
            window.location.pathname === "" ||
            window.location.pathname === "/index.html";
          if (enInicio) {
            void app.App.exitApp();
            return;
          }
          if (canGoBack || window.history.length > 1) {
            window.history.back();
          } else {
            window.location.assign("/");
          }
        });
        quitarAtras = () => void hAtras.remove();
      }

      limpiar = () => {
        void quitarRed.remove();
        quitarAtras?.();
        window.removeEventListener("online", vaciarCola);
      };

      if (!vivo) limpiar();
    }

    void configurarNativo();

    return () => {
      vivo = false;
      limpiar?.();
      window.removeEventListener("online", vaciarCola);
    };
  }, []);

  return null;
}
