"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { IDIOMAS_SOPORTADOS } from "@/config/verificar";
import type { IdiomaApp } from "@/types/database";

export function LanguageSwitcher() {
  const router = useRouter();
  const { locale } = useI18n();
  const [busy, setBusy] = useState(false);

  async function handleChange(nextLocale: IdiomaApp) {
    if (nextLocale === locale || busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/idioma", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idioma: nextLocale }),
      });
      if (response.ok) {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="group"
      aria-label="Selector de idioma (ES / EN / QU)"
      className="flex items-center gap-1 rounded-full border border-celeste/35 bg-azul-cobalto/50 p-1"
    >
      {IDIOMAS_SOPORTADOS.map((idioma) => {
        const active = idioma.codigo === locale;
        return (
          <button
            key={idioma.codigo}
            type="button"
            disabled={busy}
            aria-pressed={active}
            title={idioma.nombre}
            onClick={() => void handleChange(idioma.codigo)}
            className={`rounded-full px-2.5 py-0.5 font-heading text-xs font-bold transition ${
              active
                ? "bg-amarillo text-azul-noche"
                : "text-crema/90 hover:bg-white/15"
            }`}
          >
            {idioma.etiqueta}
          </button>
        );
      })}
    </div>
  );
}
