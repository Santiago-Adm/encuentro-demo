import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import {
  computeSelsaSubscales,
  validateSelsaSubmission,
  type SelsaAnswerInput,
} from "@/lib/selsa/scoring";
import { supabaseUserRest } from "@/lib/supabase/server";
import type {
  MomentoMedicion,
  RespuestaCuestionarioRow,
  VentanaMedicionRow,
} from "@/types/database";

interface SubmitCuestionarioPayload {
  momento?: string;
  respuestas?: SelsaAnswerInput[];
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

  const [{ data: ventanas }, { data: respuestas }] = await Promise.all([
    supabaseUserRest<VentanaMedicionRow[]>(
      "ventanas_medicion?order=momento.asc",
      session.accessToken
    ),
    supabaseUserRest<RespuestaCuestionarioRow[]>(
      `respuestas_cuestionario?usuario_id=eq.${encodeURIComponent(session.usuario.id)}&order=numero_item.asc`,
      session.accessToken
    ),
  ]);

  const all = respuestas ?? [];
  const preRows = all.filter((r) => r.momento === "pre");
  const postRows = all.filter((r) => r.momento === "post");

  return NextResponse.json(
    {
      ventanas: ventanas ?? [],
      puntajes: {
        pre: computeSelsaSubscales(preRows),
        post: computeSelsaSubscales(postRows),
      },
    },
    { status: 200 }
  );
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
      { error: "Solo los estudiantes pueden responder el cuestionario SELSA-S." },
      { status: 403 }
    );
  }

  let body: SubmitCuestionarioPayload;
  try {
    body = (await request.json()) as SubmitCuestionarioPayload;
  } catch {
    return NextResponse.json(
      { error: "No pudimos leer tus respuestas del cuestionario." },
      { status: 400 }
    );
  }

  if (body.momento !== "pre" && body.momento !== "post") {
    return NextResponse.json(
      { error: "Momento de medición inválido (debe ser 'pre' o 'post')." },
      { status: 400 }
    );
  }

  const momento: MomentoMedicion = body.momento;

  // RN-06 / RF12: verificar que la ventana correspondiente esté abierta
  const { data: ventanaRows } = await supabaseUserRest<VentanaMedicionRow[]>(
    `ventanas_medicion?momento=eq.${momento}&select=*&limit=1`,
    session.accessToken
  );

  const ventana = ventanaRows?.[0];
  if (!ventana?.abierta) {
    return NextResponse.json(
      {
        error: `La ventana de ${momento === "pre" ? "preprueba" : "posprueba"} está cerrada en este momento. Solo puedes enviar tus respuestas cuando el investigador la habilite.`,
      },
      { status: 403 }
    );
  }

  // Verificar que el estudiante no haya respondido ya este momento
  const { data: existingRows } = await supabaseUserRest<
    Pick<RespuestaCuestionarioRow, "id">[]
  >(
    `respuestas_cuestionario?usuario_id=eq.${encodeURIComponent(session.usuario.id)}&momento=eq.${momento}&select=id&limit=1`,
    session.accessToken
  );

  if (existingRows && existingRows.length > 0) {
    return NextResponse.json(
      {
        error: `Ya enviaste tus respuestas de ${momento === "pre" ? "preprueba" : "posprueba"}. No es posible modificarlas una vez registradas.`,
      },
      { status: 409 }
    );
  }

  const validation = validateSelsaSubmission(body.respuestas ?? []);
  if (!validation.ok || !validation.normalized) {
    return NextResponse.json(
      { error: validation.error || "Faltan ítems por responder." },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();
  const rowsToInsert = validation.normalized.map((item) => ({
    usuario_id: session.usuario.id,
    momento,
    numero_item: item.numero_item,
    subescala: item.subescala,
    valor_likert: item.valor_likert,
    respondido_en: nowIso,
  }));

  // Inserción protegida por RLS (política respuestas_insert_ventana_abierta)
  const { data: inserted, error: insertError } = await supabaseUserRest<
    RespuestaCuestionarioRow[]
  >("respuestas_cuestionario", session.accessToken, {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify(rowsToInsert),
  });

  if (insertError || !inserted || inserted.length !== 15) {
    return NextResponse.json(
      {
        error:
          "No pudimos guardar tus respuestas. Verifica que la ventana siga abierta e inténtalo de nuevo.",
      },
      { status: 400 }
    );
  }

  const puntajes = computeSelsaSubscales(inserted);

  return NextResponse.json(
    {
      ok: true,
      momento,
      puntajes,
    },
    { status: 201 }
  );
}
