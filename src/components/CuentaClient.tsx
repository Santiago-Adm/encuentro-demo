"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { IDIOMAS_SOPORTADOS } from "@/config/verificar";
import type { IdiomaApp } from "@/types/database";

interface CuentaClientProps {
  codigoParticipante: string;
  versionConsentimiento: string;
  fechaConsentimientoLabel: string;
}

export function CuentaClient({
  codigoParticipante,
  versionConsentimiento,
  fechaConsentimientoLabel,
}: CuentaClientProps) {
  const router = useRouter();
  const { locale, dict } = useI18n();

  const [savingLang, setSavingLang] = useState(false);
  const [langStatus, setLangStatus] = useState<string | null>(null);

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [confirmText, setConfirmText] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  async function handleSelectLanguage(nextLocale: IdiomaApp) {
    setSavingLang(true);
    setLangStatus(null);
    try {
      const response = await fetch("/api/idioma", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idioma: nextLocale }),
      });
      if (response.ok) {
        setLangStatus(dict.pages.cuenta.langSaved);
        router.refresh();
      }
    } finally {
      setSavingLang(false);
    }
  }

  async function handleConfirmDelete() {
    setDeleteError(null);
    if (confirmText.trim().toUpperCase() !== "ELIMINAR") {
      setDeleteError("Escribe exactamente ELIMINAR para confirmar.");
      return;
    }

    setDeleting(true);
    try {
      const response = await fetch("/api/cuenta/eliminar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ confirmacion: confirmText }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        redirectTo?: string;
      };

      if (!response.ok) {
        setDeleteError(
          data.error ||
            "No pudimos procesar la eliminación en este momento. Inténtalo de nuevo."
        );
        return;
      }

      router.push(data.redirectTo || "/?aviso=cuenta_eliminada");
      router.refresh();
    } catch {
      setDeleteError("Fallo de conexión al eliminar la cuenta.");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        {/* Preferencia de idioma (RF15) */}
        <section className="rounded-2xl border border-azul-cobalto/15 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-heading text-lg font-bold text-azul-noche">
            {dict.pages.cuenta.langTitle}
          </h2>
          <p className="mt-1 font-body text-sm text-neutro">
            {dict.pages.cuenta.langDesc}
          </p>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {IDIOMAS_SOPORTADOS.map((item) => {
              const active = item.codigo === locale;
              return (
                <button
                  key={item.codigo}
                  type="button"
                  disabled={savingLang}
                  aria-pressed={active}
                  onClick={() => void handleSelectLanguage(item.codigo)}
                  className={`rounded-xl border p-3.5 text-left transition ${
                    active
                      ? "border-azul-cobalto bg-azul-cobalto/10 ring-1 ring-azul-cobalto"
                      : "border-azul-cobalto/20 bg-crema/40 hover:bg-crema"
                  }`}
                >
                  <span className="font-heading text-xs font-bold uppercase tracking-wider text-azul-cobalto">
                    {item.etiqueta}
                  </span>
                  <p className="mt-1 font-heading text-sm font-bold text-azul-noche">
                    {item.nombre}
                  </p>
                </button>
              );
            })}
          </div>

          {langStatus && (
            <p
              role="status"
              className="mt-3 font-body text-xs font-semibold text-exito"
            >
              {langStatus}
            </p>
          )}
        </section>

        {/* Zona irreversible: eliminación de cuenta con anonimización (RF16 / RN-07) */}
        <section className="rounded-2xl border border-error/30 bg-white p-5 shadow-sm sm:p-6">
          <h2 className="font-heading text-lg font-bold text-error">
            {dict.pages.cuenta.dangerTitle}
          </h2>
          <p className="mt-2 font-body text-sm leading-relaxed text-neutro">
            {dict.pages.cuenta.dangerDesc}
          </p>

          {!showDeleteConfirm ? (
            <button
              type="button"
              onClick={() => {
                setShowDeleteConfirm(true);
                setDeleteError(null);
              }}
              className="mt-5 rounded-xl border border-error/50 bg-red-50 px-4 py-2.5 font-heading text-sm font-bold text-error transition hover:bg-error hover:text-white"
            >
              {dict.pages.cuenta.requestDeleteBtn}
            </button>
          ) : (
            <div className="mt-5 space-y-3 rounded-xl border border-error/35 bg-red-50/70 p-4">
              <label
                htmlFor="confirm-delete-input"
                className="block font-body text-sm font-medium text-azul-noche"
              >
                {dict.pages.cuenta.confirmPrompt}
              </label>
              <input
                id="confirm-delete-input"
                type="text"
                disabled={deleting}
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                placeholder="ELIMINAR"
                className="w-full rounded-lg border border-error/40 bg-white px-3.5 py-2 font-heading text-sm font-bold text-azul-noche"
              />

              {deleteError && (
                <p role="alert" className="font-body text-xs text-error">
                  {deleteError}
                </p>
              )}

              <div className="flex flex-wrap gap-2.5 pt-1">
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => void handleConfirmDelete()}
                  className="rounded-xl bg-error px-4 py-2.5 font-heading text-xs font-bold text-white transition hover:brightness-95 disabled:opacity-60 sm:text-sm"
                >
                  {deleting
                    ? dict.pages.cuenta.deletingBtn
                    : dict.pages.cuenta.confirmBtn}
                </button>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => {
                    setShowDeleteConfirm(false);
                    setConfirmText("");
                    setDeleteError(null);
                  }}
                  className="rounded-xl border border-azul-cobalto/30 bg-white px-4 py-2.5 font-heading text-xs font-semibold text-azul-noche sm:text-sm"
                >
                  {dict.pages.cuenta.cancelBtn}
                </button>
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Resumen de privacidad y consentimiento */}
      <aside className="lg:col-span-5">
        <div className="rounded-2xl bg-azul-noche p-6 text-crema shadow-sm">
          <h2 className="font-heading text-base font-bold text-amarillo">
            {dict.pages.cuenta.privacyTitle}
          </h2>

          <dl className="mt-4 space-y-2.5 font-body text-sm">
            <div className="flex justify-between gap-2 border-b border-celeste/15 pb-2">
              <dt className="text-celeste">Código anónimo</dt>
              <dd className="font-heading font-bold text-crema">
                {codigoParticipante}
              </dd>
            </div>
            <div className="flex justify-between gap-2 border-b border-celeste/15 pb-2">
              <dt className="text-celeste">Versión consentimiento</dt>
              <dd className="font-heading font-semibold text-crema">
                {versionConsentimiento}
              </dd>
            </div>
            <div className="flex justify-between gap-2 pb-1">
              <dt className="text-celeste">Fecha de aceptación</dt>
              <dd className="font-heading text-xs font-semibold text-crema">
                {fechaConsentimientoLabel}
              </dd>
            </div>
          </dl>

          <p className="mt-4 font-body text-xs leading-relaxed text-celeste">
            {dict.pages.cuenta.privacyNote}
          </p>
        </div>
      </aside>
    </div>
  );
}
