import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import type { NextResponse } from "next/server";
import { APP_ROUTES } from "@/lib/routes";
import {
  getAuthUserFromToken,
  supabaseUserRest,
  type SupabaseAuthTokenResponse,
} from "@/lib/supabase/server";
import type { PerfilRow, UsuarioRow } from "@/types/database";

export const ACCESS_TOKEN_COOKIE = "encuentros_access_token";
export const REFRESH_TOKEN_COOKIE = "encuentros_refresh_token";

const IS_PROD = process.env.NODE_ENV === "production";

export interface ActiveSession {
  accessToken: string;
  usuario: UsuarioRow;
  hasPerfil: boolean;
}

export function setSessionCookies(
  response: NextResponse,
  session: SupabaseAuthTokenResponse
) {
  response.cookies.set(ACCESS_TOKEN_COOKIE, session.access_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PROD,
    path: "/",
    maxAge: Math.max(session.expires_in || 3600, 60),
  });

  response.cookies.set(REFRESH_TOKEN_COOKIE, session.refresh_token, {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PROD,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export function clearSessionCookies(response: NextResponse) {
  response.cookies.set(ACCESS_TOKEN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PROD,
    path: "/",
    maxAge: 0,
  });

  response.cookies.set(REFRESH_TOKEN_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: IS_PROD,
    path: "/",
    maxAge: 0,
  });
}

export function getHomePathForSession(usuario: UsuarioRow, hasPerfil: boolean) {
  if (usuario.rol === "investigador") {
    return APP_ROUTES["SCR-08"].path;
  }
  return hasPerfil ? APP_ROUTES["SCR-03"].path : APP_ROUTES["SCR-02"].path;
}

export function generateParticipantCode(): string {
  const token = randomBytes(4).toString("hex").slice(0, 6).toUpperCase();
  return `EST-${token}`;
}

export async function getCurrentSession(): Promise<ActiveSession | null> {
  const cookieStore = cookies();
  const accessToken = cookieStore.get(ACCESS_TOKEN_COOKIE)?.value;

  if (!accessToken) {
    return null;
  }

  let authUser;
  try {
    authUser = await getAuthUserFromToken(accessToken);
  } catch {
    return null;
  }

  if (!authUser?.id) {
    return null;
  }

  const { data: usuarios } = await supabaseUserRest<UsuarioRow[]>(
    `usuarios?auth_user_id=eq.${encodeURIComponent(authUser.id)}&estado_cuenta=eq.activo&select=*&limit=1`,
    accessToken
  );

  const usuario = usuarios?.[0];
  if (!usuario) {
    return null;
  }

  let hasPerfil = false;
  if (usuario.rol === "estudiante") {
    const { data: perfiles } = await supabaseUserRest<Pick<PerfilRow, "id">[]>(
      `perfiles?usuario_id=eq.${encodeURIComponent(usuario.id)}&select=id&limit=1`,
      accessToken
    );
    hasPerfil = Boolean(perfiles && perfiles.length > 0);
  }

  return {
    accessToken,
    usuario,
    hasPerfil,
  };
}
