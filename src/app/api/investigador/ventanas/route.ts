import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import { supabaseUserRest } from "@/lib/supabase/server";
import type { MomentoMedicion, VentanaMedicionRow } from "@/types/database";

interface UpdateVentanaPayload {
  momento?: string;
  abierta?: boolean;
}

export async function PATCH(request: Request) {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Tu sesión expiró. Vuelve a iniciar sesión." },
      { status: 401 }
    );
  }

  // RNF03 / RNT-05: control estricto de rol investigador
  if (session.usuario.rol !== "investigador") {
    return NextResponse.json(
      { error: "Acceso denegado: acción exclusiva del rol investigador." },
      { status: 403 }
    );
  }

  let body: UpdateVentanaPayload;
  try {
    body = (await request.json()) as UpdateVentanaPayload;
  } catch {
    return NextResponse.json(
      { error: "No pudimos leer los datos de la ventana." },
      { status: 400 }
    );
  }

  if (body.momento !== "pre" && body.momento !== "post") {
    return NextResponse.json(
      { error: "Momento inválido (debe ser 'pre' o 'post')." },
      { status: 400 }
    );
  }

  if (typeof body.abierta !== "boolean") {
    return NextResponse.json(
      { error: "Debes indicar si la ventana queda abierta o cerrada." },
      { status: 400 }
    );
  }

  const momento: MomentoMedicion = body.momento;
  const nowIso = new Date().toISOString();

  const updatePayload = body.abierta
    ? {
        abierta: true,
        fecha_apertura: nowIso,
        actualizado_por_id: session.usuario.id,
      }
    : {
        abierta: false,
        fecha_cierre: nowIso,
        actualizado_por_id: session.usuario.id,
      };

  // Actualización vía RLS (política ventanas_update_investigador)
  const { data: updated, error } = await supabaseUserRest<VentanaMedicionRow[]>(
    `ventanas_medicion?momento=eq.${momento}`,
    session.accessToken,
    {
      method: "PATCH",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify(updatePayload),
    }
  );

  if (error || !updated?.[0]) {
    return NextResponse.json(
      { error: "No pudimos actualizar el estado de la ventana." },
      { status: 500 }
    );
  }

  const { data: allVentanas } = await supabaseUserRest<VentanaMedicionRow[]>(
    "ventanas_medicion?order=momento.asc",
    session.accessToken
  );

  return NextResponse.json(
    {
      ok: true,
      ventana: updated[0],
      ventanas: allVentanas ?? updated,
    },
    { status: 200 }
  );
}
