import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { acreditarEstrellaServer } from "@/lib/estrellas/server";
import { listEnrichedEmparejamientos } from "@/lib/matching/queries";
import { supabaseUserRest } from "@/lib/supabase/server";
import type { EmparejamientoRow } from "@/types/database";

interface ResponderPayload {
  accion?: "aceptar" | "rechazar";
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
      { error: "Solo los estudiantes pueden responder a un emparejamiento." },
      { status: 403 }
    );
  }

  const pairId = context.params.id;
  if (!pairId) {
    return NextResponse.json(
      { error: "Emparejamiento no especificado." },
      { status: 400 }
    );
  }

  let body: ResponderPayload;
  try {
    body = (await request.json()) as ResponderPayload;
  } catch {
    return NextResponse.json(
      { error: "No pudimos leer tu respuesta." },
      { status: 400 }
    );
  }

  if (body.accion !== "aceptar" && body.accion !== "rechazar") {
    return NextResponse.json(
      { error: "Acción inválida. Usa 'aceptar' o 'rechazar'." },
      { status: 400 }
    );
  }

  // Consultar el emparejamiento vía RLS (garantiza que pertenece al estudiante)
  const { data: rows } = await supabaseUserRest<EmparejamientoRow[]>(
    `emparejamientos?id=eq.${encodeURIComponent(pairId)}&select=*&limit=1`,
    session.accessToken
  );

  const pair = rows?.[0];
  if (!pair) {
    return NextResponse.json(
      { error: "No encontramos ese emparejamiento o no tienes acceso." },
      { status: 404 }
    );
  }

  if (pair.estado !== "propuesto") {
    return NextResponse.json(
      {
        error:
          pair.estado === "aceptado"
            ? "Este emparejamiento ya fue aceptado por ambos."
            : "Este emparejamiento ya fue rechazado anteriormente.",
      },
      { status: 409 }
    );
  }

  const myUserId = session.usuario.id;
  const esA = pair.estudiante_a_id === myUserId;
  const esB = pair.estudiante_b_id === myUserId;

  if (!esA && !esB) {
    return NextResponse.json(
      { error: "No formas parte de este emparejamiento." },
      { status: 403 }
    );
  }

  const nowIso = new Date().toISOString();
  let updatePayload: Partial<EmparejamientoRow>;
  let acreditoEstrellas = false;

  if (body.accion === "rechazar") {
    // RN-03 / P4 / P5: pasa a rechazado sin penalizar futuras sugerencias
    updatePayload = {
      estado: "rechazado",
      actualizado_en: nowIso,
    };
  } else {
    const nuevoAceptadoA = esA ? true : pair.aceptado_a;
    const nuevoAceptadoB = esB ? true : pair.aceptado_b;
    const ambosAceptaron = nuevoAceptadoA && nuevoAceptadoB;

    updatePayload = {
      aceptado_a: nuevoAceptadoA,
      aceptado_b: nuevoAceptadoB,
      estado: ambosAceptaron ? "aceptado" : "propuesto",
      actualizado_en: nowIso,
    };

    acreditoEstrellas = ambosAceptaron;
  }

  const { error: updateError } = await supabaseUserRest<EmparejamientoRow[]>(
    `emparejamientos?id=eq.${encodeURIComponent(pair.id)}`,
    session.accessToken,
    {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(updatePayload),
    }
  );

  if (updateError) {
    return NextResponse.json(
      { error: "No pudimos actualizar tu respuesta. Inténtalo de nuevo." },
      { status: 500 }
    );
  }

  // RF11 / RN-05: al aceptar ambos integrantes, acreditar +1 estrella a cada uno
  if (acreditoEstrellas) {
    await Promise.all([
      acreditarEstrellaServer({
        usuarioId: pair.estudiante_a_id,
        accion: "aceptar_emparejamiento",
        referenciaId: pair.id,
      }),
      acreditarEstrellaServer({
        usuarioId: pair.estudiante_b_id,
        accion: "aceptar_emparejamiento",
        referenciaId: pair.id,
      }),
    ]);
  }

  const emparejamientos = await listEnrichedEmparejamientos(
    myUserId,
    session.accessToken
  );

  return NextResponse.json(
    {
      ok: true,
      nuevoEstado: updatePayload.estado,
      acreditoEstrellas,
      emparejamientos,
    },
    { status: 200 }
  );
}
