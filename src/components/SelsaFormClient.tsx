"use client";

import { useState, type FormEvent } from "react";
import { useI18n } from "@/components/I18nProvider";
import {
  SELSA_S_CONFIG,
  SELSA_S_ITEMS,
  SELSA_S_LIKERT_LABELS,
} from "@/config/verificar";
import type { SelsaSubscaleScores } from "@/lib/selsa/scoring";
import type { MomentoMedicion, VentanaMedicionRow } from "@/types/database";

interface SelsaFormClientProps {
  ventanas: VentanaMedicionRow[];
  initialScores: {
    pre: SelsaSubscaleScores | null;
    post: SelsaSubscaleScores | null;
  };
}

const SUBESCALA_LABELS = {
  social: "Social",
  familiar: "Familiar",
  romantica: "Romántica",
} as const;

export function SelsaFormClient({
  ventanas,
  initialScores,
}: SelsaFormClientProps) {
  const { dict } = useI18n();
  const t = dict.estrellas;
  const preOpen = Boolean(ventanas.find((v) => v.momento === "pre")?.abierta);
  const postOpen = Boolean(ventanas.find((v) => v.momento === "post")?.abierta);

  const [momento, setMomento] = useState<MomentoMedicion>(
    preOpen || !postOpen ? "pre" : "post"
  );
  const [scores, setScores] = useState(initialScores);
  const [answersByMoment, setAnswersByMoment] = useState<
    Record<MomentoMedicion, Record<number, number>>
  >({
    pre: {},
    post: {},
  });

  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isWindowOpen = momento === "pre" ? preOpen : postOpen;
  const completedScores = scores[momento];
  const currentAnswers = answersByMoment[momento];
  const answeredCount = Object.keys(currentAnswers).length;

  function handleSelectLikert(numeroItem: number, valor: number) {
    setAnswersByMoment((prev) => ({
      ...prev,
      [momento]: {
        ...prev[momento],
        [numeroItem]: valor,
      },
    }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    if (!isWindowOpen) {
      setErrorMessage(
        "Esta ventana de medición está cerrada. Espera a que el investigador la habilite."
      );
      return;
    }

    if (answeredCount < 15) {
      setErrorMessage(
        `Te faltan ${15 - answeredCount} ítems por responder. Completa los 15 ítems antes de enviar.`
      );
      return;
    }

    setSubmitting(true);
    try {
      const respuestas = SELSA_S_ITEMS.map((item) => ({
        numero_item: item.numero_item,
        valor_likert: currentAnswers[item.numero_item],
      }));

      const response = await fetch("/api/cuestionario", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ momento, respuestas }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        puntajes?: SelsaSubscaleScores;
      };

      if (!response.ok) {
        setErrorMessage(
          data.error ||
            "No pudimos registrar tus respuestas. Tus selecciones siguen aquí."
        );
        return;
      }

      if (data.puntajes) {
        setScores((prev) => ({
          ...prev,
          [momento]: data.puntajes ?? null,
        }));
      }

      setSuccessMessage(
        `¡Gracias por responder la ${
          momento === "pre" ? "preprueba (O₁)" : "posprueba (O₂)"
        }! Tus puntajes por subescala quedaron guardados de forma confidencial.`
      );
    } catch {
      setErrorMessage(
        "Hubo un fallo de conexión al enviar el cuestionario. Tus respuestas siguen marcadas, vuelve a intentarlo."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="rounded-2xl border border-azul-cobalto/15 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-heading text-lg font-bold text-azul-noche">
            {t.selsaTitle}
          </h2>
          <p className="mt-1 font-body text-sm text-neutro">{t.selsaDesc}</p>
        </div>
        <span className="rounded-full bg-azul-noche/10 px-3 py-1 font-heading text-[11px] font-semibold text-neutro">
          {SELSA_S_CONFIG.estado}
        </span>
      </div>

      {/* Selector de ventana Pre / Post */}
      <div
        role="tablist"
        aria-label="Ventanas de medición SELSA-S"
        className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2"
      >
        {(["pre", "post"] as const).map((m) => {
          const open = m === "pre" ? preOpen : postOpen;
          const done = Boolean(scores[m]);
          const active = momento === m;

          return (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setMomento(m);
                setErrorMessage(null);
                setSuccessMessage(null);
              }}
              className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition ${
                active
                  ? "border-azul-cobalto bg-azul-cobalto/10"
                  : "border-azul-cobalto/15 bg-crema/50 hover:bg-crema"
              }`}
            >
              <div>
                <p className="font-heading text-sm font-bold text-azul-noche">
                  {m === "pre" ? t.preLabel : t.postLabel}
                </p>
                <p className="font-body text-xs text-neutro">
                  {done
                    ? t.windowDoneDesc
                    : open
                      ? t.windowOpenDesc
                      : t.windowClosedDesc}
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-0.5 font-heading text-xs font-bold ${
                  done
                    ? "bg-emerald-100 text-exito"
                    : open
                      ? "bg-amarillo/40 text-azul-noche"
                      : "bg-azul-noche/10 text-neutro"
                }`}
              >
                {done ? t.statusDone : open ? t.statusOpen : t.statusClosed}
              </span>
            </button>
          );
        })}
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-error/30 bg-red-50 px-4 py-3 font-body text-sm text-error"
        >
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div
          role="status"
          className="mt-4 rounded-xl border border-exito/30 bg-emerald-50 px-4 py-3 font-body text-sm text-exito"
        >
          {successMessage}
        </div>
      )}

      {/* Caso 1: ya respondido -> mostrar puntajes calculados por subescala */}
      {completedScores ? (
        <div className="mt-5 space-y-4 rounded-xl border border-exito/25 bg-crema/60 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-base font-bold text-azul-noche">
              Resultados registrados —{" "}
              {momento === "pre" ? "Preprueba (O₁)" : "Posprueba (O₂)"}
            </h3>
            <span className="rounded-full bg-azul-noche px-3 py-1 font-heading text-xs font-bold text-amarillo">
              Total: {completedScores.total} / 105
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(["social", "familiar", "romantica"] as const).map((sub) => {
              const val = completedScores[sub];
              const pct = Math.round(((val - 5) / 30) * 100);
              return (
                <div
                  key={sub}
                  className="rounded-xl border border-azul-cobalto/15 bg-white p-4"
                >
                  <p className="font-heading text-xs font-bold uppercase tracking-wider text-azul-cobalto">
                    {SUBESCALA_LABELS[sub]}
                  </p>
                  <p className="mt-1 font-heading text-2xl font-bold text-azul-noche">
                    {val} <span className="text-xs font-normal text-neutro">/ 35</span>
                  </p>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-azul-noche/10">
                    <div
                      className="h-full rounded-full bg-azul-cobalto"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ) : !isWindowOpen ? (
        /* Caso 2: ventana cerrada -> bloqueado (RN-06) */
        <div className="mt-5 rounded-xl border border-azul-cobalto/15 bg-crema/60 p-5">
          <p className="font-heading text-sm font-bold text-azul-noche">
            {t.closedBlockedTitle}
          </p>
          <p className="mt-1 font-body text-sm text-neutro">
            {t.closedBlockedDesc}
          </p>
        </div>
      ) : (
        /* Caso 3: ventana abierta -> formulario de 15 ítems Likert 1–7 */
        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-azul-noche px-4 py-3 text-crema">
            <p className="font-body text-xs text-celeste sm:text-sm">
              1 – 7 (Likert)
            </p>
            <span className="font-heading text-xs font-bold text-amarillo">
              {t.answeredProgress}: {answeredCount} / 15
            </span>
          </div>

          <ol className="space-y-4">
            {SELSA_S_ITEMS.map((item) => {
              const selected = currentAnswers[item.numero_item];
              return (
                <li
                  key={item.numero_item}
                  className="rounded-xl border border-azul-cobalto/15 bg-crema/40 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-heading text-xs font-bold text-azul-cobalto">
                      Ítem {item.numero_item} · {SUBESCALA_LABELS[item.subescala]}
                    </span>
                    {selected && (
                      <span className="font-heading text-xs font-semibold text-exito">
                        Marcado: {selected}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 font-body text-sm text-azul-noche sm:text-base">
                    {item.texto}
                  </p>

                  <fieldset className="mt-3">
                    <legend className="sr-only">
                      Escala Likert 1 a 7 para ítem {item.numero_item}
                    </legend>
                    <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                      {SELSA_S_LIKERT_LABELS.map((opt) => {
                        const isChecked = selected === opt.valor;
                        return (
                          <label
                            key={opt.valor}
                            title={opt.etiqueta}
                            className={`flex cursor-pointer flex-col items-center justify-center rounded-lg border py-2 font-heading text-xs font-bold transition ${
                              isChecked
                                ? "border-azul-cobalto bg-azul-cobalto text-crema shadow-sm"
                                : "border-azul-cobalto/20 bg-white text-azul-noche hover:border-azul-cobalto/50"
                            }`}
                          >
                            <input
                              type="radio"
                              name={`selsa-item-${item.numero_item}`}
                              value={opt.valor}
                              checked={isChecked}
                              disabled={submitting}
                              onChange={() =>
                                handleSelectLikert(item.numero_item, opt.valor)
                              }
                              className="sr-only"
                            />
                            <span>{opt.valor}</span>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                </li>
              );
            })}
          </ol>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-azul-cobalto/15 pt-4">
            <p className="font-body text-xs text-neutro">
              Una vez enviadas, las respuestas quedan registradas y no se pueden
              modificar.
            </p>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-amarillo px-5 py-3 font-heading text-sm font-bold text-azul-noche shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting
                ? "Calculando y guardando..."
                : `Enviar ${momento === "pre" ? "preprueba (O₁)" : "posprueba (O₂)"}`}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
