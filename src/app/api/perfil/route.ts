import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { APP_ROUTES } from "@/lib/routes";
import { supabaseUserRest } from "@/lib/supabase/server";
import type { PerfilRow } from "@/types/database";

const CICLOS_VALIDOS = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
] as const;

interface PerfilPayload {
  sabe_texto?: string;
  gusta_texto?: string;
  aprender_texto?: string;
  ciclo?: string;
  procedencia?: string;
  sexo_opcional?: string | null;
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

  const { data, error } = await supabaseUserRest<PerfilRow[]>(
    `perfiles?usuario_id=eq.${encodeURIComponent(session.usuario.id)}&select=*&limit=1`,
    session.accessToken
  );

  if (error) {
    return NextResponse.json(
      { error: "No pudimos cargar tu perfil. Inténtalo de nuevo." },
      { status: 500 }
    );
  }

  return NextResponse.json({ perfil: data?.[0] ?? null }, { status: 200 });
}

export async function PUT(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Tu sesión expiró. Vuelve a iniciar sesión para guardar tu perfil." },
      { status: 401 }
    );
  }

  if (session.usuario.rol !== "estudiante") {
    return NextResponse.json(
      { error: "Solo los estudiantes pueden crear o editar un perfil de intereses." },
      { status: 403 }
    );
  }

  let body: PerfilPayload;
  try {
    body = (await request.json()) as PerfilPayload;
  } catch {
    return NextResponse.json(
      { error: "No pudimos leer los datos del formulario." },
      { status: 400 }
    );
  }

  const sabeTexto = (body.sabe_texto || "").trim();
  const gustaTexto = (body.gusta_texto || "").trim();
  const aprenderTexto = (body.aprender_texto || "").trim();
  const ciclo = (body.ciclo || "").trim().toUpperCase();
  const procedencia = (body.procedencia || "").trim();
  const sexoRaw = (body.sexo_opcional || "").trim();
  const sexoOpcional = sexoRaw.length > 0 ? sexoRaw : null;

  if (sabeTexto.length < 5) {
    return NextResponse.json(
      { error: "Cuéntanos con al menos una frase breve qué sabes hacer." },
      { status: 400 }
    );
  }

  if (gustaTexto.length < 5) {
    return NextResponse.json(
      { error: "Cuéntanos con al menos una frase breve qué te gusta." },
      { status: 400 }
    );
  }

  if (aprenderTexto.length < 5) {
    return NextResponse.json(
      { error: "Cuéntanos con al menos una frase breve qué quieres aprender." },
      { status: 400 }
    );
  }

  if (!CICLOS_VALIDOS.includes(ciclo as (typeof CICLOS_VALIDOS)[number])) {
    return NextResponse.json(
      { error: "Selecciona tu ciclo académico actual (del I al X)." },
      { status: 400 }
    );
  }

  if (procedencia.length < 2) {
    return NextResponse.json(
      { error: "Indica tu lugar de procedencia (ej. Huamanga, Huanta, Lima)." },
      { status: 400 }
    );
  }

  const { data: existentes } = await supabaseUserRest<Pick<PerfilRow, "id">[]>(
    `perfiles?usuario_id=eq.${encodeURIComponent(session.usuario.id)}&select=id&limit=1`,
    session.accessToken
  );

  const yaExiste = Boolean(existentes && existentes.length > 0);
  const nowIso = new Date().toISOString();

  const payload = {
    sabe_texto: sabeTexto,
    gusta_texto: gustaTexto,
    aprender_texto: aprenderTexto,
    ciclo,
    procedencia,
    sexo_opcional: sexoOpcional,
    actualizado_en: nowIso,
  };

  const result = yaExiste
    ? await supabaseUserRest<PerfilRow[]>(
        `perfiles?usuario_id=eq.${encodeURIComponent(session.usuario.id)}`,
        session.accessToken,
        {
          method: "PATCH",
          headers: { Prefer: "return=representation" },
          body: JSON.stringify(payload),
        }
      )
    : await supabaseUserRest<PerfilRow[]>("perfiles", session.accessToken, {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({
          usuario_id: session.usuario.id,
          ...payload,
        }),
      });

  if (result.error || !result.data?.[0]) {
    return NextResponse.json(
      {
        error:
          "No pudimos guardar tu perfil en este momento. Tus textos siguen aquí, inténtalo de nuevo.",
      },
      { status: 500 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      perfil: result.data[0],
      redirectTo: APP_ROUTES["SCR-03"].path,
    },
    { status: 200 }
  );
}
