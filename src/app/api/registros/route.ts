import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { listBitacoraContextForStudent } from "@/lib/bitacora/queries";
import { acreditarEstrellaServer } from "@/lib/estrellas/server";
import { supabaseUserRest } from "@/lib/supabase/server";
import { uploadRegistroImage } from "@/lib/supabase/storage";
import type {
  EmparejamientoRow,
  RegistroRow,
  RetoRow,
  VisibilidadRegistro,
} from "@/types/database";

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

  const context = await listBitacoraContextForStudent(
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
      { error: "Solo los estudiantes pueden publicar registros compartidos." },
      { status: 403 }
    );
  }

  let retoId = "";
  let textoComo = "";
  let visibilidadRaw = "comunidad";
  let imagenFile: File | null = null;

  const contentType = request.headers.get("content-type") || "";
  if (contentType.includes("multipart/form-data")) {
    const formData = await request.formData();
    retoId = String(formData.get("reto_id") || "").trim();
    textoComo = String(formData.get("texto_como") || "").trim();
    visibilidadRaw = String(formData.get("visibilidad") || "comunidad").trim();
    const rawFile = formData.get("imagen");
    if (rawFile instanceof File && rawFile.size > 0) {
      imagenFile = rawFile;
    }
  } else {
    const body = (await request.json().catch(() => ({}))) as {
      reto_id?: string;
      texto_como?: string;
      visibilidad?: string;
    };
    retoId = (body.reto_id || "").trim();
    textoComo = (body.texto_como || "").trim();
    visibilidadRaw = (body.visibilidad || "comunidad").trim();
  }

  const visibilidad: VisibilidadRegistro =
    visibilidadRaw === "solo_autores" ? "solo_autores" : "comunidad";

  if (!retoId) {
    return NextResponse.json(
      { error: "Selecciona un reto completado para publicar tu registro." },
      { status: 400 }
    );
  }

  if (textoComo.length < 10) {
    return NextResponse.json(
      {
        error:
          "Cuéntanos con al menos una frase clara cómo lo hicieron (mínimo 10 caracteres).",
      },
      { status: 400 }
    );
  }

  // Verificar que el reto está completado y pertenece al estudiante (vía RLS)
  const { data: retoRows } = await supabaseUserRest<RetoRow[]>(
    `retos?id=eq.${encodeURIComponent(retoId)}&estado=eq.completado&select=id,emparejamiento_id,estado&limit=1`,
    session.accessToken
  );

  const reto = retoRows?.[0];
  if (!reto) {
    return NextResponse.json(
      {
        error:
          "Solo puedes publicar un registro cuando el reto esté en estado completado (confirmado por ambos).",
      },
      { status: 400 }
    );
  }

  const { data: pairRows } = await supabaseUserRest<EmparejamientoRow[]>(
    `emparejamientos?id=eq.${encodeURIComponent(reto.emparejamiento_id)}&select=id,estudiante_a_id,estudiante_b_id&limit=1`,
    session.accessToken
  );

  const pair = pairRows?.[0];
  if (!pair) {
    return NextResponse.json(
      { error: "No encontramos la pareja asociada a este reto." },
      { status: 404 }
    );
  }

  let imagenPath: string | null = null;
  if (imagenFile) {
    const upload = await uploadRegistroImage({
      accessToken: session.accessToken,
      usuarioId: session.usuario.id,
      retoId: reto.id,
      file: imagenFile,
    });
    if (upload.error) {
      return NextResponse.json({ error: upload.error }, { status: 400 });
    }
    imagenPath = upload.objectPath;
  }

  const { data: created, error: insertError } = await supabaseUserRest<
    RegistroRow[]
  >("registros", session.accessToken, {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      reto_id: reto.id,
      autor_a_id: pair.estudiante_a_id,
      autor_b_id: pair.estudiante_b_id,
      texto_como: textoComo,
      imagen_url_opcional: imagenPath,
      visibilidad,
    }),
  });

  const registro = created?.[0];
  if (insertError || !registro) {
    return NextResponse.json(
      {
        error:
          "No pudimos publicar el registro en este momento. Tu borrador sigue aquí, inténtalo de nuevo.",
      },
      { status: 500 }
    );
  }

  // RF09 / RF11 / RN-05: publicar registro suma +2 estrellas a CADA autor
  await Promise.all([
    acreditarEstrellaServer({
      usuarioId: pair.estudiante_a_id,
      accion: "publicar_registro",
      referenciaId: registro.id,
    }),
    acreditarEstrellaServer({
      usuarioId: pair.estudiante_b_id,
      accion: "publicar_registro",
      referenciaId: registro.id,
    }),
  ]);

  const context = await listBitacoraContextForStudent(
    session.usuario.id,
    session.accessToken
  );

  return NextResponse.json(
    {
      ok: true,
      registroId: registro.id,
      ...context,
    },
    { status: 201 }
  );
}
