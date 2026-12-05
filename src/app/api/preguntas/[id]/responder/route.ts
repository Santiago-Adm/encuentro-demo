import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { listBitacoraContextForStudent } from "@/lib/bitacora/queries";
import { acreditarEstrellaServer } from "@/lib/estrellas/server";
import { supabaseUserRest } from "@/lib/supabase/server";
import type { PreguntaRow, RegistroRow } from "@/types/database";

interface RespuestaPayload {
  texto_respuesta?: string;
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
      { error: "Solo los estudiantes autores pueden responder preguntas." },
      { status: 403 }
    );
  }

  const preguntaId = context.params.id;
  let body: RespuestaPayload;
  try {
    body = (await request.json()) as RespuestaPayload;
  } catch {
    return NextResponse.json(
      { error: "No pudimos leer tu respuesta." },
      { status: 400 }
    );
  }

  const textoRespuesta = (body.texto_respuesta || "").trim();
  if (textoRespuesta.length < 3) {
    return NextResponse.json(
      { error: "Escribe una respuesta clara para compartir cómo lo hicieron." },
      { status: 400 }
    );
  }

  const { data: pregRows } = await supabaseUserRest<PreguntaRow[]>(
    `preguntas?id=eq.${encodeURIComponent(preguntaId)}&select=*&limit=1`,
    session.accessToken
  );

  const pregunta = pregRows?.[0];
  if (!pregunta) {
    return NextResponse.json(
      { error: "No encontramos esa pregunta." },
      { status: 404 }
    );
  }

  const { data: regRows } = await supabaseUserRest<RegistroRow[]>(
    `registros?id=eq.${encodeURIComponent(pregunta.registro_id)}&select=id,autor_a_id,autor_b_id&limit=1`,
    session.accessToken
  );

  const registro = regRows?.[0];
  if (
    !registro ||
    (registro.autor_a_id !== session.usuario.id &&
      registro.autor_b_id !== session.usuario.id)
  ) {
    return NextResponse.json(
      { error: "Solo los autores de este registro pueden responder preguntas." },
      { status: 403 }
    );
  }

  const { error: updateError } = await supabaseUserRest<PreguntaRow[]>(
    `preguntas?id=eq.${encodeURIComponent(pregunta.id)}`,
    session.accessToken,
    {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({
        texto_respuesta: textoRespuesta,
        respondido_por_id: session.usuario.id,
        respondido_en: new Date().toISOString(),
      }),
    }
  );

  if (updateError) {
    return NextResponse.json(
      { error: "No pudimos guardar tu respuesta. Inténtalo nuevamente." },
      { status: 500 }
    );
  }

  // RF10 / RF11 / RN-05: responder una pregunta en registro propio otorga +1 estrella
  await acreditarEstrellaServer({
    usuarioId: session.usuario.id,
    accion: "responder_pregunta",
    referenciaId: pregunta.id,
  });

  const refreshed = await listBitacoraContextForStudent(
    session.usuario.id,
    session.accessToken
  );

  return NextResponse.json(
    {
      ok: true,
      ...refreshed,
    },
    { status: 200 }
  );
}
