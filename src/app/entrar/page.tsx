"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { AuthShell } from "@/components/auth-shell";
import { iniciarSesion } from "@/lib/auth";

export default function PaginaEntrar() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setEnviando(true);
    try {
      await iniciarSesion(email.trim(), password);
      router.push("/mi-cuenta");
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "No se pudo iniciar sesión. Verifica tus datos."
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <AuthShell
      title="Iniciar sesión"
      description="Entra para ver tus favoritos, tu cuenta y, si vendes, tu tienda y productos."
      footer={
        <p>
          ¿No tienes cuenta?{" "}
          <Link href="/registro" className="font-medium text-primary underline-offset-4 hover:underline">
            Crear cuenta
          </Link>
        </p>
      }
    >
      <form onSubmit={enviar} className="grid gap-5">
        <label className="grid gap-2 text-sm">
          <span className="font-medium">Correo electrónico</span>
          <Input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tu@correo.com"
            autoComplete="email"
            inputMode="email"
          />
        </label>

        <label className="grid gap-2 text-sm">
          <span className="font-medium">Contraseña</span>
          <PasswordInput
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Tu contraseña"
            autoComplete="current-password"
          />
        </label>

        {error && (
          <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" disabled={enviando} className="w-full">
          {enviando ? "Entrando…" : "Entrar"}
        </Button>

        <p className="text-center text-sm">
          <Link href="/recuperar" className="text-muted-foreground underline-offset-4 hover:text-foreground hover:underline">
            ¿Olvidaste tu contraseña?
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
