"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FourPointStar } from "@/components/FourPointStar";
import { useI18n } from "@/components/I18nProvider";
import { VoiceDictationButton } from "@/components/VoiceDictationButton";
import { APP_ROUTES } from "@/lib/routes";
import type { PerfilRow } from "@/types/database";

const CICLOS = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X"] as const;

interface PerfilFormProps {
  initialPerfil: PerfilRow | null;
  codigoParticipante: string;
}

export function PerfilForm({
  initialPerfil,
  codigoParticipante,
}: PerfilFormProps) {
  const router = useRouter();
  const { dict } = useI18n();
  const [sabeTexto, setSabeTexto] = useState(initialPerfil?.sabe_texto ?? "");
  const [gustaTexto, setGustaTexto] = useState(
    initialPerfil?.gusta_texto ?? ""
  );
  const [aprenderTexto, setAprenderTexto] = useState(
    initialPerfil?.aprender_texto ?? ""
  );
  const [ciclo, setCiclo] = useState(initialPerfil?.ciclo ?? "");
  const [procedencia, setProcedencia] = useState(
    initialPerfil?.procedencia ?? ""
  );
  const [sexoOpcional, setSexoOpcional] = useState(
    initialPerfil?.sexo_opcional ?? ""
  );

  const [savedPerfil, setSavedPerfil] = useState<PerfilRow | null>(
    initialPerfil
  );
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  async function savePerfil(redirectAfter: boolean) {
    setErrorMessage(null);
    setSuccessMessage(null);

    if (
      sabeTexto.trim().length < 5 ||
      gustaTexto.trim().length < 5 ||
      aprenderTexto.trim().length < 5 ||
      !ciclo ||
      procedencia.trim().length < 2
    ) {
      setErrorMessage(
        "Completa los campos obligatorios: qué sabes, qué te gusta, qué quieres aprender, ciclo y procedencia."
      );
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/perfil", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sabe_texto: sabeTexto,
          gusta_texto: gustaTexto,
          aprender_texto: aprenderTexto,
          ciclo,
          procedencia,
          sexo_opcional: sexoOpcional || null,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        perfil?: PerfilRow;
        redirectTo?: string;
      };

      if (!response.ok) {
        setErrorMessage(
          data.error || "No pudimos guardar tu perfil. Inténtalo nuevamente."
        );
        return;
      }

      if (data.perfil) {
        setSavedPerfil(data.perfil);
      }

      if (redirectAfter) {
        router.push(data.redirectTo || APP_ROUTES["SCR-03"].path);
        router.refresh();
      } else {
        setSuccessMessage(
          "Tu perfil se guardó correctamente. Ya puedes solicitar sugerencias de emparejamiento."
        );
        router.refresh();
      }
    } catch {
      setErrorMessage(
        "Hubo un problema de conexión. Tus textos siguen aquí, vuelve a intentarlo."
      );
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void savePerfil(true);
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      <form
        onSubmit={handleSubmit}
        noValidate
        className="space-y-5 rounded-2xl border border-azul-cobalto/15 bg-white p-5 shadow-sm sm:p-7 lg:col-span-8"
      >
        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="perfil-sabe"
              className="block font-heading text-sm font-bold text-azul-noche"
            >
              {dict.perfilForm.sabeLabel} <span className="text-error">*</span>
            </label>
            <VoiceDictationButton
              disabled={loading}
              onTranscript={(text) =>
                setSabeTexto((prev) => (prev ? `${prev.trim()} ${text}` : text))
              }
            />
          </div>
          <p id="perfil-sabe-hint" className="mt-1 font-body text-xs text-neutro">
            {dict.perfilForm.sabeHint}
          </p>
          <textarea
            id="perfil-sabe"
            name="sabe_texto"
            rows={3}
            required
            disabled={loading}
            aria-describedby="perfil-sabe-hint"
            value={sabeTexto}
            onChange={(e) => setSabeTexto(e.target.value)}
            placeholder={dict.perfilForm.sabePlaceholder}
            className="mt-2 w-full rounded-xl border border-azul-cobalto/25 bg-crema/40 px-3.5 py-2.5 font-body text-base text-azul-noche placeholder:text-neutro/65 focus:bg-white disabled:opacity-60"
          />
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="perfil-gusta"
              className="block font-heading text-sm font-bold text-azul-noche"
            >
              {dict.perfilForm.gustaLabel} <span className="text-error">*</span>
            </label>
            <VoiceDictationButton
              disabled={loading}
              onTranscript={(text) =>
                setGustaTexto((prev) =>
                  prev ? `${prev.trim()} ${text}` : text
                )
              }
            />
          </div>
          <p id="perfil-gusta-hint" className="mt-1 font-body text-xs text-neutro">
            {dict.perfilForm.gustaHint}
          </p>
          <textarea
            id="perfil-gusta"
            name="gusta_texto"
            rows={3}
            required
            disabled={loading}
            aria-describedby="perfil-gusta-hint"
            value={gustaTexto}
            onChange={(e) => setGustaTexto(e.target.value)}
            placeholder={dict.perfilForm.gustaPlaceholder}
            className="mt-2 w-full rounded-xl border border-azul-cobalto/25 bg-crema/40 px-3.5 py-2.5 font-body text-base text-azul-noche placeholder:text-neutro/65 focus:bg-white disabled:opacity-60"
          />
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="perfil-aprender"
              className="block font-heading text-sm font-bold text-azul-noche"
            >
              {dict.perfilForm.aprenderLabel}{" "}
              <span className="text-error">*</span>
            </label>
            <VoiceDictationButton
              disabled={loading}
              onTranscript={(text) =>
                setAprenderTexto((prev) =>
                  prev ? `${prev.trim()} ${text}` : text
                )
              }
            />
          </div>
          <p
            id="perfil-aprender-hint"
            className="mt-1 font-body text-xs text-neutro"
          >
            {dict.perfilForm.aprenderHint}
          </p>
          <textarea
            id="perfil-aprender"
            name="aprender_texto"
            rows={3}
            required
            disabled={loading}
            aria-describedby="perfil-aprender-hint"
            value={aprenderTexto}
            onChange={(e) => setAprenderTexto(e.target.value)}
            placeholder={dict.perfilForm.aprenderPlaceholder}
            className="mt-2 w-full rounded-xl border border-azul-cobalto/25 bg-crema/40 px-3.5 py-2.5 font-body text-base text-azul-noche placeholder:text-neutro/65 focus:bg-white disabled:opacity-60"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-3">
          <div>
            <label
              htmlFor="perfil-ciclo"
              className="block font-heading text-xs font-bold uppercase tracking-wide text-azul-noche"
            >
              {dict.perfilForm.cicloLabel} <span className="text-error">*</span>
            </label>
            <select
              id="perfil-ciclo"
              name="ciclo"
              required
              disabled={loading}
              value={ciclo}
              onChange={(e) => setCiclo(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-azul-cobalto/25 bg-white px-3 py-2.5 font-body text-base text-azul-noche disabled:opacity-60"
            >
              <option value="">{dict.perfilForm.cicloPlaceholder}</option>
              {CICLOS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="perfil-procedencia"
              className="block font-heading text-xs font-bold uppercase tracking-wide text-azul-noche"
            >
              {dict.perfilForm.procedenciaLabel} <span className="text-error">*</span>
            </label>
            <input
              id="perfil-procedencia"
              name="procedencia"
              type="text"
              required
              disabled={loading}
              value={procedencia}
              onChange={(e) => setProcedencia(e.target.value)}
              placeholder={dict.perfilForm.procedenciaPlaceholder}
              className="mt-1.5 w-full rounded-xl border border-azul-cobalto/25 bg-white px-3 py-2.5 font-body text-base text-azul-noche placeholder:text-neutro/65 disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="perfil-sexo"
              className="block font-heading text-xs font-bold uppercase tracking-wide text-azul-noche"
            >
              {dict.perfilForm.sexoLabel}
            </label>
            <select
              id="perfil-sexo"
              name="sexo_opcional"
              disabled={loading}
              value={sexoOpcional}
              onChange={(e) => setSexoOpcional(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-azul-cobalto/25 bg-white px-3 py-2.5 font-body text-base text-azul-noche disabled:opacity-60"
            >
              <option value="">{dict.perfilForm.sexoNone}</option>
              <option value="Femenino">{dict.perfilForm.sexoF}</option>
              <option value="Masculino">{dict.perfilForm.sexoM}</option>
              <option value="Otro">{dict.perfilForm.sexoO}</option>
            </select>
          </div>
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-error/30 bg-red-50 px-4 py-3 font-body text-sm text-error"
          >
            {errorMessage}
          </div>
        )}

        {successMessage && (
          <div
            role="status"
            className="rounded-xl border border-exito/30 bg-emerald-50 px-4 py-3 font-body text-sm text-exito"
          >
            {successMessage}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center rounded-xl bg-amarillo px-5 py-3 font-heading text-sm font-bold text-azul-noche shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? dict.perfilForm.saving : dict.perfilForm.saveAndMatch}
          </button>

          {savedPerfil && (
            <button
              type="button"
              disabled={loading}
              onClick={() => void savePerfil(false)}
              className="inline-flex items-center justify-center rounded-xl border border-azul-cobalto/30 bg-white px-4 py-3 font-heading text-sm font-semibold text-azul-cobalto transition hover:bg-azul-cobalto/5 disabled:opacity-60"
            >
              {dict.perfilForm.saveOnly}
            </button>
          )}
        </div>
      </form>

      <aside className="space-y-4 lg:col-span-4">
        <div className="rounded-2xl border border-azul-cobalto/15 bg-azul-noche p-5 text-crema shadow-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-heading text-xs font-bold uppercase tracking-wider text-amarillo">
              <FourPointStar size={14} className="text-amarillo" />
              {dict.perfilForm.statusTitle}
            </span>
            <span
              className={`rounded-full px-2.5 py-0.5 font-heading text-[11px] font-bold ${
                savedPerfil
                  ? "bg-exito-oscuro/20 text-exito-oscuro"
                  : "bg-amarillo/20 text-amarillo"
              }`}
            >
              {savedPerfil
                ? dict.perfilForm.statusComplete
                : dict.perfilForm.statusPending}
            </span>
          </div>

          <p className="mt-3 font-heading text-sm font-semibold text-crema">
            {codigoParticipante}
          </p>
          <p className="mt-2 font-body text-sm leading-relaxed text-celeste">
            {savedPerfil
              ? dict.perfilForm.statusReadyDesc
              : dict.perfilForm.statusPendingDesc}
          </p>

          {savedPerfil && (
            <Link
              href={APP_ROUTES["SCR-03"].path}
              className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-azul-cobalto px-4 py-2.5 font-heading text-xs font-bold text-crema transition hover:bg-amarillo hover:text-azul-noche"
            >
              {dict.perfilForm.goToMatches}
            </Link>
          )}
        </div>

        <div className="rounded-2xl border border-azul-cobalto/15 bg-white p-5 shadow-sm">
          <h2 className="font-heading text-sm font-bold text-azul-noche">
            {dict.perfilForm.privacyTitle}
          </h2>
          <p className="mt-2 font-body text-sm leading-relaxed text-neutro">
            {dict.perfilForm.privacyDesc}
          </p>
        </div>
      </aside>
    </div>
  );
}
