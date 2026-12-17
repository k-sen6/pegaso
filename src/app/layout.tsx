import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers";
import { AppShell } from "@/components/app-shell";
import { Nativo } from "@/components/nativo";
import { BASE, ES_APK, VERSION_ICONOS } from "@/lib/base";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "Pegaso — Compra y vende cerca en Cuba",
    template: "%s — Pegaso",
  },
  description:
    "Compra productos de tiendas cubanas verificadas o publica tu catálogo y recibe pedidos por WhatsApp. Funciona con conexión lenta o sin señal.",
  manifest: `${BASE}/manifest.json`,
  icons: {
    icon: [
      {
        url: `${BASE}/favicon.ico?v=${VERSION_ICONOS}`,
        type: "image/x-icon",
        sizes: "any",
      },
      {
        url: `${BASE}/icons/favicon-light-32.png?v=${VERSION_ICONOS}`,
        type: "image/png",
        sizes: "32x32",
        media: "(prefers-color-scheme: light)",
      },
      {
        url: `${BASE}/icons/favicon-dark-32.png?v=${VERSION_ICONOS}`,
        type: "image/png",
        sizes: "32x32",
        media: "(prefers-color-scheme: dark)",
      },
      {
        url: `${BASE}/icons/icon-192.png?v=${VERSION_ICONOS}`,
        type: "image/png",
        sizes: "192x192",
      },
    ],
    shortcut: `${BASE}/favicon.ico?v=${VERSION_ICONOS}`,
    apple: [
      {
        url: `${BASE}/icons/apple-touch-icon.png?v=${VERSION_ICONOS}`,
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  applicationName: "Pegaso",
  appleWebApp: {
    capable: true,
    title: "Pegaso",
    statusBarStyle: "black-translucent",
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f7f4" },
    { media: "(prefers-color-scheme: dark)", color: "#081015" },
  ],
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" suppressHydrationWarning className={ES_APK ? "es-apk" : undefined}>
      <body className={`${geistSans.variable} ${geistMono.variable} font-sans antialiased`}>
        <Providers>
          <Nativo />
          <AppShell>{children}</AppShell>
        </Providers>
        {!ES_APK && (
          <Script
            id="sw-registro"
            strategy="afterInteractive"
            dangerouslySetInnerHTML={{
              __html: `if("serviceWorker" in navigator){navigator.serviceWorker.register("${BASE}/sw.js").catch(function(){})}`,
            }}
          />
        )}
      </body>
    </html>
  );
}
