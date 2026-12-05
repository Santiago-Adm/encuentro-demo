import { NextResponse } from "next/server";
import { CONSENTIMIENTO_INFORMADO } from "@/config/verificar";
import {
  generateParticipantCode,
  setSessionCookies,
} from "@/lib/auth/session";
import { APP_ROUTES } from "@/lib/routes";
import {
  createAuthUserAdmin,
  deleteAuthUserAdmin,
  signInWithPassword,
  supabaseAdminRest,
} from "@/lib/supabase/server";
import type { IdiomaApp, UsuarioRow } from "@/types/database";

interface RegisterPayload {
  email?: string;
  password?: string;
  consentimientoAceptado?: boolean;
  idioma?: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const IDIOMAS_VALIDOS: IdiomaApp[] = ["es", "en", "qu"];

export async function POST(request: Request) {
  let body: RegisterPayload;
  try {
    body = (await request.json()) as RegisterPayload;
  } catch {
    return NextResponse.json(
      { error: "No pudimos leer los datos enviados. Inténtalo nuevamente." },
      { status: 400 }
    );
  }

  const email = (body.email || "").trim().toLowerCase();
  const password = body.password || "";
  const consentimientoAceptado = body.consentimientoAceptado === true;
  const idioma: IdiomaApp = IDIOMAS_VALIDOS.includes(body.idioma as IdiomaApp)
    ? (body.idioma as IdiomaApp)
    : "es";

  // RN-01 / RF01: bloqueo estricto si no se acepta el consentimiento informado
  if (!consentimientoAceptado) {
    return NextResponse.json(
      {
        error:
          "Debes leer y aceptar el consentimiento informado antes de crear tu cuenta.",
      },
      { status: 400 }
    );
  }

  if (!EMAIL_REGEX.test(email)) {
    return NextResponse.json(
      { error: "Ingresa un correo electrónico válido." },
      { status: 400 }
    );
  }

  if (password.length < 8) {
    return NextResponse.json(
      { error: "La contraseña debe tener al menos 8 caracteres." },
      { status: 400 }
    );
  }

  const { user: authUser, error: authError, status: authStatus } =
    await createAuthUserAdmin(email, password);

  if (!authUser?.id || authError) {
    const duplicate =
      authStatus === 422 ||
      (authError || "").toLowerCase().includes("already");
    return NextResponse.json(
      {
        error: duplicate
          ? "Ya existe una cuenta registrada con ese correo. Prueba iniciar sesión."
          : "No pudimos completar tu registro en este momento. Inténtalo de nuevo.",
      },
      { status: duplicate ? 409 : 400 }
    );
  }

  const fechaConsentimiento = new Date().toISOString();
  const versionConsentimiento = CONSENTIMIENTO_INFORMADO.version;

  let createdUsuario: UsuarioRow | null = null;
  let insertError: string | null = null;

  for (let attempt = 0; attempt < 3; attempt++) {
    const codigoParticipante = generateParticipantCode();
    const res = await supabaseAdminRest<UsuarioRow[]>("usuarios", {
      method: "POST",
      headers: {
        Prefer: "return=representation",
      },
      body: JSON.stringify({
        auth_user_id: authUser.id,
        codigo_participante: codigoParticipante,
        rol: "estudiante",
        idioma,
        fecha_consentimiento: fechaConsentimiento,
        version_consentimiento: versionConsentimiento,
        estado_cuenta: "activo",
      }),
    });

    if (!res.error && res.data && res.data[0]) {
      createdUsuario = res.data[0];
      insertError = null;
      break;
    }

    insertError = res.error || "Error al guardar la ficha de participante.";
    if (res.status !== 409) {
      break;
    }
  }

  if (!createdUsuario) {
    await deleteAuthUserAdmin(authUser.id).catch(() => undefined);
    return NextResponse.json(
      {
        error:
          insertError ||
          "No se pudo registrar tu consentimiento. Inténtalo nuevamente.",
      },
      { status: 500 }
    );
  }

  const { session, error: signInError } = await signInWithPassword(
    email,
    password
  );

  if (!session || signInError) {
    return NextResponse.json(
      {
        error:
          "Tu cuenta se creó, pero no pudimos abrir la sesión automáticamente. Inicia sesión con tu correo y contraseña.",
      },
      { status: 201 }
    );
  }

  const response = NextResponse.json(
    {
      ok: true,
      codigoParticipante: createdUsuario.codigo_participante,
      fechaConsentimiento: createdUsuario.fecha_consentimiento,
      versionConsentimiento: createdUsuario.version_consentimiento,
      redirectTo: APP_ROUTES["SCR-02"].path,
    },
    { status: 201 }
  );

  setSessionCookies(response, session);
  return response;
}
