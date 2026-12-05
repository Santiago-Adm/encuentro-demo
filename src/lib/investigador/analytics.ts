import { computeSelsaSubscales } from "@/lib/selsa/scoring";
import { supabaseUserRest } from "@/lib/supabase/server";
import type {
  EmparejamientoRow,
  EstrellaRow,
  PreguntaRow,
  RegistroRow,
  RespuestaCuestionarioRow,
  RetoRow,
  UsuarioRow,
  VentanaMedicionRow,
} from "@/types/database";

export interface ParticipanteMetricaRow {
  codigo_participante: string;
  estado_cuenta: UsuarioRow["estado_cuenta"];
  idioma: UsuarioRow["idioma"];
  emparejamientos_aceptados: number;
  retos_completados: number;
  registros_publicados: number;
  preguntas_recibidas: number;
  preguntas_respondidas: number;
  estrellas_totales: number;
  selsa_pre_social: number | null;
  selsa_pre_familiar: number | null;
  selsa_pre_romantica: number | null;
  selsa_pre_total: number | null;
  selsa_post_social: number | null;
  selsa_post_familiar: number | null;
  selsa_post_romantica: number | null;
  selsa_post_total: number | null;
}

export interface EmparejamientoSupervisionRow {
  id: string;
  estudianteACodigo: string;
  estudianteBCodigo: string;
  origen: EmparejamientoRow["origen"];
  motivo: string;
  complementariedad: number;
  estado: EmparejamientoRow["estado"];
  creadoEn: string;
}

export interface InvestigadorDashboardData {
  ventanas: VentanaMedicionRow[];
  totales: {
    estudiantes: number;
    emparejamientosAceptados: number;
    retosCompletados: number;
    registrosPublicados: number;
    preguntasTotales: number;
    selsaPreCompletados: number;
    selsaPostCompletados: number;
  };
  promediosSelsa: {
    pre: { social: number | null; familiar: number | null; romantica: number | null };
    post: { social: number | null; familiar: number | null; romantica: number | null };
  };
  participantes: ParticipanteMetricaRow[];
  emparejamientosSupervision: EmparejamientoSupervisionRow[];
}

function avg(values: Array<number | null>): number | null {
  const valid = values.filter((v): v is number => typeof v === "number");
  if (valid.length === 0) return null;
  const sum = valid.reduce((a, b) => a + b, 0);
  return Number((sum / valid.length).toFixed(2));
}

/**
 * Construye los indicadores anonimizados de VI y VD usando el JWT del investigador
 * (RLS activo en todas las tablas; nunca consulta `perfiles` ni datos nominales — RNT-02 / DOC-5 §5.4).
 */
