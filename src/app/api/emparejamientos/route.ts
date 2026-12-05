import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth/session";
import {
  suggestPairWithAiOrRules,
  type MatchingCandidate,
} from "@/lib/matching/engine";
import { listEnrichedEmparejamientos } from "@/lib/matching/queries";
import { supabaseAdminRest, supabaseUserRest } from "@/lib/supabase/server";
import type {
  EmparejamientoRow,
  PerfilRow,
  UsuarioRow,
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

  const emparejamientos = await listEnrichedEmparejamientos(
    session.usuario.id,
    session.accessToken
  );

  return NextResponse.json(
    {
      hasPerfil: session.hasPerfil,
      emparejamientos,
    },
    { status: 200 }
  );
}

export async function POST() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Tu sesión expiró. Vuelve a iniciar sesión." },
      { status: 401 }
    );
  }

  if (session.usuario.rol !== "estudiante") {
    return NextResponse.json(
      { error: "Solo los estudiantes pueden solicitar sugerencias de pareja." },
      { status: 403 }
    );
  }

  const myUserId = session.usuario.id;

  // 1. Verificar que el estudiante tiene su propio perfil completado
  const { data: myPerfiles } = await supabaseUserRest<PerfilRow[]>(
    `perfiles?usuario_id=eq.${encodeURIComponent(myUserId)}&select=*&limit=1`,
    session.accessToken
  );

  const myPerfil = myPerfiles?.[0];
  if (!myPerfil) {
    return NextResponse.json(
      {
        error:
          "Primero completa tu perfil de intereses para que podamos sugerirte una pareja afín.",
      },
      { status: 400 }
    );
  }

  // 2. Obtener todas las parejas ya existentes (propuesto, aceptado o rechazado) para excluirlas (P4)
  const { data: existingPairs } = await supabaseAdminRest<
    Pick<EmparejamientoRow, "estudiante_a_id" | "estudiante_b_id">[]
  >(
    `emparejamientos?or=(estudiante_a_id.eq.${encodeURIComponent(myUserId)},estudiante_b_id.eq.${encodeURIComponent(myUserId)})&select=estudiante_a_id,estudiante_b_id`
  );

  const excludedUserIds = new Set<string>([myUserId]);
  for (const pair of existingPairs ?? []) {
    excludedUserIds.add(pair.estudiante_a_id);
    excludedUserIds.add(pair.estudiante_b_id);
  }

  // 3. Obtener perfiles de otros estudiantes activos (solo campos de intereses, sin PII)
  const [{ data: activeStudents }, { data: allPerfiles }] = await Promise.all([
    supabaseAdminRest<Pick<UsuarioRow, "id">[]>(
      "usuarios?rol=eq.estudiante&estado_cuenta=eq.activo&select=id"
    ),
    supabaseAdminRest<
      Pick<
        PerfilRow,
        "usuario_id" | "sabe_texto" | "gusta_texto" | "aprender_texto"
      >[]
    >("perfiles?select=usuario_id,sabe_texto,gusta_texto,aprender_texto"),
  ]);

  const activeSet = new Set((activeStudents ?? []).map((u) => u.id));
  const candidates: MatchingCandidate[] = [];

  for (const perfil of allPerfiles ?? []) {
    if (
      activeSet.has(perfil.usuario_id) &&
      !excludedUserIds.has(perfil.usuario_id)
    ) {
      candidates.push({
        usuarioId: perfil.usuario_id,
        interests: {
          sabe: perfil.sabe_texto,
          gusta: perfil.gusta_texto,
          aprender: perfil.aprender_texto,
        },
      });
    }
  }

  if (candidates.length === 0) {
    return NextResponse.json(
      {
        error:
          "Por ahora no hay nuevos compañeros con perfil completo disponibles para sugerir. Intenta más tarde cuando se registren más estudiantes.",
      },
      { status: 404 }
    );
  }

  // 4. Ejecutar motor IA anonimizado con respaldo automático por palabras clave (RF03 / RF04 / RN-02)
  const match = await suggestPairWithAiOrRules(
    {
      sabe: myPerfil.sabe_texto,
      gusta: myPerfil.gusta_texto,
      aprender: myPerfil.aprender_texto,
    },
    candidates
  );

  // 5. Persistir el emparejamiento en estado 'propuesto' desde el servidor
  const { data: inserted, error: insertError } = await supabaseAdminRest<
    EmparejamientoRow[]
  >("emparejamientos", {
    method: "POST",
    headers: { Prefer: "return=representation" },
    body: JSON.stringify({
      estudiante_a_id: myUserId,
      estudiante_b_id: match.candidatoUsuarioId,
      motivo: match.motivo,
      complementariedad: match.complementariedad,
      origen: match.origen,
      estado: "propuesto",
      aceptado_a: false,
      aceptado_b: false,
    }),
  });

  if (insertError || !inserted?.[0]) {
    return NextResponse.json(
      {
        error:
          "No pudimos guardar la nueva sugerencia en este momento. Inténtalo nuevamente.",
      },
      { status: 500 }
    );
  }

  const emparejamientos = await listEnrichedEmparejamientos(
    myUserId,
    session.accessToken
  );

  return NextResponse.json(
    {
      ok: true,
      origen: match.origen,
      fallbackUsado: match.origen === "reglas",
      emparejamientos,
    },
    { status: 201 }
  );
}
