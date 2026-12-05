import { NextResponse } from "next/server";
import {
  getHomePathForSession,
  setSessionCookies,
} from "@/lib/auth/session";
import { signInWithPassword, supabaseUserRest } from "@/lib/supabase/server";
import type { PerfilRow, UsuarioRow } from "@/types/database";

interface LoginPayload {
  email?: string;
  password?: string;
}

export async function POST(request: Request) {
  let body: LoginPayload;
  try {
    body = (await request.json()) as LoginPayload;
  } catch {
    return NextResponse.json(
      { error: "No pudimos leer tus credenciales. Inténtalo nuevamente." },
      { status: 400 }
    );
  }

  const email = (body.email || "").trim().toLowerCase();
  const password = body.password || "";

  if (!email || !password) {
    return NextResponse.json(
      { error: "Ingresa tu correo electrónico y contraseña." },
      { status: 400 }
    );
  }

  const { session, error: authError } = await signInWithPassword(
    email,
    password
  );

  if (!session || authError) {
    return NextResponse.json(
      {
        error:
          "Correo o contraseña incorrectos. Verifica tus datos e inténtalo de nuevo.",
      },
      { status: 401 }
    );
  }

  const { data: usuarios, error: userError } = await supabaseUserRest<
    UsuarioRow[]
  >(
    `usuarios?auth_user_id=eq.${encodeURIComponent(session.user.id)}&estado_cuenta=eq.activo&select=*&limit=1`,
    session.access_token
  );

  const usuario = usuarios?.[0];
  if (userError || !usuario) {
    return NextResponse.json(
      {
        error:
          "Esta cuenta no tiene un perfil activo en el estudio o fue dada de baja.",
      },
      { status: 403 }
    );
  }

  let hasPerfil = false;
  if (usuario.rol === "estudiante") {
    const { data: perfiles } = await supabaseUserRest<Pick<PerfilRow, "id">[]>(
      `perfiles?usuario_id=eq.${encodeURIComponent(usuario.id)}&select=id&limit=1`,
      session.access_token
    );
    hasPerfil = Boolean(perfiles && perfiles.length > 0);
  }

  const redirectTo = getHomePathForSession(usuario, hasPerfil);
  const response = NextResponse.json(
    {
      ok: true,
      rol: usuario.rol,
      codigoParticipante: usuario.codigo_participante,
      redirectTo,
    },
    { status: 200 }
  );

  setSessionCookies(response, session);
  return response;
}
