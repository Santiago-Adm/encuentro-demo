import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { listRetosContextForStudent } from "@/lib/retos/queries";
import {
  DURACION_RETO_MINUTOS,
  isValidCampusLocation,
  validateRetoSchedule,
} from "@/lib/retos/validation";
import { supabaseUserRest } from "@/lib/supabase/server";
import type { EmparejamientoRow, RetoRow } from "@/types/database";

interface CreateRetoPayload {
  emparejamiento_id?: string;
  lugar_campus?: string;
  fecha?: string;
  hora_inicio?: string;
}

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Tu sesión no está activa. Inicia sesión nuevamente." },
      { status: 401 }
    );
  }

  if (session.usuario.rol !== "estudiante") {
    return NextResponse.json(
      { error: "Esta sección es exclusiva para estudiantes." },
      { status: 403 }
    );
  }

  const context = await listRetosContextForStudent(
    session.usuario.id,
    session.accessToken
  );

  return NextResponse.json(context, { status: 200 });
}

export async function POST(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Tu sesión expiró. Vuelve a iniciar sesión." },
      { status: 401 }
    );
  }

  if (session.usuario.rol !== "estudiante") {
    return NextResponse.json(
      { error: "Solo los estudiantes pueden proponer retos presenciales." },
      { status: 403 }
    );
  }

  let body: CreateRetoPayload;
  try {
    body = (await request.json()) as CreateRetoPayload;
  } catch {
    return NextResponse.json(
      { error: "No pudimos leer los datos del reto." },
      { status: 400 }
    );
  }

  const emparejamientoId = (body.emparejamiento_id || "").trim();
  const lugarCampus = (body.lugar_campus || "").trim();
  const fecha = (body.fecha || "").trim();
  const horaInicio = (body.hora_inicio || "").trim();

  if (!emparejamientoId) {
    return NextResponse.json(
      { error: "Selecciona una pareja aceptada para agendar el reto." },
      { status: 400 }
    );
  }

  // RN-04 / RNT-04: validar lugar dentro de lista cerrada del campus (sin GPS)
  if (!isValidCampusLocation(lugarCampus)) {
    return NextResponse.json(
      {
        error:
          "El lugar seleccionado no pertenece a la lista cerrada de espacios permitidos del campus.",
      },
      { status: 400 }
    );
  }

  // RN-04 / RNT-04: duración fija 90 min íntegramente dentro de 08:00–20:00
  const schedule = validateRetoSchedule(fecha, horaInicio);
  if (!schedule.ok || !schedule.isoStart) {
    return NextResponse.json(
      { error: schedule.error || "Horario fuera del rango saludable 08:00–20:00." },
      { status: 400 }
    );
  }

  // Verificar que el emparejamiento existe, pertenece al estudiante y está aceptado (vía RLS)
  const { data: pairs } = await supabaseUserRest<EmparejamientoRow[]>(
    `emparejamientos?id=eq.${encodeURIComponent(emparejamientoId)}&estado=eq.aceptado&select=id,estado&limit=1`,
    session.accessToken
  );

  if (!pairs?.[0]) {
    return NextResponse.json(
      {
        error:
          "Solo puedes proponer retos sobre un emparejamiento previamente aceptado por ambos.",
      },
      { status: 400 }
    );
  }

  const { data: created, error: insertError } = await supabaseUserRest<RetoRow[]>(
    "retos",
    session.accessToken,
    {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        emparejamiento_id: emparejamientoId,
        lugar_campus: lugarCampus,
        fecha_hora_inicio: schedule.isoStart,
        duracion_minutos: DURACION_RETO_MINUTOS,
        estado: "agendado",
        confirmado_a: false,
        confirmado_b: false,
      }),
    }
  );

  if (insertError || !created?.[0]) {
    return NextResponse.json(
      {
        error:
          "No pudimos agendar el reto. Verifica que el horario esté dentro de 08:00–20:00 e inténtalo nuevamente.",
      },
      { status: 400 }
    );
  }

  const context = await listRetosContextForStudent(
    session.usuario.id,
    session.accessToken
  );

  return NextResponse.json(
    {
      ok: true,
      reto: created[0],
      ...context,
    },
    { status: 201 }
  );
}
