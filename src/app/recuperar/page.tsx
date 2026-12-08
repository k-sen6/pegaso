"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { AuthShell } from "@/components/auth-shell";
import { useSesion, actualizarPassword, enviarRecuperacion } from "@/lib/auth";

export default function PaginaRecuperar() {
  const { session, cargando } = useSesion();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmar, setConfirmar] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function pedirEnlace(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setAviso(null);
    setEnviando(true);
    try {
      await enviarRecuperacion(email.trim());
      setAviso(
        "Te enviamos un enlace. Revisa tu correo (y la carpeta de spam) para crear una contraseña nueva."
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo enviar el correo."
      );
    } finally {
      setEnviando(false);
    }
  }

  async function cambiar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setAviso(null);
    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }
    if (password !== confirmar) {
      setError("Las contraseñas no coinciden.");
      return;
    }
    setEnviando(true);
    try {
      await actualizarPassword(password);
      setAviso("Contraseña actualizada. Ya puedes entrar con ella.");
      setPassword("");
      setConfirmar("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo cambiar la contraseña."
      );
    } finally {
      setEnviando(false);
    }
  }

  return (
    <AuthShell
      title="Recuperar contraseña"
      description={
        session
          ? "Elige una contraseña nueva para tu cuenta."
          : "Escribe tu correo y te enviamos un enlace para crear una contraseña nueva."
      }
      footer={
        <p>
          <Link href="/entrar" className="font-medium text-primary underline-offset-4 hover:underline">
            Volver a iniciar sesión
          </Link>
        </p>
      }
    >
      {cargando ? null : session ? (
        <form onSubmit={cambiar} className="mt-8 grid gap-4">
          <label className="grid gap-1.5 text-sm">
            <span className="font-medium">Nueva contraseña</span>
            <PasswordInput
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Mínimo 6 caracteres"
              autoComplete="new-password"
            />
          </label>
          <label className="grid gap-1.5 text-sm">
            <span className="font-medium">Repite la contraseña</span>
            <PasswordInput
              required
              value={confirmar}
              onChange={(e) => setConfirmar(e.target.value)}
              autoComplete="new-password"
              placeholder="Repite tu contraseña"
            />
          </label>

          {error && (
            <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </p>
          )}
          {aviso && (
            <p className="rounded-xl bg-success/10 px-4 py-3 text-sm text-success">
              {aviso}{" "}
              <Link href="/entrar" className="underline">
                Entrar
              </Link>
            </p>
          )}

          <Button type="submit" size="lg" disabled={enviando} className="w-full">
            {enviando ? "Guardando…" : "Guardar contraseña"}
          </Button>
        </form>
      ) : (
        <form onSubmit={pedirEnlace} className="mt-8 grid gap-4">
          <label className="grid gap-1.5 text-sm">
            <span className="font-medium">Correo electrónico</span>
            <Input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@correo.com"
              autoComplete="email"
            />
          </label>

          {error && (
            <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive">
              {error}
            </p>
          )}
          {aviso && (
            <p className="rounded-xl bg-primary/10 px-4 py-3 text-sm text-primary">
              {aviso}
            </p>
          )}

          <Button type="submit" size="lg" disabled={enviando} className="w-full">
            {enviando ? "Enviando…" : "Enviar enlace"}
          </Button>
        </form>
      )}

    </AuthShell>
  );
}
