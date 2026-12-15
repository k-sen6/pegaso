"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink, Mail, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select, Textarea } from "@/components/ui/input";
import { PROVINCIAS, SECTORES } from "@/lib/perfil-opciones";

const DESTINO = "solicitudes.pegaso@gmail.com";

interface Formulario {
  nombre: string;
  tienda: string;
  whatsapp: string;
  provincia: string;
  sector: string;
  mensaje: string;
}

const VACIO: Formulario = {
  nombre: "",
  tienda: "",
  whatsapp: "",
  provincia: "La Habana",
  sector: "agroalimentario",
  mensaje: "",
};

function asuntoSolicitud(form: Formulario): string {
  return `Solicitud de cuenta Pegaso — ${form.tienda || form.nombre}`;
}

function cuerpoSolicitud(form: Formulario): string {
  return [
    "Hola, quiero abrir una tienda en Pegaso.",
    "",
    `Nombre: ${form.nombre}`,
    `Tienda: ${form.tienda}`,
    `WhatsApp: ${form.whatsapp}`,
    `Provincia: ${form.provincia}`,
    `Sector: ${SECTORES.find((s) => s.valor === form.sector)?.etiqueta ?? form.sector}`,
    "",
    "Cuéntanos:",
    form.mensaje,
  ].join("\n");
}

export function ContactoForm() {
  const [form, setForm] = useState<Formulario>(VACIO);
  const [copiado, setCopiado] = useState(false);

  function enviar(e: React.FormEvent) {
    e.preventDefault();
    const asunto = asuntoSolicitud(form);
    const cuerpo = cuerpoSolicitud(form);
    window.location.href = `mailto:${DESTINO}?subject=${encodeURIComponent(
      asunto
    )}&body=${encodeURIComponent(cuerpo)}`;
  }

  async function copiarCorreo() {
    try {
      await navigator.clipboard.writeText(DESTINO);
      setCopiado(true);
      window.setTimeout(() => setCopiado(false), 2500);
    } catch {
      window.prompt("Copia el correo de Pegaso:", DESTINO);
    }
  }

  const enlaceGmail = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(
    DESTINO
  )}&su=${encodeURIComponent(asuntoSolicitud(form))}&body=${encodeURIComponent(
    cuerpoSolicitud(form)
  )}`;

  return (
    <form
      onSubmit={enviar}
      className="mt-8 grid gap-4 rounded-3xl bg-card p-5 shadow-card sm:p-6"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">Tu nombre</span>
          <Input
            value={form.nombre}
            onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            autoComplete="name"
            required
          />
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">Nombre de la tienda</span>
          <Input
            value={form.tienda}
            onChange={(e) => setForm({ ...form, tienda: e.target.value })}
            autoComplete="organization"
            required
          />
        </label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">WhatsApp</span>
          <Input
            type="tel"
            value={form.whatsapp}
            onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
            placeholder="+53 5 123 4567"
            autoComplete="tel"
            inputMode="tel"
          />
        </label>
        <label className="grid gap-1.5 text-sm">
          <span className="font-medium">Provincia</span>
          <Select
            value={form.provincia}
            onChange={(e) => setForm({ ...form, provincia: e.target.value })}
          >
            {PROVINCIAS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </Select>
        </label>
      </div>

      <label className="grid gap-1.5 text-sm">
        <span className="font-medium">¿Qué vendes?</span>
        <Select
          value={form.sector}
          onChange={(e) => setForm({ ...form, sector: e.target.value })}
        >
          {SECTORES.map((s) => (
            <option key={s.valor} value={s.valor}>
              {s.etiqueta}
            </option>
          ))}
        </Select>
      </label>

      <label className="grid gap-1.5 text-sm">
        <span className="font-medium">Cuéntanos sobre tu negocio</span>
        <Textarea
          value={form.mensaje}
          onChange={(e) => setForm({ ...form, mensaje: e.target.value })}
          rows={5}
          placeholder="Qué productos tienes, desde cuándo vendes, cómo entregas…"
        />
      </label>

      <Button type="submit" size="lg" className="gap-2">
        <Send className="size-4" aria-hidden="true" />
        Enviar solicitud por correo
      </Button>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void copiarCorreo()}
          className="gap-2"
        >
          {copiado ? (
            <Check className="size-4" aria-hidden="true" />
          ) : (
            <Copy className="size-4" aria-hidden="true" />
          )}
          {copiado ? "Correo copiado" : "Copiar correo"}
        </Button>
        <Button asChild variant="ghost" size="sm">
          <a href={enlaceGmail} target="_blank" rel="noopener noreferrer">
            <ExternalLink className="size-4" aria-hidden="true" />
            Abrir en Gmail
          </a>
        </Button>
      </div>

      <p className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
        <Mail className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
        Se abrirá tu aplicación de correo con el mensaje listo para{" "}
        {DESTINO}. Si no se abre, copia el correo o usa Gmail; también puedes
        escribirnos directamente a esa dirección.
      </p>
    </form>
  );
}
