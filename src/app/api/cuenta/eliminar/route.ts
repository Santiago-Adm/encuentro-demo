import { NextResponse } from "next/server";
import {
  clearSessionCookies,
  getCurrentSession,
} from "@/lib/auth/session";
import {
  deleteAuthUserAdmin,
  supabaseAdminRest,
} from "@/lib/supabase/server";

interface DeleteAccountPayload {
  confirmacion?: string;
}

/**
 * RF16 / RN-07 — Eliminación de cuenta con anonimización:
 * 1) Elimina el perfil personal (`perfiles`: textos libres, procedencia, sexo).
 * 2) Marca `usuarios.estado_cuenta = 'anonimizado'` y desvincula `auth_user_id = null`.
 * 3) Elimina la identidad en `auth.users` (correo y credenciales).
 * 4) Conserva los indicadores cuantitativos (`estrellas`, `respuestas_cuestionario`,
 *    `emparejamientos`, `retos`, `registros`, `preguntas`) únicamente de forma anonimizada.
 * 5) Cierra la sesión limpiando las cookies HttpOnly.
 */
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
      { error: "Esta acción está reservada para cuentas de estudiante." },
      { status: 403 }
    );
  }

  let body: DeleteAccountPayload;
  try {
    body = (await request.json()) as DeleteAccountPayload;
  } catch {
    return NextResponse.json(
      { error: "No pudimos leer tu confirmación." },
      { status: 400 }
    );
  }

  if ((body.confirmacion || "").trim().toUpperCase() !== "ELIMINAR") {
    return NextResponse.json(
      {
        error:
          "Confirmación requerida: escribe exactamente ELIMINAR para continuar.",
      },
      { status: 400 }
    );
  }

  const usuarioId = session.usuario.id;
  const authUserId = session.usuario.auth_user_id;

  // 1. Eliminar datos personales del perfil (intereses libres, procedencia, sexo)
  const delPerfil = await supabaseAdminRest(
    `perfiles?usuario_id=eq.${encodeURIComponent(usuarioId)}`,
    { method: "DELETE" }
  );

  if (delPerfil.error) {
    return NextResponse.json(
      { error: "No pudimos limpiar los datos de tu perfil. Inténtalo de nuevo." },
      { status: 500 }
    );
  }

  // 2. Marcar usuario como anonimizado y desvincular auth_user_id
  const anonUsuario = await supabaseAdminRest(
    `usuarios?id=eq.${encodeURIComponent(usuarioId)}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        estado_cuenta: "anonimizado",
        auth_user_id: null,
      }),
    }
  );

  if (anonUsuario.error) {
    return NextResponse.json(
      {
        error:
          "No pudimos completar la anonimización de tu cuenta. Inténtalo de nuevo.",
      },
      { status: 500 }
    );
  }

  // 3. Eliminar credenciales e identidad en Supabase Auth
  if (authUserId) {
    await deleteAuthUserAdmin(authUserId).catch(() => undefined);
  }

  // 4. Cerrar sesión
  const response = NextResponse.json(
    {
      ok: true,
      redirectTo: "/?aviso=cuenta_eliminada",
    },
    { status: 200 }
  );
  clearSessionCookies(response);
  return response;
}
