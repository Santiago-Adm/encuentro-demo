import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { LOCALE_COOKIE, normalizeLocale } from "@/i18n";
import { supabaseUserRest } from "@/lib/supabase/server";

const IS_PROD = process.env.NODE_ENV === "production";

export async function POST(request: Request) {
  let body: { idioma?: string };
  try {
    body = (await request.json()) as { idioma?: string };
  } catch {
    return NextResponse.json({ error: "Solicitud inválida." }, { status: 400 });
  }

  const idioma = normalizeLocale(body.idioma);

  const session = await getCurrentSession();
  if (session) {
    // Persistir preferencia en public.usuarios vía RLS (usuarios_update_propio)
    await supabaseUserRest(
      `usuarios?id=eq.${encodeURIComponent(session.usuario.id)}`,
      session.accessToken,
      {
        method: "PATCH",
        body: JSON.stringify({ idioma }),
      }
    ).catch(() => undefined);
  }

  const response = NextResponse.json({ ok: true, idioma }, { status: 200 });
  response.cookies.set(LOCALE_COOKIE, idioma, {
    httpOnly: false,
    sameSite: "lax",
    secure: IS_PROD,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });

  return response;
}
