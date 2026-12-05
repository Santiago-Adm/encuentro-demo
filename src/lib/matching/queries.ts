import { supabaseAdminRest, supabaseUserRest } from "@/lib/supabase/server";
import type {
  EmparejamientoRow,
  PerfilRow,
  UsuarioRow,
} from "@/types/database";

export interface EnrichedEmparejamiento {
  id: string;
  motivo: string;
  complementariedad: number;
  origen: EmparejamientoRow["origen"];
  estado: EmparejamientoRow["estado"];
  yoAcepte: boolean;
  parejaAcepto: boolean;
  creadoEn: string;
  pareja: {
    codigoParticipante: string;
    ciclo: string | null;
    sabe: string | null;
    gusta: string | null;
    aprender: string | null;
  };
}

export async function listEnrichedEmparejamientos(
  usuarioId: string,
  accessToken: string
): Promise<EnrichedEmparejamiento[]> {
  // Consulta protegida por RLS con el JWT del estudiante
  const { data: rows } = await supabaseUserRest<EmparejamientoRow[]>(
    `emparejamientos?or=(estudiante_a_id.eq.${encodeURIComponent(usuarioId)},estudiante_b_id.eq.${encodeURIComponent(usuarioId)})&order=creado_en.desc`,
    accessToken
  );

  const pairs = rows ?? [];
  if (pairs.length === 0) {
    return [];
  }

  const partnerIds = Array.from(
    new Set(
      pairs.map((p) =>
        p.estudiante_a_id === usuarioId ? p.estudiante_b_id : p.estudiante_a_id
      )
    )
  );

  const idList = partnerIds.map((id) => `"${id}"`).join(",");

  const [{ data: partnerUsers }, { data: partnerPerfiles }] = await Promise.all([
    supabaseAdminRest<Pick<UsuarioRow, "id" | "codigo_participante">[]>(
      `usuarios?id=in.(${encodeURIComponent(idList)})&select=id,codigo_participante`
    ),
    supabaseAdminRest<
      Pick<
        PerfilRow,
        "usuario_id" | "ciclo" | "sabe_texto" | "gusta_texto" | "aprender_texto"
      >[]
    >(
      `perfiles?usuario_id=in.(${encodeURIComponent(idList)})&select=usuario_id,ciclo,sabe_texto,gusta_texto,aprender_texto`
    ),
  ]);

  const userMap = new Map(
    (partnerUsers ?? []).map((u) => [u.id, u.codigo_participante])
  );
  const perfilMap = new Map(
    (partnerPerfiles ?? []).map((p) => [p.usuario_id, p])
  );

  return pairs.map((p) => {
    const esA = p.estudiante_a_id === usuarioId;
    const partnerId = esA ? p.estudiante_b_id : p.estudiante_a_id;
    const partnerPerfil = perfilMap.get(partnerId);

    return {
      id: p.id,
      motivo: p.motivo,
      complementariedad: Number(p.complementariedad),
      origen: p.origen,
      estado: p.estado,
      yoAcepte: esA ? p.aceptado_a : p.aceptado_b,
      parejaAcepto: esA ? p.aceptado_b : p.aceptado_a,
      creadoEn: p.creado_en,
      pareja: {
        codigoParticipante: userMap.get(partnerId) ?? "Participante",
        ciclo: partnerPerfil?.ciclo ?? null,
        sabe: partnerPerfil?.sabe_texto ?? null,
        gusta: partnerPerfil?.gusta_texto ?? null,
        aprender: partnerPerfil?.aprender_texto ?? null,
      },
    };
  });
}
