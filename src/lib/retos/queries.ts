import { formatRetoWindowLima } from "@/lib/retos/validation";
import { supabaseAdminRest, supabaseUserRest } from "@/lib/supabase/server";
import type {
  EmparejamientoRow,
  RetoRow,
  UsuarioRow,
} from "@/types/database";

export interface AcceptedPairOption {
  emparejamientoId: string;
  parejaCodigo: string;
  motivo: string;
}

export interface EnrichedReto {
  id: string;
  emparejamientoId: string;
  parejaCodigo: string;
  lugarCampus: string;
  fechaHoraInicio: string;
  fechaLabel: string;
  rangoHoraLabel: string;
  duracionMinutos: 90;
  estado: RetoRow["estado"];
  yoConfirme: boolean;
  parejaConfirmo: boolean;
  creadoEn: string;
}

export async function listRetosContextForStudent(
  usuarioId: string,
  accessToken: string
): Promise<{
  parejasAceptadas: AcceptedPairOption[];
  retos: EnrichedReto[];
}> {
  // Consultas protegidas por RLS con JWT del estudiante
  const [{ data: pairRows }, { data: retoRows }] = await Promise.all([
    supabaseUserRest<EmparejamientoRow[]>(
      `emparejamientos?or=(estudiante_a_id.eq.${encodeURIComponent(usuarioId)},estudiante_b_id.eq.${encodeURIComponent(usuarioId)})&estado=eq.aceptado&order=actualizado_en.desc`,
      accessToken
    ),
    supabaseUserRest<RetoRow[]>(
      "retos?order=fecha_hora_inicio.desc",
      accessToken
    ),
  ]);

  const pairs = pairRows ?? [];
  const retos = retoRows ?? [];

  if (pairs.length === 0 && retos.length === 0) {
    return { parejasAceptadas: [], retos: [] };
  }

  const pairMap = new Map(pairs.map((p) => [p.id, p]));
  const partnerIds = Array.from(
    new Set(
      pairs.map((p) =>
        p.estudiante_a_id === usuarioId ? p.estudiante_b_id : p.estudiante_a_id
      )
    )
  );

  let userMap = new Map<string, string>();
  if (partnerIds.length > 0) {
    const idList = partnerIds.map((id) => `"${id}"`).join(",");
    const { data: partnerUsers } = await supabaseAdminRest<
      Pick<UsuarioRow, "id" | "codigo_participante">[]
    >(
      `usuarios?id=in.(${encodeURIComponent(idList)})&select=id,codigo_participante`
    );
    userMap = new Map(
      (partnerUsers ?? []).map((u) => [u.id, u.codigo_participante])
    );
  }

  const parejasAceptadas: AcceptedPairOption[] = pairs.map((p) => {
    const partnerId =
      p.estudiante_a_id === usuarioId ? p.estudiante_b_id : p.estudiante_a_id;
    return {
      emparejamientoId: p.id,
      parejaCodigo: userMap.get(partnerId) ?? "Participante",
      motivo: p.motivo,
    };
  });

  const enrichedRetos: EnrichedReto[] = retos.map((r) => {
    const pair = pairMap.get(r.emparejamiento_id);
    const esA = pair ? pair.estudiante_a_id === usuarioId : false;
    const partnerId = pair
      ? esA
        ? pair.estudiante_b_id
        : pair.estudiante_a_id
      : "";
    const { fechaLabel, rangoHoraLabel } = formatRetoWindowLima(
      r.fecha_hora_inicio
    );

    return {
      id: r.id,
      emparejamientoId: r.emparejamiento_id,
      parejaCodigo: userMap.get(partnerId) ?? "Participante",
      lugarCampus: r.lugar_campus,
      fechaHoraInicio: r.fecha_hora_inicio,
      fechaLabel,
      rangoHoraLabel,
      duracionMinutos: 90,
      estado: r.estado,
      yoConfirme: esA ? r.confirmado_a : r.confirmado_b,
      parejaConfirmo: esA ? r.confirmado_b : r.confirmado_a,
      creadoEn: r.creado_en,
    };
  });

  return { parejasAceptadas, retos: enrichedRetos };
}
