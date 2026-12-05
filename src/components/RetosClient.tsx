"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { FourPointStar } from "@/components/FourPointStar";
import { useI18n } from "@/components/I18nProvider";
import { LUGARES_CAMPUS } from "@/config/verificar";
import type { AcceptedPairOption, EnrichedReto } from "@/lib/retos/queries";
import {
  computeEndTimeLabel,
  validateRetoSchedule,
} from "@/lib/retos/validation";
import { APP_ROUTES } from "@/lib/routes";

interface RetosClientProps {
  initialParejas: AcceptedPairOption[];
  initialRetos: EnrichedReto[];
  defaultDate: string;
}

export function RetosClient({
  initialParejas,
  initialRetos,
  defaultDate,
}: RetosClientProps) {
  const { dict } = useI18n();
  const t = dict.retos;
  const [parejas, setParejas] = useState<AcceptedPairOption[]>(initialParejas);
  const [retos, setRetos] = useState<EnrichedReto[]>(initialRetos);

  const [emparejamientoId, setEmparejamientoId] = useState(
    initialParejas[0]?.emparejamientoId ?? ""
  );
  const [lugarCampus, setLugarCampus] = useState<string>(LUGARES_CAMPUS[0] ?? "");
  const [fecha, setFecha] = useState(defaultDate);
  const [horaInicio, setHoraInicio] = useState("16:00");

  const [submitting, setSubmitting] = useState(false);
  const [busyRetoId, setBusyRetoId] = useState<string | null>(null);
  const [confirmCancelId, setConfirmCancelId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoBanner, setInfoBanner] = useState<{
    tone: "exito" | "advertencia";
    text: string;
  } | null>(null);

  const endTimePreview = computeEndTimeLabel(horaInicio);
  const liveScheduleCheck = validateRetoSchedule(fecha, horaInicio);

  const activos = retos.filter(
    (r) => r.estado === "propuesto" || r.estado === "agendado"
  );
  const completados = retos.filter((r) => r.estado === "completado");
  const cancelados = retos.filter((r) => r.estado === "cancelado");

  async function handleCreateReto(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setInfoBanner(null);

    const check = validateRetoSchedule(fecha, horaInicio);
    if (!check.ok) {
      setErrorMessage(
        check.error || "Horario fuera del rango permitido (08:00–20:00)."
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/retos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          emparejamiento_id: emparejamientoId,
          lugar_campus: lugarCampus,
          fecha,
          hora_inicio: horaInicio,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        parejasAceptadas?: AcceptedPairOption[];
        retos?: EnrichedReto[];
      };

      if (!response.ok) {
        setErrorMessage(
          data.error || "No pudimos agendar el reto. Verifica los datos."
        );
        return;
      }

      if (data.parejasAceptadas) setParejas(data.parejasAceptadas);
      if (data.retos) setRetos(data.retos);

      setInfoBanner({
        tone: "exito",
        text: `¡Reto de 90 minutos agendado (${horaInicio} – ${endTimePreview ?? ""}) en ${lugarCampus}! Cuando lo realicen, ambos confirman aquí para ganar +3 estrellas.`,
      });
    } catch {
      setErrorMessage(
        "Hubo un fallo de conexión al agendar el reto. Inténtalo de nuevo."
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleRespond(
    retoId: string,
    accion: "confirmar" | "cancelar"
  ) {
    setErrorMessage(null);
    setInfoBanner(null);
    setBusyRetoId(retoId);

    try {
      const response = await fetch(`/api/retos/${retoId}/responder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accion }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        acreditoEstrellas?: boolean;
        parejasAceptadas?: AcceptedPairOption[];
        retos?: EnrichedReto[];
      };

      if (!response.ok) {
        setErrorMessage(
          data.error || "No pudimos actualizar el estado del reto."
        );
        return;
      }

      if (data.parejasAceptadas) setParejas(data.parejasAceptadas);
      if (data.retos) setRetos(data.retos);
      setConfirmCancelId(null);

      if (accion === "cancelar") {
        setInfoBanner({
          tone: "advertencia",
          text: "El reto fue cancelado. Puedes agendar otro encuentro cuando gustes.",
        });
      } else if (data.acreditoEstrellas) {
        setInfoBanner({
          tone: "exito",
          text: "¡Reto completado y confirmado por ambos! Ganaste +3 estrellas. Ahora pueden compartir cómo lo hicieron en la Bitácora.",
        });
      } else {
        setInfoBanner({
          tone: "exito",
          text: "Confirmaste la realización del reto. Cuando tu pareja también confirme, ambos recibirán +3 estrellas.",
        });
      }
    } catch {
      setErrorMessage(
        "No pudimos comunicarnos con el servidor. Inténtalo de nuevo."
      );
    } finally {
      setBusyRetoId(null);
    }
  }

  if (parejas.length === 0) {
    return (
      <section className="rounded-2xl border border-azul-cobalto/20 bg-white p-6 shadow-sm sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-amarillo/25 px-3 py-1 font-heading text-xs font-bold text-azul-noche">
          <FourPointStar size={12} className="text-azul-cobalto" />
          <span>{t.noPairsBadge}</span>
        </div>
        <h2 className="mt-3 font-heading text-xl font-bold text-azul-noche sm:text-2xl">
          {t.noPairsTitle}
        </h2>
        <p className="mt-2 max-w-xl font-body text-base text-neutro">
          {t.noPairsDesc}
        </p>
        <div className="mt-6">
          <Link
            href={APP_ROUTES["SCR-03"].path}
            className="inline-flex items-center rounded-xl bg-amarillo px-5 py-3 font-heading text-sm font-bold text-azul-noche shadow-sm transition hover:brightness-95"
          >
            {t.noPairsCta}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Formulario de agendamiento */}
      <form
        onSubmit={handleCreateReto}
        noValidate
        className="space-y-4 rounded-2xl border border-azul-cobalto/15 bg-white p-5 shadow-sm sm:p-6 lg:col-span-5"
      >
        <div>
          <h2 className="font-heading text-lg font-bold text-azul-noche">
            {t.formTitle}
          </h2>
          <p className="mt-1 font-body text-xs text-neutro">{t.formSubtitle}</p>
        </div>

        <div>
          <label
            htmlFor="reto-pareja"
            className="block font-heading text-xs font-bold uppercase tracking-wide text-azul-noche"
          >
            {t.pairLabel}
          </label>
          <select
            id="reto-pareja"
            value={emparejamientoId}
            disabled={submitting}
            onChange={(e) => setEmparejamientoId(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-azul-cobalto/25 bg-white px-3 py-2.5 font-body text-sm text-azul-noche disabled:opacity-60"
          >
            {parejas.map((p) => (
              <option key={p.emparejamientoId} value={p.emparejamientoId}>
                {p.parejaCodigo}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="reto-lugar"
            className="block font-heading text-xs font-bold uppercase tracking-wide text-azul-noche"
          >
            {t.placeLabel}
          </label>
          <select
            id="reto-lugar"
            value={lugarCampus}
            disabled={submitting}
            onChange={(e) => setLugarCampus(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-azul-cobalto/25 bg-white px-3 py-2.5 font-body text-sm text-azul-noche disabled:opacity-60"
          >
            {LUGARES_CAMPUS.map((lugar) => (
              <option key={lugar} value={lugar}>
                {lugar}
              </option>
            ))}
          </select>
          <p className="mt-1 font-body text-[11px] text-neutro">
            {t.noGpsNote}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="reto-fecha"
              className="block font-heading text-xs font-bold uppercase tracking-wide text-azul-noche"
            >
              {t.dateLabel}
            </label>
            <input
              id="reto-fecha"
              type="date"
              required
              disabled={submitting}
              value={fecha}
              onChange={(e) => setFecha(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-azul-cobalto/25 bg-white px-3 py-2.5 font-body text-sm text-azul-noche disabled:opacity-60"
            />
          </div>

          <div>
            <label
              htmlFor="reto-hora"
              className="block font-heading text-xs font-bold uppercase tracking-wide text-azul-noche"
            >
              {t.timeLabel}
            </label>
            <input
              id="reto-hora"
              type="time"
              required
              min="08:00"
              max="18:30"
              disabled={submitting}
              value={horaInicio}
              onChange={(e) => setHoraInicio(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-azul-cobalto/25 bg-white px-3 py-2.5 font-body text-sm text-azul-noche disabled:opacity-60"
            />
          </div>
        </div>

        {/* Vista previa de ventana de 90 min */}
        <div
          className={`rounded-xl border px-3.5 py-2.5 font-body text-xs ${
            liveScheduleCheck.ok
              ? "border-azul-cobalto/20 bg-crema text-azul-noche"
              : "border-error/35 bg-red-50 text-error"
          }`}
        >
          {liveScheduleCheck.ok ? (
            <span>
              {t.windowOk}{" "}
              <strong className="font-heading">
                {horaInicio} – {endTimePreview}
              </strong>
            </span>
          ) : (
            <span>
              {horaInicio} – {endTimePreview ?? "?"} · {t.windowBad}
            </span>
          )}
        </div>

        {errorMessage && (
          <div
            role="alert"
            className="rounded-xl border border-error/30 bg-red-50 px-3.5 py-2.5 font-body text-xs text-error sm:text-sm"
          >
            {errorMessage}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full rounded-xl bg-amarillo px-4 py-3 font-heading text-sm font-bold text-azul-noche shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {submitting ? t.schedulingBtn : t.scheduleBtn}
        </button>
      </form>

      {/* Listado de retos */}
      <div className="space-y-5 lg:col-span-7">
        {infoBanner && (
          <div
            role="status"
            className={`rounded-xl border px-4 py-3 font-body text-sm ${
              infoBanner.tone === "exito"
                ? "border-exito/30 bg-emerald-50 text-exito"
                : "border-advertencia/40 bg-amber-50 text-azul-noche"
            }`}
          >
            {infoBanner.text}
          </div>
        )}

        {retos.length === 0 && (
          <section className="rounded-2xl border border-dashed border-azul-cobalto/30 bg-white/80 p-8 text-center">
            <h2 className="font-heading text-lg font-bold text-azul-noche">
              {t.emptyTitle}
            </h2>
            <p className="mt-2 font-body text-sm text-neutro">{t.emptyDesc}</p>
          </section>
        )}

        {/* Retos agendados / pendientes de confirmación mutua */}
        {activos.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-heading text-base font-bold text-azul-noche">
              {t.activeHeading} ({activos.length})
            </h2>

            {activos.map((reto) => {
              const isBusy = busyRetoId === reto.id;
              const confirmingCancel = confirmCancelId === reto.id;

              return (
                <article
                  key={reto.id}
                  className="rounded-2xl border border-azul-cobalto/20 bg-white p-5 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded-full bg-azul-noche px-3 py-1 font-heading text-xs font-bold text-amarillo">
                      Con {reto.parejaCodigo}
                    </span>
                    <span className="rounded-full bg-celeste/30 px-2.5 py-1 font-heading text-[11px] font-bold text-azul-noche">
                      90 min · {reto.estado}
                    </span>
                  </div>

                  <p className="mt-3 font-heading text-base font-bold text-azul-noche">
                    {reto.lugarCampus}
                  </p>
                  <p className="mt-1 font-body text-sm text-neutro">
                    {reto.fechaLabel} · <strong>{reto.rangoHoraLabel}</strong>
                  </p>

                  <div className="mt-4 border-t border-azul-cobalto/10 pt-3.5">
                    {reto.yoConfirme ? (
                      <p className="rounded-xl bg-celeste/20 px-3.5 py-2.5 font-body text-xs font-medium text-azul-noche">
                        {t.waitingConfirm}
                      </p>
                    ) : confirmingCancel ? (
                      <div className="space-y-2 rounded-xl border border-advertencia/40 bg-amber-50 p-3">
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleRespond(reto.id, "cancelar")
                            }
                            className="rounded-lg bg-error px-3 py-1.5 font-heading text-xs font-bold text-white"
                          >
                            {isBusy ? "..." : t.cancelBtn}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmCancelId(null)}
                            className="rounded-lg border border-azul-cobalto/30 bg-white px-3 py-1.5 font-heading text-xs font-semibold text-azul-noche"
                          >
                            ✕
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleRespond(reto.id, "confirmar")
                          }
                          className="flex-1 rounded-xl bg-azul-cobalto px-4 py-2.5 font-heading text-xs font-bold text-crema transition hover:bg-azul-noche disabled:opacity-60 sm:text-sm"
                        >
                          {isBusy ? "..." : t.confirmDoneBtn}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmCancelId(reto.id)}
                          className="rounded-xl border border-azul-cobalto/25 bg-white px-3.5 py-2.5 font-heading text-xs font-semibold text-neutro hover:border-error/40 hover:text-error"
                        >
                          {t.cancelBtn}
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {/* Retos completados */}
        {completados.length > 0 && (
          <section className="space-y-3">
            <h2 className="font-heading text-base font-bold text-azul-noche">
              {t.completedHeading} ({completados.length})
            </h2>

            {completados.map((reto) => (
              <article
                key={reto.id}
                className="rounded-2xl border border-exito/30 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-azul-noche px-3 py-1 font-heading text-xs font-bold text-amarillo">
                    {reto.parejaCodigo}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-heading text-xs font-bold text-exito">
                    <FourPointStar size={11} className="text-amarillo" />
                    {t.completedBadge}
                  </span>
                </div>

                <p className="mt-3 font-heading text-sm font-bold text-azul-noche sm:text-base">
                  {reto.lugarCampus}
                </p>
                <p className="mt-1 font-body text-xs text-neutro sm:text-sm">
                  {reto.fechaLabel} · {reto.rangoHoraLabel} (90 min)
                </p>

                <div className="mt-4">
                  <Link
                    href={APP_ROUTES["SCR-05"].path}
                    className="inline-flex items-center rounded-xl bg-amarillo px-4 py-2 font-heading text-xs font-bold text-azul-noche transition hover:brightness-95"
                  >
                    {t.goToBitacoraBtn}
                  </Link>
                </div>
              </article>
            ))}
          </section>
        )}

        {/* Retos cancelados */}
        {cancelados.length > 0 && (
          <section className="rounded-2xl border border-azul-cobalto/10 bg-white/60 p-4">
            <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-neutro">
              {t.canceledHeading} ({cancelados.length})
            </h2>
            <ul className="mt-2 space-y-1 font-body text-xs text-neutro">
              {cancelados.map((r) => (
                <li key={r.id}>
                  {r.parejaCodigo} · {r.lugarCampus} ({r.fechaLabel}{" "}
                  {r.rangoHoraLabel})
                </li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </div>
  );
}
