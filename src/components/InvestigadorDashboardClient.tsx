"use client";

import { useState } from "react";
import { FourPointStar } from "@/components/FourPointStar";
import { useI18n } from "@/components/I18nProvider";
import type { InvestigadorDashboardData } from "@/lib/investigador/analytics";
import type { MomentoMedicion, VentanaMedicionRow } from "@/types/database";

interface InvestigadorDashboardClientProps {
  initialData: InvestigadorDashboardData;
}

function formatScore(val: number | null): string {
  return val === null ? "—" : String(val);
}

function formatDateLima(iso: string | null): string {
  if (!iso) return "Sin registro";
  return new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

export function InvestigadorDashboardClient({
  initialData,
}: InvestigadorDashboardClientProps) {
  const { dict } = useI18n();
  const t = dict.investigador;
  const [ventanas, setVentanas] = useState<VentanaMedicionRow[]>(
    initialData.ventanas
  );
  const [busyMomento, setBusyMomento] = useState<MomentoMedicion | null>(null);
  const [confirmCloseMomento, setConfirmCloseMomento] =
    useState<MomentoMedicion | null>(null);
  const [estadoFiltro, setEstadoFiltro] = useState<
    "todos" | "activo" | "anonimizado"
  >("todos");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const participantesFiltrados = initialData.participantes.filter((p) =>
    estadoFiltro === "todos" ? true : p.estado_cuenta === estadoFiltro
  );

  async function toggleVentana(momento: MomentoMedicion, abrir: boolean) {
    setErrorMessage(null);
    setStatusMessage(null);
    setBusyMomento(momento);

    try {
      const response = await fetch("/api/investigador/ventanas", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ momento, abierta: abrir }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        ventanas?: VentanaMedicionRow[];
      };

      if (!response.ok) {
        setErrorMessage(
          data.error || "No pudimos actualizar la ventana de medición."
        );
        return;
      }

      if (data.ventanas) {
        setVentanas(data.ventanas);
      }
      setConfirmCloseMomento(null);
      setStatusMessage(
        `Ventana de ${momento === "pre" ? "Preprueba (O₁)" : "Posprueba (O₂)"} ${
          abrir ? "abierta" : "cerrada"
        } correctamente.`
      );
    } catch {
      setErrorMessage(
        "Fallo de conexión al actualizar la ventana de medición."
      );
    } finally {
      setBusyMomento(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Cabecera con exportación CSV anonimizada */}
      <div className="flex flex-col justify-between gap-4 border-b border-azul-cobalto/15 pb-5 sm:flex-row sm:items-end">
        <div>
          <p className="font-heading text-xs font-bold uppercase tracking-widest text-azul-cobalto">
            {t.kicker}
          </p>
          <h1 className="mt-1 font-heading text-2xl font-bold text-azul-noche sm:text-3xl">
            {t.title}
          </h1>
          <p className="mt-1 font-body text-sm text-neutro sm:text-base">
            {t.subtitle}
          </p>
        </div>

        <a
          href="/api/investigador/csv"
          download
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amarillo px-5 py-3 font-heading text-sm font-bold text-azul-noche shadow-sm transition hover:brightness-95"
        >
          <FourPointStar size={14} className="text-azul-noche" />
          <span>{t.exportCsv}</span>
        </a>
      </div>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-error/30 bg-red-50 px-4 py-3 font-body text-sm text-error"
        >
          {errorMessage}
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          className="rounded-xl border border-exito/30 bg-emerald-50 px-4 py-3 font-body text-sm text-exito"
        >
          {statusMessage}
        </div>
      )}

      {/* KPIs agregados */}
      <section
        aria-label="Resumen agregado del estudio"
        className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
      >
        {[
          { label: t.kpiStudents, value: initialData.totales.estudiantes },
          {
            label: t.kpiPairs,
            value: initialData.totales.emparejamientosAceptados,
          },
          {
            label: t.kpiChallenges,
            value: initialData.totales.retosCompletados,
          },
          {
            label: t.kpiLogs,
            value: initialData.totales.registrosPublicados,
          },
          {
            label: t.kpiPre,
            value: initialData.totales.selsaPreCompletados,
          },
          {
            label: t.kpiPost,
            value: initialData.totales.selsaPostCompletados,
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl border border-azul-cobalto/15 bg-white p-4 shadow-sm"
          >
            <p className="font-heading text-[11px] font-bold uppercase tracking-wide text-neutro">
              {kpi.label}
            </p>
            <p className="mt-2 font-heading text-2xl font-bold text-azul-noche">
              {kpi.value}
            </p>
          </div>
        ))}
      </section>

      {/* Control de ventanas Pre / Post + Promedios SELSA-S */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-2xl border border-azul-cobalto/15 bg-white p-5 shadow-sm lg:col-span-7">
          <h2 className="font-heading text-base font-bold text-azul-noche sm:text-lg">
            {t.windowsTitle}
          </h2>
          <p className="mt-1 font-body text-xs text-neutro sm:text-sm">
            {t.windowsDesc}
          </p>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {(["pre", "post"] as const).map((momento) => {
              const row = ventanas.find((v) => v.momento === momento);
              const abierta = Boolean(row?.abierta);
              const isBusy = busyMomento === momento;
              const confirmingClose = confirmCloseMomento === momento;

              return (
                <div
                  key={momento}
                  className="flex flex-col justify-between rounded-xl border border-azul-cobalto/15 bg-crema/60 p-4"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-heading text-sm font-bold text-azul-noche">
                        {momento === "pre"
                          ? "Preprueba (O₁)"
                          : "Posprueba (O₂)"}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-heading text-xs font-bold ${
                          abierta
                            ? "bg-emerald-100 text-exito"
                            : "bg-azul-noche/10 text-neutro"
                        }`}
                      >
                        {abierta ? "Abierta" : "Cerrada"}
                      </span>
                    </div>
                    <p className="mt-2 font-body text-xs text-neutro">
                      Última apertura: {formatDateLima(row?.fecha_apertura ?? null)}
                    </p>
                    <p className="font-body text-xs text-neutro">
                      Último cierre: {formatDateLima(row?.fecha_cierre ?? null)}
                    </p>
                  </div>

                  <div className="mt-4">
                    {abierta ? (
                      confirmingClose ? (
                        <div className="space-y-2 rounded-lg border border-advertencia/40 bg-amber-50 p-2.5">
                          <p className="font-body text-xs text-azul-noche">
                            ¿Confirmas cerrar esta ventana? Se bloqueará el
                            envío de nuevas respuestas.
                          </p>
                          <div className="flex gap-2">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => void toggleVentana(momento, false)}
                              className="rounded-lg bg-error px-3 py-1.5 font-heading text-xs font-bold text-white"
                            >
                              {isBusy ? "Cerrando..." : "Sí, cerrar"}
                            </button>
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => setConfirmCloseMomento(null)}
                              className="rounded-lg border border-azul-cobalto/30 bg-white px-3 py-1.5 font-heading text-xs font-semibold text-azul-noche"
                            >
                              Cancelar
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => setConfirmCloseMomento(momento)}
                          className="w-full rounded-xl border border-error/40 bg-white px-3.5 py-2 font-heading text-xs font-bold text-error transition hover:bg-red-50 disabled:opacity-60"
                        >
                          Cerrar ventana
                        </button>
                      )
                    ) : (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void toggleVentana(momento, true)}
                        className="w-full rounded-xl bg-azul-cobalto px-3.5 py-2 font-heading text-xs font-bold text-crema transition hover:bg-azul-noche disabled:opacity-60"
                      >
                        {isBusy ? "Abriendo..." : "Abrir ventana"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Comparativa agregada Pre vs Post (VD) */}
        <section className="rounded-2xl bg-azul-noche p-5 text-crema shadow-sm lg:col-span-5">
          <h2 className="font-heading text-base font-bold text-crema">
            {t.selsaAvgTitle}
          </h2>
          <p className="mt-1 font-body text-xs text-celeste">
            {t.selsaAvgSubtitle}
          </p>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left font-body text-sm">
              <thead>
                <tr className="border-b border-celeste/20 font-heading text-xs text-celeste">
                  <th className="py-2 pr-3">Subescala</th>
                  <th className="py-2 px-3">Pre (O₁)</th>
                  <th className="py-2 pl-3">Post (O₂)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-celeste/10">
                {(
                  [
                    ["Social", "social"],
                    ["Familiar", "familiar"],
                    ["Romántica", "romantica"],
                  ] as const
                ).map(([label, key]) => (
                  <tr key={key}>
                    <td className="py-2.5 pr-3 font-heading text-xs font-semibold text-crema">
                      {label}
                    </td>
                    <td className="py-2.5 px-3 font-heading text-sm font-bold text-amarillo">
                      {formatScore(initialData.promediosSelsa.pre[key])}
                    </td>
                    <td className="py-2.5 pl-3 font-heading text-sm font-bold text-exito-oscuro">
                      {formatScore(initialData.promediosSelsa.post[key])}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>

      {/* Tabla principal VI + VD por codigo_participante */}
      <section className="rounded-2xl border border-azul-cobalto/15 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-base font-bold text-azul-noche sm:text-lg">
              {t.participantsTitle} ({participantesFiltrados.length})
            </h2>
            <p className="font-body text-xs text-neutro">
              {t.participantsSubtitle}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="filtro-estado"
              className="font-heading text-xs font-semibold text-neutro"
            >
              {t.statusFilter}:
            </label>
            <select
              id="filtro-estado"
              value={estadoFiltro}
              onChange={(e) =>
                setEstadoFiltro(
                  e.target.value as "todos" | "activo" | "anonimizado"
                )
              }
              className="rounded-lg border border-azul-cobalto/25 bg-white px-2.5 py-1.5 font-heading text-xs font-semibold text-azul-noche"
            >
              <option value="todos">Todos</option>
              <option value="activo">Activos</option>
              <option value="anonimizado">Anonimizados</option>
            </select>
          </div>
        </div>

        {participantesFiltrados.length === 0 ? (
          <p className="mt-4 font-body text-sm text-neutro">
            No hay participantes registrados para este filtro.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[780px] text-left font-body text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-azul-cobalto/15 font-heading text-[11px] uppercase tracking-wide text-azul-cobalto">
                  <th className="py-2.5 pr-3">Código</th>
                  <th className="py-2.5 px-2">Estado</th>
                  <th className="py-2.5 px-2">Parejas</th>
                  <th className="py-2.5 px-2">Retos 90m</th>
                  <th className="py-2.5 px-2">Registros</th>
                  <th className="py-2.5 px-2">Preg. rec.</th>
                  <th className="py-2.5 px-2">Estrellas</th>
                  <th className="py-2.5 px-2">Pre (S/F/R)</th>
                  <th className="py-2.5 pl-2">Post (S/F/R)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-azul-cobalto/10">
                {participantesFiltrados.map((p) => (
                  <tr key={p.codigo_participante} className="hover:bg-crema/60">
                    <td className="py-2.5 pr-3 font-heading font-bold text-azul-noche">
                      {p.codigo_participante}
                    </td>
                    <td className="py-2.5 px-2">
                      <span
                        className={`rounded-full px-2 py-0.5 font-heading text-[11px] font-semibold ${
                          p.estado_cuenta === "activo"
                            ? "bg-emerald-50 text-exito"
                            : "bg-azul-noche/10 text-neutro"
                        }`}
                      >
                        {p.estado_cuenta}
                      </span>
                    </td>
                    <td className="py-2.5 px-2">{p.emparejamientos_aceptados}</td>
                    <td className="py-2.5 px-2">{p.retos_completados}</td>
                    <td className="py-2.5 px-2">{p.registros_publicados}</td>
                    <td className="py-2.5 px-2">{p.preguntas_recibidas}</td>
                    <td className="py-2.5 px-2 font-heading font-semibold text-azul-cobalto">
                      {p.estrellas_totales}
                    </td>
                    <td className="py-2.5 px-2 font-heading text-xs">
                      {p.selsa_pre_total !== null
                        ? `${p.selsa_pre_social}/${p.selsa_pre_familiar}/${p.selsa_pre_romantica}`
                        : "—"}
                    </td>
                    <td className="py-2.5 pl-2 font-heading text-xs">
                      {p.selsa_post_total !== null
                        ? `${p.selsa_post_social}/${p.selsa_post_familiar}/${p.selsa_post_romantica}`
                        : "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Supervisión humana de emparejamientos (P6) */}
      <section className="rounded-2xl border border-azul-cobalto/15 bg-white p-5 shadow-sm">
        <h2 className="font-heading text-base font-bold text-azul-noche sm:text-lg">
          {t.supervisionTitle} (
          {initialData.emparejamientosSupervision.length})
        </h2>
        <p className="mt-1 font-body text-xs text-neutro">
          {t.supervisionSubtitle}
        </p>

        {initialData.emparejamientosSupervision.length === 0 ? (
          <p className="mt-4 font-body text-sm text-neutro">
            Aún no hay emparejamientos generados.
          </p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[680px] text-left font-body text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-azul-cobalto/15 font-heading text-[11px] uppercase tracking-wide text-azul-cobalto">
                  <th className="py-2.5 pr-3">Pareja</th>
                  <th className="py-2.5 px-2">Origen</th>
                  <th className="py-2.5 px-2">Estado</th>
                  <th className="py-2.5 px-2">Afinidad</th>
                  <th className="py-2.5 pl-2">Motivo explicado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-azul-cobalto/10">
                {initialData.emparejamientosSupervision.map((e) => (
                  <tr key={e.id} className="hover:bg-crema/60">
                    <td className="py-2.5 pr-3 font-heading font-bold text-azul-noche whitespace-nowrap">
                      {e.estudianteACodigo} ↔ {e.estudianteBCodigo}
                    </td>
                    <td className="py-2.5 px-2">
                      <span
                        className={`rounded-full px-2 py-0.5 font-heading text-[11px] font-bold ${
                          e.origen === "IA"
                            ? "bg-azul-cobalto/15 text-azul-cobalto"
                            : "bg-amber-100 text-advertencia"
                        }`}
                      >
                        {e.origen}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 capitalize">{e.estado}</td>
                    <td className="py-2.5 px-2 font-heading font-semibold">
                      {Math.round(e.complementariedad * 100)}%
                    </td>
                    <td className="py-2.5 pl-2 text-neutro">{e.motivo}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
