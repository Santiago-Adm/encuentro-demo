import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { acreditarEstrellaServer } from "@/lib/estrellas/server";
import { listRetosContextForStudent } from "@/lib/retos/queries";
import { supabaseUserRest } from "@/lib/supabase/server";
import type { EmparejamientoRow, RetoRow } from "@/types/database";

interface ResponderRetoPayload {
  accion?: "confirmar" | "cancelar";
}

export async function POST(
  request: Request,
  context: { params: { id: string } }
) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Tu sesión expiró. Vuelve a iniciar sesión." },
      { status: 401 }
    );
  }

  if (session.usuario.rol !== "estudiante") {
    return NextResponse.json(
      { error: "Solo los estudiantes pueden confirmar o cancelar retos." },
      { status: 403 }
    );
  }

  const retoId = context.params.id;
  if (!retoId) {
    return NextResponse.json(
      { error: "Reto no especificado." },
      { status: 400 }
    );
  }

  let body: ResponderRetoPayload;
  try {
    body = (await request.json()) as ResponderRetoPayload;
  } catch {
    return NextResponse.json(
      { error: "No pudimos leer tu acción." },
      { status: 400 }
    );
  }

  if (body.accion !== "confirmar" && body.accion !== "cancelar") {
    return NextResponse.json(
      { error: "Acción inválida. Usa 'confirmar' o 'cancelar'." },
      { status: 400 }
    );
  }

  // Consultar reto vía RLS (garantiza que pertenece al estudiante)
  const { data: retoRows } = await supabaseUserRest<RetoRow[]>(
    `retos?id=eq.${encodeURIComponent(retoId)}&select=*&limit=1`,
    session.accessToken
  );

  const reto = retoRows?.[0];
  if (!reto) {
    return NextResponse.json(
      { error: "No encontramos ese reto o no tienes permiso para verlo." },
      { status: 404 }
    );
  }

  if (reto.estado === "completado" || reto.estado === "cancelado") {
    return NextResponse.json(
      {
        error:
          reto.estado === "completado"
            ? "Este reto ya fue confirmado por ambos integrantes."
            : "Este reto ya fue cancelado.",
      },
      { status: 409 }
    );
  }

  const { data: pairRows } = await supabaseUserRest<EmparejamientoRow[]>(
    `emparejamientos?id=eq.${encodeURIComponent(reto.emparejamiento_id)}&select=id,estudiante_a_id,estudiante_b_id&limit=1`,
    session.accessToken
  );

  const pair = pairRows?.[0];
  if (!pair) {
    return NextResponse.json(
      { error: "No encontramos el emparejamiento asociado a este reto." },
      { status: 404 }
    );
  }

  const myUserId = session.usuario.id;
  const esA = pair.estudiante_a_id === myUserId;
  const esB = pair.estudiante_b_id === myUserId;

  if (!esA && !esB) {
    return NextResponse.json(
      { error: "No formas parte de este reto." },
      { status: 403 }
    );
  }

  let updatePayload: Partial<RetoRow>;
  let acreditoEstrellas = false;

  if (body.accion === "cancelar") {
    updatePayload = { estado: "cancelado" };
  } else {
    const nuevoConfirmadoA = esA ? true : reto.confirmado_a;
    const nuevoConfirmadoB = esB ? true : reto.confirmado_b;
    const ambosConfirmaron = nuevoConfirmadoA && nuevoConfirmadoB;

    updatePayload = {
      confirmado_a: nuevoConfirmadoA,
      confirmado_b: nuevoConfirmadoB,
      estado: ambosConfirmaron ? "completado" : "agendado",
    };

    acreditoEstrellas = ambosConfirmaron;
  }

  const { error: updateError } = await supabaseUserRest<RetoRow[]>(
    `retos?id=eq.${encodeURIComponent(reto.id)}`,
    session.accessToken,
    {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(updatePayload),
    }
  );

  if (updateError) {
    return NextResponse.json(
      { error: "No pudimos actualizar el estado del reto. Inténtalo de nuevo." },
      { status: 500 }
    );
  }

  // RF08 / RF11 / RN-05: al confirmar ambos, +3 estrellas a cada integrante
  if (acreditoEstrellas) {
    await Promise.all([
      acreditarEstrellaServer({
        usuarioId: pair.estudiante_a_id,
        accion: "completar_reto",
        referenciaId: reto.id,
      }),
      acreditarEstrellaServer({
        usuarioId: pair.estudiante_b_id,
        accion: "completar_reto",
        referenciaId: reto.id,
      }),
    ]);
  }

  const refreshed = await listRetosContextForStudent(
    myUserId,
    session.accessToken
  );

  return NextResponse.json(
    {
      ok: true,
      nuevoEstado: updatePayload.estado,
      acreditoEstrellas,
      ...refreshed,
    },
    { status: 200 }
  );
}
