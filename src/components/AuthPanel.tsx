"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";
import { CONSENTIMIENTO_INFORMADO } from "@/config/verificar";

type AuthMode = "login" | "register";

export function AuthPanel() {
  const router = useRouter();
  const { locale, dict } = useI18n();
  const [mode, setMode] = useState<AuthMode>("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [consentimientoAceptado, setConsentimientoAceptado] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);

    if (mode === "register" && !consentimientoAceptado) {
      setErrorMessage(dict.auth.consentError);
      return;
    }

    setLoading(true);
    try {
      const endpoint =
        mode === "register" ? "/api/auth/register" : "/api/auth/login";
      const payload =
        mode === "register"
          ? { email, password, consentimientoAceptado, idioma: locale }
          : { email, password };

      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        redirectTo?: string;
      };

      if (!response.ok) {
        setErrorMessage(
          data.error || "Ocurrió un problema al procesar tu solicitud."
        );
        return;
      }

      const target = data.redirectTo || "/perfil";
      router.push(target);
      router.refresh();
    } catch {
      setErrorMessage(
        "No pudimos conectarnos con el servidor. Verifica tu conexión e inténtalo de nuevo."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-2xl border border-celeste/30 bg-crema p-5 text-azul-noche shadow-lg sm:p-6">
      <div
        role="tablist"
        aria-label="Opciones de acceso"
        className="grid grid-cols-2 gap-1 rounded-xl bg-azul-noche/10 p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === "register"}
          onClick={() => {
            setMode("register");
            setErrorMessage(null);
          }}
          className={`rounded-lg px-3 py-2 font-heading text-xs font-bold transition sm:text-sm ${
            mode === "register"
              ? "bg-azul-cobalto text-crema shadow-sm"
              : "text-azul-noche hover:bg-white/60"
          }`}
        >
          {dict.auth.tabRegister}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === "login"}
          onClick={() => {
            setMode("login");
            setErrorMessage(null);
          }}
          className={`rounded-lg px-3 py-2 font-heading text-xs font-bold transition sm:text-sm ${
            mode === "login"
              ? "bg-azul-cobalto text-crema shadow-sm"
              : "text-azul-noche hover:bg-white/60"
          }`}
        >
          {dict.auth.tabLogin}
        </button>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
        <div>
          <label
            htmlFor="auth-email"
            className="block font-heading text-xs font-semibold uppercase tracking-wide text-azul-noche"
          >
            {dict.auth.emailLabel}
          </label>
          <input
            id="auth-email"
            name="email"
            type="email"
            autoComplete="email"
            required
            disabled={loading}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="tu.correo@unsch.edu.pe"
            className="mt-1.5 w-full rounded-lg border border-azul-cobalto/30 bg-white px-3.5 py-2.5 font-body text-base text-azul-noche placeholder:text-neutro/70 disabled:opacity-60"
          />
        </div>

        <div>
          <label
            htmlFor="auth-password"
            className="block font-heading text-xs font-semibold uppercase tracking-wide text-azul-noche"
          >
            {dict.auth.passwordLabel}
          </label>
          <input
            id="auth-password"
            name="password"
            type="password"
            autoComplete={mode === "register" ? "new-password" : "current-password"}
            required
            minLength={8}
            disabled={loading}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={
              mode === "register" ? dict.auth.passwordHint : "••••••••"
            }
            className="mt-1.5 w-full rounded-lg border border-azul-cobalto/30 bg-white px-3.5 py-2.5 font-body text-base text-azul-noche placeholder:text-neutro/70 disabled:opacity-60"
          />
        </div>

        {mode === "register" && (
          <div className="rounded-xl border border-azul-cobalto/25 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-heading text-xs font-bold uppercase tracking-wide text-azul-cobalto">
                {CONSENTIMIENTO_INFORMADO.titulo}
              </p>
              <span className="rounded-full bg-azul-noche/10 px-2.5 py-0.5 font-heading text-[11px] font-semibold text-azul-noche">
                {CONSENTIMIENTO_INFORMADO.version}
              </span>
            </div>

            <p className="mt-2 font-body text-sm leading-relaxed text-azul-noche/90">
              {CONSENTIMIENTO_INFORMADO.resumen}
            </p>

            <label
              htmlFor="auth-consent"
              className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-lg border border-azul-cobalto/20 bg-crema/70 p-3"
            >
              <input
                id="auth-consent"
                name="consentimientoAceptado"
                type="checkbox"
                checked={consentimientoAceptado}
                disabled={loading}
                onChange={(e) => {
                  setConsentimientoAceptado(e.target.checked);
                  if (e.target.checked) setErrorMessage(null);
                }}
                className="mt-1 h-4 w-4 shrink-0 accent-azul-cobalto"
              />
              <span className="font-body text-sm font-medium text-azul-noche">
                {dict.auth.consentCheckbox} ({CONSENTIMIENTO_INFORMADO.version}).
              </span>
            </label>
          </div>
        )}

        {errorMessage && (
          <div
            role="alert"
            className="rounded-lg border border-error/30 bg-red-50 px-3.5 py-2.5 font-body text-sm text-error"
          >
            {errorMessage}
          </div>
        )}

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-amarillo px-4 py-3 font-heading text-sm font-bold text-azul-noche transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {loading
            ? mode === "register"
              ? dict.auth.submittingRegister
              : dict.auth.submittingLogin
            : mode === "register"
              ? dict.auth.submitRegister
              : dict.auth.submitLogin}
        </button>
      </form>
    </div>
  );
}