export async function buildInvestigadorDashboardData(
  accessToken: string
): Promise<InvestigadorDashboardData> {
  const [
    { data: usuariosRows },
    { data: pairRows },
    { data: retoRows },
    { data: registroRows },
    { data: preguntaRows },
    { data: estrellaRows },
    { data: respuestaRows },
    { data: ventanaRows },
  ] = await Promise.all([
    supabaseUserRest<
      Pick<
        UsuarioRow,
        "id" | "codigo_participante" | "rol" | "idioma" | "estado_cuenta"
      >[]
    >(
      "usuarios?rol=eq.estudiante&select=id,codigo_participante,rol,idioma,estado_cuenta&order=codigo_participante.asc",
      accessToken
    ),
    supabaseUserRest<EmparejamientoRow[]>(
      "emparejamientos?order=creado_en.desc",
      accessToken
    ),
    supabaseUserRest<RetoRow[]>("retos?select=id,emparejamiento_id,estado", accessToken),
    supabaseUserRest<
      Pick<RegistroRow, "id" | "autor_a_id" | "autor_b_id" | "visibilidad">[]
    >("registros?select=id,autor_a_id,autor_b_id,visibilidad", accessToken),
    supabaseUserRest<
      Pick<PreguntaRow, "id" | "registro_id" | "respondido_por_id">[]
    >("preguntas?select=id,registro_id,respondido_por_id", accessToken),
    supabaseUserRest<Pick<EstrellaRow, "usuario_id" | "cantidad">[]>(
      "estrellas?select=usuario_id,cantidad",
      accessToken
    ),
    supabaseUserRest<
      Pick<
        RespuestaCuestionarioRow,
        "usuario_id" | "momento" | "numero_item" | "subescala" | "valor_likert"
      >[]
    >(
      "respuestas_cuestionario?select=usuario_id,momento,numero_item,subescala,valor_likert",
      accessToken
    ),
    supabaseUserRest<VentanaMedicionRow[]>(
      "ventanas_medicion?order=momento.asc",
      accessToken
    ),
  ]);

  const estudiantes = usuariosRows ?? [];
  const pairs = pairRows ?? [];
  const retos = retoRows ?? [];
  const registros = registroRows ?? [];
  const preguntas = preguntaRows ?? [];
  const estrellas = estrellaRows ?? [];
  const respuestas = respuestaRows ?? [];
  const ventanas = ventanaRows ?? [];

  const codeById = new Map(
    estudiantes.map((u) => [u.id, u.codigo_participante])
  );
  const pairById = new Map(pairs.map((p) => [p.id, p]));
  const registroById = new Map(registros.map((r) => [r.id, r]));

  const participantes: ParticipanteMetricaRow[] = estudiantes.map((est) => {
    const uid = est.id;

    const emparejamientosAceptados = pairs.filter(
      (p) =>
        p.estado === "aceptado" &&
        (p.estudiante_a_id === uid || p.estudiante_b_id === uid)
    ).length;

    const retosCompletados = retos.filter((r) => {
      if (r.estado !== "completado") return false;
      const p = pairById.get(r.emparejamiento_id);
      return Boolean(p && (p.estudiante_a_id === uid || p.estudiante_b_id === uid));
    }).length;

    const registrosPublicados = registros.filter(
      (reg) => reg.autor_a_id === uid || reg.autor_b_id === uid
    ).length;

    const preguntasRecibidas = preguntas.filter((q) => {
      const reg = registroById.get(q.registro_id);
      return Boolean(reg && (reg.autor_a_id === uid || reg.autor_b_id === uid));
    }).length;

    const preguntasRespondidas = preguntas.filter(
      (q) => q.respondido_por_id === uid
    ).length;

    const estrellasTotales = estrellas
      .filter((e) => e.usuario_id === uid)
      .reduce((acc, e) => acc + e.cantidad, 0);

    const preScores = computeSelsaSubscales(
      respuestas.filter((r) => r.usuario_id === uid && r.momento === "pre")
    );
    const postScores = computeSelsaSubscales(
      respuestas.filter((r) => r.usuario_id === uid && r.momento === "post")
    );

    return {
      codigo_participante: est.codigo_participante,
      estado_cuenta: est.estado_cuenta,
      idioma: est.idioma,
      emparejamientos_aceptados: emparejamientosAceptados,
      retos_completados: retosCompletados,
      registros_publicados: registrosPublicados,
      preguntas_recibidas: preguntasRecibidas,
      preguntas_respondidas: preguntasRespondidas,
      estrellas_totales: estrellasTotales,
      selsa_pre_social: preScores?.social ?? null,
      selsa_pre_familiar: preScores?.familiar ?? null,
      selsa_pre_romantica: preScores?.romantica ?? null,
      selsa_pre_total: preScores?.total ?? null,
      selsa_post_social: postScores?.social ?? null,
      selsa_post_familiar: postScores?.familiar ?? null,
      selsa_post_romantica: postScores?.romantica ?? null,
      selsa_post_total: postScores?.total ?? null,
    };
  });

  const emparejamientosSupervision: EmparejamientoSupervisionRow[] = pairs.map(
    (p) => ({
      id: p.id,
      estudianteACodigo: codeById.get(p.estudiante_a_id) ?? "Anon",
      estudianteBCodigo: codeById.get(p.estudiante_b_id) ?? "Anon",
      origen: p.origen,
      motivo: p.motivo,
      complementariedad: Number(p.complementariedad),
      estado: p.estado,
      creadoEn: p.creado_en,
    })
  );

  return {
    ventanas,
    totales: {
      estudiantes: estudiantes.length,
      emparejamientosAceptados: pairs.filter((p) => p.estado === "aceptado")
        .length,
      retosCompletados: retos.filter((r) => r.estado === "completado").length,
      registrosPublicados: registros.length,
      preguntasTotales: preguntas.length,
      selsaPreCompletados: participantes.filter((p) => p.selsa_pre_total !== null)
        .length,
      selsaPostCompletados: participantes.filter(
        (p) => p.selsa_post_total !== null
      ).length,
    },
    promediosSelsa: {
      pre: {
        social: avg(participantes.map((p) => p.selsa_pre_social)),
        familiar: avg(participantes.map((p) => p.selsa_pre_familiar)),
        romantica: avg(participantes.map((p) => p.selsa_pre_romantica)),
      },
      post: {
        social: avg(participantes.map((p) => p.selsa_post_social)),
        familiar: avg(participantes.map((p) => p.selsa_post_familiar)),
        romantica: avg(participantes.map((p) => p.selsa_post_romantica)),
      },
    },
    participantes,
    emparejamientosSupervision,
  };
}

function csvEscape(value: string | number | null): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Genera CSV anonimizado (RF14 / RNT-02): estrictamente sin nombres, correos ni PII.
 */
export function serializeParticipantesToCsv(
  participantes: ParticipanteMetricaRow[]
): string {
  const headers: Array<keyof ParticipanteMetricaRow> = [
    "codigo_participante",
    "estado_cuenta",
    "idioma",
    "emparejamientos_aceptados",
    "retos_completados",
    "registros_publicados",
    "preguntas_recibidas",
    "preguntas_respondidas",
    "estrellas_totales",
    "selsa_pre_social",
    "selsa_pre_familiar",
    "selsa_pre_romantica",
    "selsa_pre_total",
    "selsa_post_social",
    "selsa_post_familiar",
    "selsa_post_romantica",
    "selsa_post_total",
  ];

  const lines = [
    headers.join(","),
    ...participantes.map((row) =>
      headers.map((col) => csvEscape(row[col])).join(",")
    ),
  ];

  // UTF-8 BOM para compatibilidad directa con Excel, SPSS y R
  return `\uFEFF${lines.join("\r\n")}\r\n`;
}
