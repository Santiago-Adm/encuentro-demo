import { LUGARES_CAMPUS } from "@/config/verificar";

export const DURACION_RETO_MINUTOS = 90 as const;
export const HORA_MIN_INICIO_MINUTOS = 8 * 60; // 08:00
export const HORA_MAX_FIN_MINUTOS = 20 * 60; // 20:00
export const HORA_MAX_INICIO_MINUTOS = HORA_MAX_FIN_MINUTOS - DURACION_RETO_MINUTOS; // 18:30

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function isValidCampusLocation(lugar: string): boolean {
  return LUGARES_CAMPUS.includes(lugar.trim());
}

export function formatMinutesToHHMM(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return `${String(hours).padStart(2, "0")}:${String(mins).padStart(2, "0")}`;
}

export function computeEndTimeLabel(horaInicio: string): string | null {
  const match = TIME_REGEX.exec(horaInicio.trim());
  if (!match) return null;
  const startMinutes = Number(match[1]) * 60 + Number(match[2]);
  return formatMinutesToHHMM((startMinutes + DURACION_RETO_MINUTOS) % (24 * 60));
}

export interface ScheduleValidationResult {
  ok: boolean;
  error?: string;
  isoStart?: string;
  horaInicioLabel?: string;
  horaFinLabel?: string;
}

/**
 * Valida estrictamente RN-04 / RNT-04:
 * - Duración fija de 90 minutos.
 * - Ventana completa dentro de 08:00–20:00 hora local Perú (UTC-05:00).
 *   Por tanto la hora de inicio válida es de 08:00 a 18:30 inclusive.
 */
export function validateRetoSchedule(
  fecha: string,
  horaInicio: string
): ScheduleValidationResult {
  const cleanDate = fecha.trim();
  const cleanTime = horaInicio.trim();

  if (!DATE_REGEX.test(cleanDate)) {
    return {
      ok: false,
      error: "Selecciona una fecha válida para el encuentro.",
    };
  }

  const timeMatch = TIME_REGEX.exec(cleanTime);
  if (!timeMatch) {
    return {
      ok: false,
      error: "Selecciona una hora de inicio válida (formato HH:MM).",
    };
  }

  const startMinutes = Number(timeMatch[1]) * 60 + Number(timeMatch[2]);
  const endMinutes = startMinutes + DURACION_RETO_MINUTOS;

  if (
    startMinutes < HORA_MIN_INICIO_MINUTOS ||
    endMinutes > HORA_MAX_FIN_MINUTOS
  ) {
    return {
      ok: false,
      error:
        "El reto dura 90 minutos fijos y debe transcurrir íntegramente entre las 08:00 y las 20:00 (hora de inicio permitida: 08:00 a 18:30).",
    };
  }

  // Hora oficial de Perú (America/Lima = UTC-05:00 sin horario de verano)
  const isoStart = `${cleanDate}T${cleanTime}:00-05:00`;
  const parsed = new Date(isoStart);
  if (Number.isNaN(parsed.getTime())) {
    return {
      ok: false,
      error: "La fecha u hora seleccionada no es válida.",
    };
  }

  return {
    ok: true,
    isoStart: parsed.toISOString(),
    horaInicioLabel: cleanTime,
    horaFinLabel: formatMinutesToHHMM(endMinutes),
  };
}

export function formatRetoWindowLima(isoStart: string): {
  fechaLabel: string;
  rangoHoraLabel: string;
} {
  const startDate = new Date(isoStart);
  const endDate = new Date(startDate.getTime() + DURACION_RETO_MINUTOS * 60 * 1000);

  const fechaLabel = new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(startDate);

  const timeFmt = new Intl.DateTimeFormat("es-PE", {
    timeZone: "America/Lima",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  return {
    fechaLabel,
    rangoHoraLabel: `${timeFmt.format(startDate)} – ${timeFmt.format(endDate)}`,
  };
}
