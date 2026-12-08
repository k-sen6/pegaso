"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { AuthShell } from "@/components/auth-shell";
import { registrar, type PerfilVendedor } from "@/lib/auth";
import { telefonoValido } from "@/lib/whatsapp";
import { PROVINCIAS, SECTORES } from "@/lib/perfil-opciones";

export default function PaginaRegistro() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [perfil, setPerfil] = useState<PerfilVendedor>({
    nombre: "",
    sector: "agroalimentario",
    provincia: "La Habana",
    municipio: "",
    descripcion: "",
    telefono: "",
    direccion: "",
  });
  const [aviso, setAviso] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setAviso(null);

    if (!perfil.nombre.trim() || !perfil.municipio.trim()) {
      setError("Completa el nombre de tu tienda y el municipio.");
      return;
    }
    if (!telefonoValido(perfil.telefono)) {
      setError("Escribe un WhatsApp válido (8 dígitos, ej. 5 123 4567).");
      return;
    }
    if (!perfil.direccion?.trim()) {
      setError("Añade una dirección para que los clientes sepan dónde recoger.");
      return;
    }
    if (password.length < 6) {
      setError("La contraseña debe tener al menos 6 caracteres.");
      return;
    }

    setEnviando(true);
    try {
      const { requiereConfirmacion } = await registrar(email.trim(), password, {
        ...perfil,
        nombre: perfil.nombre.trim(),
        municipio: perfil.municipio.trim(),
        descripcion: perfil.descripcion.trim(),
        telefono: perfil.telefono.trim(),
        direccion: perfil.direccion?.trim(),
      });
      if (requiereConfirmacion) {
        setAviso("Cuenta creada. Revisa tu correo y confirma el enlace para iniciar sesión.");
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

  function alEnfocar(e: React.FocusEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) {
    const el = e.currentTarget;
    window.setTimeout(() => {
      el.scrollIntoView({ block: "center", behavior: "smooth" });
    }, 250);
  }

  return (
    <AuthShell
      title="Crear cuenta"
      description="Registra tu tienda para publicar productos y recibir pedidos."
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
          <span className="font-medium">Nombre de la tienda</span>
          <Input
            value={perfil.nombre}
            onChange={(e) => setPerfil({ ...perfil, nombre: e.target.value })}
            onFocus={alEnfocar}
            placeholder="Ej. Cosecha del Valle"
            autoComplete="organization"
            required
          />
        </label>

        <div className="grid min-w-0 gap-4 sm:grid-cols-2">
          <label className="grid min-w-0 gap-2 text-sm">
            <span className="font-medium">Sector</span>
            <Select
              value={perfil.sector}
              onChange={(e) => setPerfil({ ...perfil, sector: e.target.value })}
              onFocus={alEnfocar}
            >
              {SECTORES.map((s) => (
                <option key={s.valor} value={s.valor}>
                  {s.etiqueta}
                </option>
              ))}
            </Select>
          </label>

          <label className="grid min-w-0 gap-2 text-sm">
            <span className="font-medium">Provincia</span>
            <Select
              value={perfil.provincia}
              onChange={(e) => setPerfil({ ...perfil, provincia: e.target.value })}
              onFocus={alEnfocar}
            >
              {PROVINCIAS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </Select>
          </label>
        </div>

        <label className="grid gap-2 text-sm">
          <span className="font-medium">Municipio</span>
          <Input
            value={perfil.municipio}
            onChange={(e) => setPerfil({ ...perfil, municipio: e.target.value })}
            onFocus={alEnfocar}
            placeholder="Ej. Sagua la Grande"
            required
          />
        </label>

        <label className="grid gap-2 text-sm">
          <span className="font-medium">Descripción (opcional)</span>
          <Textarea
            value={perfil.descripcion}
            onChange={(e) => setPerfil({ ...perfil, descripcion: e.target.value })}
            onFocus={alEnfocar}
            placeholder="Qué vendes y cómo trabajas"
            className="min-h-20"
          />
        </label>

        <label className="grid gap-2 text-sm">
          <span className="font-medium">WhatsApp para clientes</span>
          <Input
            type="tel"
            required
            value={perfil.telefono}
            onChange={(e) => setPerfil({ ...perfil, telefono: e.target.value })}
            onFocus={alEnfocar}
            placeholder="+53 5 123 4567"
            autoComplete="tel"
            inputMode="tel"
          />
          <span className="text-xs text-muted-foreground">
            Será público: los compradores te escriben por aquí.
          </span>
        </label>

        <label className="grid gap-2 text-sm">
          <span className="font-medium">Dirección de recogida</span>
          <Input
            required
            value={perfil.direccion ?? ""}
            onChange={(e) => setPerfil({ ...perfil, direccion: e.target.value })}
            onFocus={alEnfocar}
            placeholder="Calle, número, entre calles, referencia"
            autoComplete="street-address"
          />
        </label>

        <div className="border-t pt-5">
          <p className="text-sm font-medium">Acceso</p>
          <p className="mt-1 text-xs text-muted-foreground">
            Con este correo entrarás a tu panel desde cualquier dispositivo.
          </p>
        </div>

        <label className="grid gap-2 text-sm">
          <span className="font-medium">Correo electrónico</span>
          <Input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onFocus={alEnfocar}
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
            onFocus={alEnfocar}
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
      </form>
    </AuthShell>
  );
}
