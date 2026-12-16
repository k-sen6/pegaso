"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { AuthShell } from "@/components/auth-shell";
import { registrar } from "@/lib/auth";

export default function PaginaRegistro() {
  const router = useRouter();
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setAviso(null);

    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    setEnviando(true);
    try {
      const { requiereConfirmacion } = await registrar(
        email.trim(),
        password,
        nombre.trim() || undefined
      );
      if (requiereConfirmacion) {
        setAviso(
          "Cuenta creada. Revisa tu correo y confirma el enlace para iniciar sesión."
        );
        setPassword("");
      } else {
        router.push("/mi-cuenta");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo crear la cuenta.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <AuthShell
      title="Crear cuenta"
      description="Una sola cuenta para comprar, guardar favoritos y vender cuando quieras."
      footer={
        <p>
          ¿Ya tienes cuenta?{" "}
          <Link href="/entrar" className="font-medium text-primary underline-offset-4 hover:underline">
            Inicia sesión
          </Link>
        </p>
      }
    >
      <form onSubmit={enviar} className="grid gap-5">
        <label className="grid gap-2 text-sm">
          <span className="font-medium">Nombre (opcional)</span>
          <Input
            value={nombre}
            onChange={(e) => setNombre(e.target.value)}
            placeholder="Cómo te llamas"
            autoComplete="name"
          />
        </label>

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
            placeholder="Mínimo 6 caracteres"
            autoComplete="new-password"
          />
        </label>

        {error && (
          <p className="rounded-xl bg-destructive/10 px-4 py-3 text-sm text-destructive" role="alert">
            {error}
          </p>
        )}
        {aviso && (
          <p className="rounded-xl bg-primary/10 px-4 py-3 text-sm text-primary" role="status">
            {aviso}
          </p>
        )}

        <Button type="submit" size="lg" disabled={enviando} className="w-full">
          {enviando ? "Creando cuenta…" : "Crear cuenta"}
        </Button>

        <p className="text-center text-xs leading-relaxed text-muted-foreground">
          Publicar productos requiere activar el Plan Vendedor de 1500 CUP al mes.
          Puedes hacerlo más tarde desde tu cuenta.
        </p>
      </form>
    </AuthShell>
  );
}
