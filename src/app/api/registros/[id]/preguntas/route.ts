import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { listBitacoraContextForStudent } from "@/lib/bitacora/queries";
import { acreditarEstrellaServer } from "@/lib/estrellas/server";
import { supabaseUserRest } from "@/lib/supabase/server";
import type { PreguntaRow, RegistroRow } from "@/types/database";

interface PreguntaPayload {
  texto_pregunta?: string;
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
      { error: "Solo los estudiantes pueden publicar preguntas del cómo." },
      { status: 403 }
    );
  }

  const registroId = context.params.id;
  let body: PreguntaPayload;
  try {
    body = (await request.json()) as PreguntaPayload;
  } catch {
    return NextResponse.json(
      { error: "No pudimos leer tu pregunta." },
      { status: 400 }
    );
  }

  const textoPregunta = (body.texto_pregunta || "").trim();
  if (textoPregunta.length < 5) {
    return NextResponse.json(
      { error: "Escribe una pregunta clara sobre cómo realizaron el reto." },
      { status: 400 }
    );
  }

  // Verificar que el registro es de comunidad y que el usuario NO es autor (RF10)
  const { data: regRows } = await supabaseUserRest<RegistroRow[]>(
    `registros?id=eq.${encodeURIComponent(registroId)}&select=id,autor_a_id,autor_b_id,visibilidad&limit=1`,
    session.accessToken
  );

  const registro = regRows?.[0];
  if (!registro) {
    return NextResponse.json(
      { error: "No encontramos ese registro o no es visible para ti." },
      { status: 404 }
    );
  }

  if (registro.visibilidad !== "comunidad") {
    return NextResponse.json(
      {
        error:
          "Solo se pueden hacer preguntas en registros con visibilidad de comunidad.",
      },
      { status: 403 }
    );
  }

  if (
    registro.autor_a_id === session.usuario.id ||
    registro.autor_b_id === session.usuario.id
  ) {
    return NextResponse.json(
      {
        error:
          "Los autores del registro no pueden enviarse preguntas a sí mismos; pueden responder las preguntas de otros estudiantes.",
      },
      { status: 403 }
    );
  }

  const { data: created, error: insertError } = await supabaseUserRest<
    PreguntaRow[]
  >("preguntas", session.accessToken, {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      registro_id: registro.id,
      autor_pregunta_id: session.usuario.id,
      texto_pregunta: textoPregunta,
    }),
  });

  const pregunta = created?.[0];
  if (insertError || !pregunta) {
    return NextResponse.json(
      { error: "No pudimos publicar tu pregunta. Inténtalo nuevamente." },
      { status: 500 }
    );
  }

  // RF10 / RF11 / RN-05: hacer una pregunta en registro de otros otorga +1 estrella
  await acreditarEstrellaServer({
    usuarioId: session.usuario.id,
    accion: "hacer_pregunta",
    referenciaId: pregunta.id,
  });

  const refreshed = await listBitacoraContextForStudent(
    session.usuario.id,
    session.accessToken
  );

  return NextResponse.json(
    {
      ok: true,
      preguntaId: pregunta.id,
      ...refreshed,
    },
    { status: 201 }
  );
}
