"use client";

import { useState } from "react";
import Link from "next/link";
import { FourPointStar } from "@/components/FourPointStar";
import { useI18n } from "@/components/I18nProvider";
import type { EnrichedEmparejamiento } from "@/lib/matching/queries";
import { APP_ROUTES } from "@/lib/routes";

interface EmparejamientosClientProps {
  hasPerfil: boolean;
  initialPairs: EnrichedEmparejamiento[];
}

export function EmparejamientosClient({
  hasPerfil,
  initialPairs,
}: EmparejamientosClientProps) {
  const { dict } = useI18n();
  const t = dict.emparejamientos;
  const [pairs, setPairs] = useState<EnrichedEmparejamiento[]>(initialPairs);
  const [requesting, setRequesting] = useState(false);
  const [busyPairId, setBusyPairId] = useState<string | null>(null);
  const [confirmRejectId, setConfirmRejectId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [infoBanner, setInfoBanner] = useState<{
    tone: "exito" | "advertencia";
    text: string;
  } | null>(null);

  const propuestos = pairs.filter((p) => p.estado === "propuesto");
  const aceptados = pairs.filter((p) => p.estado === "aceptado");
  const rechazados = pairs.filter((p) => p.estado === "rechazado");

  async function handleRequestSuggestion() {
    setErrorMessage(null);
    setInfoBanner(null);
    setRequesting(true);

    try {
      const response = await fetch("/api/emparejamientos", {
        method: "POST",
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        origen?: "IA" | "reglas";
        fallbackUsado?: boolean;
        emparejamientos?: EnrichedEmparejamiento[];
      };

      if (!response.ok) {
        setErrorMessage(
          data.error ||
            "No pudimos generar una sugerencia en este momento. Inténtalo de nuevo."
        );
        return;
      }

      if (data.emparejamientos) {
        setPairs(data.emparejamientos);
      }

      if (data.fallbackUsado) {
        setInfoBanner({
          tone: "advertencia",
          text: "Sugerencia generada con el motor de respaldo por reglas de palabras clave (origen: reglas). La explicación y complementariedad están listas para tu decisión.",
        });
      } else {
        setInfoBanner({
          tone: "exito",
          text: "¡Te presentamos a alguien! Revisa el motivo de afinidad sugerido por IA y decide libremente si deseas aceptar.",
        });
      }
    } catch {
      setErrorMessage(
        "No pudimos conectarnos con el servidor. Verifica tu conexión e inténtalo nuevamente."
      );
    } finally {
      setRequesting(false);
    }
  }

  async function handleRespond(pairId: string, accion: "aceptar" | "rechazar") {
    setErrorMessage(null);
    setInfoBanner(null);
    setBusyPairId(pairId);

    try {
      const response = await fetch(`/api/emparejamientos/${pairId}/responder`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accion }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        nuevoEstado?: string;
        acreditoEstrellas?: boolean;
        emparejamientos?: EnrichedEmparejamiento[];
      };

      if (!response.ok) {
        setErrorMessage(
          data.error || "No pudimos registrar tu respuesta. Inténtalo de nuevo."
        );
        return;
      }

      if (data.emparejamientos) {
        setPairs(data.emparejamientos);
      }
      setConfirmRejectId(null);

      if (accion === "rechazar") {
        setInfoBanner({
          tone: "advertencia",
          text: "Sugerencia rechazada. No volveremos a proponer esta pareja y esto no afecta tus próximas sugerencias.",
        });
      } else if (data.acreditoEstrellas) {
        setInfoBanner({
          tone: "exito",
          text: "¡Emparejamiento confirmado por ambos! Ganaste +1 estrella por conectar. Ya pueden agendar su reto presencial de 90 minutos.",
        });
      } else {
        setInfoBanner({
          tone: "exito",
          text: "Registraste tu aceptación. Cuando tu pareja también acepte, el emparejamiento quedará confirmado y ambos recibirán +1 estrella.",
        });
      }
    } catch {
      setErrorMessage(
        "Ocurrió un fallo de conexión al enviar tu respuesta. Inténtalo nuevamente."
      );
    } finally {
      setBusyPairId(null);
    }
  }

  if (!hasPerfil) {
    return (
      <section className="rounded-2xl border border-azul-cobalto/20 bg-white p-6 shadow-sm sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-amarillo/25 px-3 py-1 font-heading text-xs font-bold text-azul-noche">
          <FourPointStar size={12} className="text-azul-cobalto" />
          <span>{t.pendingBadge}</span>
        </div>
        <h2 className="mt-3 font-heading text-xl font-bold text-azul-noche sm:text-2xl">
          {t.pendingTitle}
        </h2>
        <p className="mt-2 max-w-xl font-body text-base text-neutro">
          {t.pendingDesc}
        </p>
        <div className="mt-6">
          <Link
            href={APP_ROUTES["SCR-02"].path}
            className="inline-flex items-center rounded-xl bg-amarillo px-5 py-3 font-heading text-sm font-bold text-azul-noche shadow-sm transition hover:brightness-95"
          >
            {t.pendingCta}
          </Link>
        </div>
      </section>
    );
  }

  return (
    <div className="space-y-6">
      {/* Barra de acción principal */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-azul-cobalto/15 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
        <div>
          <p className="font-heading text-sm font-bold text-azul-noche">
            {t.readyTitle}
          </p>
          <p className="mt-1 font-body text-sm text-neutro">{t.readyDesc}</p>
        </div>
        <button
          type="button"
          disabled={requesting}
          onClick={() => void handleRequestSuggestion()}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amarillo px-5 py-3 font-heading text-sm font-bold text-azul-noche shadow-sm transition hover:brightness-95 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <FourPointStar size={15} className="text-azul-noche" />
          <span>{requesting ? t.requestingBtn : t.requestBtn}</span>
        </button>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-error/30 bg-red-50 px-4 py-3 font-body text-sm text-error"
        >
          {errorMessage}
        </div>
      )}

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

      {/* Estado vacío inicial */}
      {pairs.length === 0 && (
        <section className="rounded-2xl border border-dashed border-azul-cobalto/30 bg-white/80 p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-azul-noche text-amarillo">
            <FourPointStar size={22} />
          </div>
          <h2 className="mt-4 font-heading text-xl font-bold text-azul-noche">
            {t.emptyTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-md font-body text-sm text-neutro sm:text-base">
            {t.emptyDesc}
          </p>
        </section>
      )}

      {/* Propuestos (pendientes de respuesta bilateral) */}
      {propuestos.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-heading text-lg font-bold text-azul-noche">
            {t.proposedHeading} ({propuestos.length})
          </h2>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {propuestos.map((pair) => {
              const porcentaje = Math.round(pair.complementariedad * 100);
              const isBusy = busyPairId === pair.id;
              const confirmingReject = confirmRejectId === pair.id;

              return (
                <article
                  key={pair.id}
                  className="flex flex-col justify-between rounded-2xl border border-azul-cobalto/20 bg-white p-5 shadow-sm"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-azul-noche px-3 py-1 font-heading text-xs font-bold text-amarillo">
                          {pair.pareja.codigoParticipante}
                        </span>
                        {pair.pareja.ciclo && (
                          <span className="rounded-full bg-azul-cobalto/10 px-2.5 py-1 font-heading text-xs font-semibold text-azul-cobalto">
                            Ciclo {pair.pareja.ciclo}
                          </span>
                        )}
                      </div>

                      <span
                        className={`rounded-full px-2.5 py-1 font-heading text-[11px] font-bold ${
                          pair.origen === "IA"
                            ? "bg-azul-cobalto/15 text-azul-cobalto"
                            : "bg-amber-100 text-advertencia"
                        }`}
                      >
                        {t.originLabel}: {pair.origen === "IA" ? "IA" : "Reglas"}
                      </span>
                    </div>

                    <blockquote className="mt-4 rounded-xl border-l-4 border-amarillo bg-crema/80 px-4 py-3 font-body text-sm leading-relaxed text-azul-noche">
                      “{pair.motivo}”
                    </blockquote>

                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-heading font-semibold text-neutro">
                          {t.affinityLabel}
                        </span>
                        <span className="font-heading font-bold text-azul-cobalto">
                          {porcentaje}%
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-azul-noche/10">
                        <div
                          className="h-full rounded-full bg-azul-cobalto"
                          style={{ width: `${porcentaje}%` }}
                        />
                      </div>
                    </div>

                    {pair.pareja.sabe && (
                      <dl className="mt-4 space-y-1.5 font-body text-xs text-neutro sm:text-sm">
                        <div>
                          <dt className="inline font-heading font-semibold text-azul-noche">
                            {t.knowsLabel}:{" "}
                          </dt>
                          <dd className="inline">{pair.pareja.sabe}</dd>
                        </div>
                        {pair.pareja.gusta && (
                          <div>
                            <dt className="inline font-heading font-semibold text-azul-noche">
                              {t.likesLabel}:{" "}
                            </dt>
                            <dd className="inline">{pair.pareja.gusta}</dd>
                          </div>
                        )}
                        {pair.pareja.aprender && (
                          <div>
                            <dt className="inline font-heading font-semibold text-azul-noche">
                              {t.wantsLabel}:{" "}
                            </dt>
                            <dd className="inline">{pair.pareja.aprender}</dd>
                          </div>
                        )}
                      </dl>
                    )}
                  </div>

                  <div className="mt-5 border-t border-azul-cobalto/10 pt-4">
                    {pair.yoAcepte ? (
                      <div className="rounded-xl bg-celeste/20 px-3.5 py-2.5 font-body text-xs font-medium text-azul-noche sm:text-sm">
                        {t.waitingPartner}
                      </div>
                    ) : confirmingReject ? (
                      <div className="space-y-2.5 rounded-xl border border-advertencia/40 bg-amber-50 p-3.5">
                        <p className="font-body text-xs text-azul-noche">
                          {t.confirmRejectText}
                        </p>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              void handleRespond(pair.id, "rechazar")
                            }
                            className="rounded-lg bg-error px-3.5 py-2 font-heading text-xs font-bold text-white transition hover:brightness-95 disabled:opacity-60"
                          >
                            {isBusy ? "..." : t.confirmRejectYes}
                          </button>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => setConfirmRejectId(null)}
                            className="rounded-lg border border-azul-cobalto/30 bg-white px-3.5 py-2 font-heading text-xs font-semibold text-azul-noche"
                          >
                            {t.cancel}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex flex-wrap gap-2.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleRespond(pair.id, "aceptar")}
                          className="flex-1 rounded-xl bg-azul-cobalto px-4 py-2.5 font-heading text-xs font-bold text-crema transition hover:bg-azul-noche disabled:opacity-60 sm:text-sm"
                        >
                          {isBusy ? "..." : t.acceptBtn}
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmRejectId(pair.id)}
                          className="rounded-xl border border-azul-cobalto/25 bg-white px-4 py-2.5 font-heading text-xs font-semibold text-neutro transition hover:border-error/40 hover:text-error disabled:opacity-60 sm:text-sm"
                        >
                          {t.rejectBtn}
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Aceptados (listos para reto de 90 minutos) */}
      {aceptados.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-heading text-lg font-bold text-azul-noche">
            {t.acceptedHeading} ({aceptados.length})
          </h2>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {aceptados.map((pair) => (
              <article
                key={pair.id}
                className="rounded-2xl border border-exito/30 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-azul-noche px-3 py-1 font-heading text-xs font-bold text-amarillo">
                      {pair.pareja.codigoParticipante}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 font-heading text-xs font-bold text-exito">
                      <FourPointStar size={11} className="text-amarillo" />
                      {t.acceptedBadge}
                    </span>
                  </div>
                  <span className="font-heading text-xs font-semibold text-neutro">
                    {t.originLabel}: {pair.origen}
                  </span>
                </div>

                <p className="mt-3 font-body text-sm text-azul-noche">
                  “{pair.motivo}”
                </p>

                <div className="mt-4">
                  <Link
                    href={APP_ROUTES["SCR-04"].path}
                    className="inline-flex items-center justify-center rounded-xl bg-amarillo px-4 py-2.5 font-heading text-xs font-bold text-azul-noche transition hover:brightness-95 sm:text-sm"
                  >
                    {t.proposeRetoBtn}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Historial rechazado (discreto, sin penalización) */}
      {rechazados.length > 0 && (
        <section className="rounded-2xl border border-azul-cobalto/10 bg-white/60 p-4">
          <h2 className="font-heading text-xs font-bold uppercase tracking-wider text-neutro">
            {t.rejectedHeading} ({rechazados.length})
          </h2>
          <ul className="mt-2 space-y-1.5 font-body text-xs text-neutro">
            {rechazados.map((pair) => (
              <li
                key={pair.id}
                className="flex flex-wrap items-center justify-between gap-2 border-t border-azul-cobalto/10 pt-1.5"
              >
                <span className="font-heading font-semibold text-azul-noche/70">
                  {pair.pareja.codigoParticipante}
                </span>
                <span>Origen: {pair.origen}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
