"use client";

import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { FourPointStar } from "@/components/FourPointStar";
import { useI18n } from "@/components/I18nProvider";
import { VoiceDictationButton } from "@/components/VoiceDictationButton";
import type {
  CompletedRetoOption,
  EnrichedRegistro,
} from "@/lib/bitacora/queries";
import { APP_ROUTES } from "@/lib/routes";
import type { VisibilidadRegistro } from "@/types/database";

interface BitacoraClientProps {
  initialRetos: CompletedRetoOption[];
  initialRegistros: EnrichedRegistro[];
}

export function BitacoraClient({
  initialRetos,
  initialRegistros,
}: BitacoraClientProps) {
  const { dict } = useI18n();
  const t = dict.bitacora;
  const [retos, setRetos] = useState<CompletedRetoOption[]>(initialRetos);
  const [registros, setRegistros] =
    useState<EnrichedRegistro[]>(initialRegistros);

  const [retoId, setRetoId] = useState(initialRetos[0]?.retoId ?? "");
  const [textoComo, setTextoComo] = useState("");
  const [visibilidad, setVisibilidad] =
    useState<VisibilidadRegistro>("comunidad");
  const [imagenFile, setImagenFile] = useState<File | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [publishing, setPublishing] = useState(false);
  const [questionDrafts, setQuestionDrafts] = useState<Record<string, string>>(
    {}
  );
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  async function handlePublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setInfoMessage(null);

    if (!retoId) {
      setErrorMessage("Selecciona un reto completado para publicar.");
      return;
    }

    if (textoComo.trim().length < 10) {
      setErrorMessage(
        "Cuéntanos en al menos una frase clara cómo lo hicieron (mínimo 10 caracteres)."
      );
      return;
    }

    setPublishing(true);
    try {
      const formData = new FormData();
      formData.set("reto_id", retoId);
      formData.set("texto_como", textoComo.trim());
      formData.set("visibilidad", visibilidad);
      if (imagenFile) {
        formData.set("imagen", imagenFile);
      }

      const response = await fetch("/api/registros", {
        method: "POST",
        body: formData,
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        retosCompletados?: CompletedRetoOption[];
        registros?: EnrichedRegistro[];
      };

      if (!response.ok) {
        setErrorMessage(
          data.error ||
            "No pudimos publicar el registro. Tu borrador sigue aquí."
        );
        return;
      }

      if (data.retosCompletados) setRetos(data.retosCompletados);
      if (data.registros) setRegistros(data.registros);

      setTextoComo("");
      setImagenFile(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setInfoMessage(
        "¡Registro publicado! Cada autor recibió +2 estrellas por compartir cómo lo hicieron."
      );
    } catch {
      setErrorMessage(
        "Hubo un fallo de conexión al publicar. Tu borrador sigue aquí, intenta de nuevo."
      );
    } finally {
      setPublishing(false);
    }
  }

  async function handleAskQuestion(registroId: string) {
    const draft = (questionDrafts[registroId] || "").trim();
    setErrorMessage(null);
    setInfoMessage(null);

    if (draft.length < 5) {
      setErrorMessage("Escribe una pregunta clara sobre cómo lo hicieron.");
      return;
    }

    setBusyId(`ask-${registroId}`);
    try {
      const response = await fetch(`/api/registros/${registroId}/preguntas`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto_pregunta: draft }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        registros?: EnrichedRegistro[];
      };

      if (!response.ok) {
        setErrorMessage(data.error || "No pudimos enviar tu pregunta.");
        return;
      }

      if (data.registros) setRegistros(data.registros);
      setQuestionDrafts((prev) => ({ ...prev, [registroId]: "" }));
      setInfoMessage(
        "¡Pregunta publicada! Ganaste +1 estrella por preguntar cómo lo hicieron."
      );
    } catch {
      setErrorMessage("Fallo de conexión al enviar tu pregunta.");
    } finally {
      setBusyId(null);
    }
  }

  async function handleAnswerQuestion(preguntaId: string) {
    const draft = (answerDrafts[preguntaId] || "").trim();
    setErrorMessage(null);
    setInfoMessage(null);

    if (draft.length < 3) {
      setErrorMessage("Escribe una respuesta clara antes de enviarla.");
      return;
    }

    setBusyId(`ans-${preguntaId}`);
    try {
      const response = await fetch(`/api/preguntas/${preguntaId}/responder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto_respuesta: draft }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        registros?: EnrichedRegistro[];
      };

      if (!response.ok) {
        setErrorMessage(data.error || "No pudimos guardar tu respuesta.");
        return;
      }

      if (data.registros) setRegistros(data.registros);
      setAnswerDrafts((prev) => ({ ...prev, [preguntaId]: "" }));
      setInfoMessage(
        "¡Respuesta publicada! Ganaste +1 estrella por responder en tu registro."
      );
    } catch {
      setErrorMessage("Fallo de conexión al enviar tu respuesta.");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Columna izquierda: publicar registro tras reto completado */}
      <div className="lg:col-span-5">
        {retos.length === 0 ? (
          <section className="rounded-2xl border border-azul-cobalto/20 bg-white p-6 shadow-sm">
            <div className="inline-flex items-center gap-2 rounded-full bg-amarillo/25 px-3 py-1 font-heading text-xs font-bold text-azul-noche">
              <FourPointStar size={12} className="text-azul-cobalto" />
              <span>{t.noRetosBadge}</span>
            </div>
            <h2 className="mt-3 font-heading text-lg font-bold text-azul-noche">
              {t.noRetosTitle}
            </h2>
            <p className="mt-2 font-body text-sm text-neutro">
              {t.noRetosDesc}
            </p>
            <Link
              href={APP_ROUTES["SCR-04"].path}
              className="mt-4 inline-flex items-center rounded-xl bg-amarillo px-4 py-2.5 font-heading text-xs font-bold text-azul-noche transition hover:brightness-95"
            >
              {t.noRetosCta}
            </Link>
          </section>
        ) : (
          <form
            onSubmit={handlePublish}
            noValidate
            className="space-y-4 rounded-2xl border border-azul-cobalto/15 bg-white p-5 shadow-sm sm:p-6"
          >
            <div>
              <h2 className="font-heading text-lg font-bold text-azul-noche">
                {t.formTitle}
              </h2>
              <p className="mt-1 font-body text-xs text-neutro">
                {t.formSubtitle}
              </p>
            </div>

            <div>
              <label
                htmlFor="reg-reto"
                className="block font-heading text-xs font-bold uppercase tracking-wide text-azul-noche"
              >
                {t.retoLabel}
              </label>
              <select
                id="reg-reto"
                value={retoId}
                disabled={publishing}
                onChange={(e) => setRetoId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-azul-cobalto/25 bg-white px-3 py-2.5 font-body text-sm text-azul-noche"
              >
                {retos.map((r) => (
                  <option key={r.retoId} value={r.retoId}>
                    Con {r.parejaCodigo} · {r.lugarCampus} ({r.fechaLabel})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="reg-texto"
                  className="block font-heading text-xs font-bold uppercase tracking-wide text-azul-noche"
                >
                  {t.textoLabel} <span className="text-error">*</span>
                </label>
                <VoiceDictationButton
                  disabled={publishing}
                  onTranscript={(text) =>
                    setTextoComo((prev) =>
                      prev ? `${prev.trim()} ${text}` : text
                    )
                  }
                />
              </div>
              <textarea
                id="reg-texto"
                rows={4}
                required
                disabled={publishing}
                value={textoComo}
                onChange={(e) => setTextoComo(e.target.value)}
                placeholder={t.textoPlaceholder}
                className="mt-1.5 w-full rounded-xl border border-azul-cobalto/25 bg-crema/40 px-3.5 py-2.5 font-body text-sm text-azul-noche placeholder:text-neutro/65 focus:bg-white"
              />
            </div>

            <div>
              <label
                htmlFor="reg-imagen"
                className="block font-heading text-xs font-bold uppercase tracking-wide text-azul-noche"
              >
                {t.imageLabel}
              </label>
              <input
                ref={fileInputRef}
                id="reg-imagen"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={publishing}
                onChange={(e) => setImagenFile(e.target.files?.[0] ?? null)}
                className="mt-1.5 block w-full text-xs text-neutro file:mr-3 file:rounded-lg file:border-0 file:bg-azul-cobalto/10 file:px-3 file:py-2 file:font-heading file:text-xs file:font-semibold file:text-azul-cobalto hover:file:bg-azul-cobalto/20"
              />
            </div>

            <fieldset>
              <legend className="font-heading text-xs font-bold uppercase tracking-wide text-azul-noche">
                {t.visibilityLabel}
              </legend>
              <div className="mt-2 grid grid-cols-2 gap-2">
                <label
                  className={`cursor-pointer rounded-xl border p-3 text-xs transition ${
                    visibilidad === "comunidad"
                      ? "border-azul-cobalto bg-azul-cobalto/10 text-azul-noche"
                      : "border-azul-cobalto/20 bg-white text-neutro"
                  }`}
                >
                  <input
                    type="radio"
                    name="visibilidad"
                    value="comunidad"
                    checked={visibilidad === "comunidad"}
                    onChange={() => setVisibilidad("comunidad")}
                    className="mr-1.5 accent-azul-cobalto"
                  />
                  <span className="font-heading font-bold">
                    {t.communityLabel}
                  </span>
                  <p className="mt-1 font-body text-[11px]">{t.communityDesc}</p>
                </label>

                <label
                  className={`cursor-pointer rounded-xl border p-3 text-xs transition ${
                    visibilidad === "solo_autores"
                      ? "border-azul-cobalto bg-azul-cobalto/10 text-azul-noche"
                      : "border-azul-cobalto/20 bg-white text-neutro"
                  }`}
                >
                  <input
                    type="radio"
                    name="visibilidad"
                    value="solo_autores"
                    checked={visibilidad === "solo_autores"}
                    onChange={() => setVisibilidad("solo_autores")}
                    className="mr-1.5 accent-azul-cobalto"
                  />
                  <span className="font-heading font-bold">
                    {t.authorsOnlyLabel}
                  </span>
                  <p className="mt-1 font-body text-[11px]">
                    {t.authorsOnlyDesc}
                  </p>
                </label>
              </div>
            </fieldset>

            <button
              type="submit"
              disabled={publishing}
              className="w-full rounded-xl bg-amarillo px-4 py-3 font-heading text-sm font-bold text-azul-noche shadow-sm transition hover:brightness-95 disabled:opacity-60"
            >
              {publishing ? t.publishingBtn : t.publishBtn}
            </button>
          </form>
        )}
      </div>

      {/* Columna derecha: feed comunitario y preguntas del cómo */}
      <div className="space-y-4 lg:col-span-7">
        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-error/30 bg-red-50 px-4 py-3 font-body text-sm text-error"
          >
            {errorMessage}
          </div>
        )}

        {infoMessage && (
          <div
            role="status"
            className="rounded-xl border border-exito/30 bg-emerald-50 px-4 py-3 font-body text-sm text-exito"
          >
            {infoMessage}
          </div>
        )}

        {registros.length === 0 ? (
          <section className="rounded-2xl border border-dashed border-azul-cobalto/30 bg-white/80 p-8 text-center">
            <h2 className="font-heading text-lg font-bold text-azul-noche">
              {t.emptyTitle}
            </h2>
            <p className="mt-2 font-body text-sm text-neutro">{t.emptyDesc}</p>
          </section>
        ) : (
          registros.map((reg) => (
            <article
              key={reg.id}
              className="rounded-2xl border border-azul-cobalto/15 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="rounded-full bg-azul-noche px-2.5 py-1 font-heading text-xs font-bold text-amarillo">
                    {reg.autorACodigo} &amp; {reg.autorBCodigo}
                  </span>
                  {reg.esAutor && (
                    <span className="rounded-full bg-azul-cobalto/10 px-2.5 py-1 font-heading text-[11px] font-bold text-azul-cobalto">
                      {t.yourLog}
                    </span>
                  )}
                </div>

                <span
                  className={`rounded-full px-2.5 py-1 font-heading text-[11px] font-bold ${
                    reg.visibilidad === "comunidad"
                      ? "bg-celeste/30 text-azul-noche"
                      : "bg-azul-noche/10 text-neutro"
                  }`}
                >
                  {reg.visibilidad === "comunidad"
                    ? t.communityLabel
                    : t.authorsOnlyLabel}
                </span>
              </div>

              <p className="mt-3 whitespace-pre-line font-body text-sm leading-relaxed text-azul-noche sm:text-base">
                {reg.textoComo}
              </p>

              {reg.imagenUrl && (
                <div className="mt-4 overflow-hidden rounded-xl border border-azul-cobalto/15 bg-crema">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={reg.imagenUrl}
                    alt={`Evidencia del proceso de ${reg.autorACodigo} y ${reg.autorBCodigo}`}
                    className="max-h-72 w-full object-cover"
                  />
                </div>
              )}

              {/* Bloque de preguntas del cómo y respuestas */}
              <div className="mt-5 border-t border-azul-cobalto/10 pt-4">
                <h3 className="font-heading text-xs font-bold uppercase tracking-wider text-azul-cobalto">
                  {t.questionsHeading} ({reg.preguntas.length})
                </h3>

                {reg.preguntas.length > 0 && (
                  <ul className="mt-3 space-y-3">
                    {reg.preguntas.map((q) => (
                      <li
                        key={q.id}
                        className="rounded-xl border border-azul-cobalto/10 bg-crema/60 p-3.5"
                      >
                        <p className="font-body text-sm text-azul-noche">
                          <strong className="font-heading text-xs text-azul-cobalto">
                            {q.autorPreguntaCodigo} {t.askedLabel}:{" "}
                          </strong>
                          {q.textoPregunta}
                        </p>

                        {q.textoRespuesta ? (
                          <p className="mt-2 border-l-2 border-amarillo pl-3 font-body text-sm text-azul-noche/90">
                            <strong className="font-heading text-xs text-azul-noche">
                              {q.respondidoPorCodigo ?? "Autor"} {t.answeredLabel}:{" "}
                            </strong>
                            {q.textoRespuesta}
                          </p>
                        ) : reg.esAutor ? (
                          <div className="mt-2.5 flex flex-col gap-2 sm:flex-row">
                            <input
                              type="text"
                              value={answerDrafts[q.id] ?? ""}
                              disabled={busyId === `ans-${q.id}`}
                              onChange={(e) =>
                                setAnswerDrafts((prev) => ({
                                  ...prev,
                                  [q.id]: e.target.value,
                                }))
                              }
                              placeholder={t.answerPlaceholder}
                              className="flex-1 rounded-lg border border-azul-cobalto/25 bg-white px-3 py-2 font-body text-xs text-azul-noche sm:text-sm"
                            />
                            <button
                              type="button"
                              disabled={busyId === `ans-${q.id}`}
                              onClick={() => void handleAnswerQuestion(q.id)}
                              className="rounded-lg bg-azul-cobalto px-3.5 py-2 font-heading text-xs font-bold text-crema transition hover:bg-azul-noche disabled:opacity-60"
                            >
                              {busyId === `ans-${q.id}` ? "..." : t.answerBtn}
                            </button>
                          </div>
                        ) : (
                          <p className="mt-1.5 font-body text-xs italic text-neutro">
                            {t.waitingAnswer}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}

                {/* Solo otros estudiantes pueden preguntar en registros 'comunidad' (RF10) */}
                {!reg.esAutor && reg.visibilidad === "comunidad" && (
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      value={questionDrafts[reg.id] ?? ""}
                      disabled={busyId === `ask-${reg.id}`}
                      onChange={(e) =>
                        setQuestionDrafts((prev) => ({
                          ...prev,
                          [reg.id]: e.target.value,
                        }))
                      }
                      placeholder={t.askPlaceholder}
                      className="flex-1 rounded-xl border border-azul-cobalto/25 bg-white px-3.5 py-2 font-body text-sm text-azul-noche"
                    />
                    <button
                      type="button"
                      disabled={busyId === `ask-${reg.id}`}
                      onClick={() => void handleAskQuestion(reg.id)}
                      className="rounded-xl bg-amarillo px-4 py-2 font-heading text-xs font-bold text-azul-noche transition hover:brightness-95 disabled:opacity-60"
                    >
                      {busyId === `ask-${reg.id}` ? "..." : t.askBtn}
                    </button>
                  </div>
                )}
              </div>
            </article>
          ))
        )}
      </div>
    </div>
  );
}
