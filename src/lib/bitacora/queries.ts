import { formatRetoWindowLima } from "@/lib/retos/validation";
import { supabaseAdminRest, supabaseUserRest } from "@/lib/supabase/server";
import { createSignedRegistroImageUrl } from "@/lib/supabase/storage";
import type {
  EmparejamientoRow,
  PreguntaRow,
  RegistroRow,
  RetoRow,
  UsuarioRow,
} from "@/types/database";

export interface CompletedRetoOption {
  retoId: string;
  parejaCodigo: string;
  lugarCampus: string;
  fechaLabel: string;
}

export interface EnrichedPregunta {
  id: string;
  registroId: string;
  autorPreguntaCodigo: string;
  textoPregunta: string;
  textoRespuesta: string | null;
  respondidoPorCodigo: string | null;
  creadoEn: string;
  respondidoEn: string | null;
}

export interface EnrichedRegistro {
  id: string;
  retoId: string;
  autorACodigo: string;
  autorBCodigo: string;
  esAutor: boolean;
  textoComo: string;
  imagenUrl: string | null;
  visibilidad: RegistroRow["visibilidad"];
  creadoEn: string;
  preguntas: EnrichedPregunta[];
}

export async function listBitacoraContextForStudent(
  usuarioId: string,
  accessToken: string
): Promise<{
  retosCompletados: CompletedRetoOption[];
  registros: EnrichedRegistro[];
}> {
  const [{ data: retoRows }, { data: pairRows }, { data: registroRows }, { data: preguntaRows }] =
    await Promise.all([
      supabaseUserRest<RetoRow[]>(
        "retos?estado=eq.completado&order=fecha_hora_inicio.desc",
        accessToken
      ),
      supabaseUserRest<EmparejamientoRow[]>(
        `emparejamientos?or=(estudiante_a_id.eq.${encodeURIComponent(usuarioId)},estudiante_b_id.eq.${encodeURIComponent(usuarioId)})&select=id,estudiante_a_id,estudiante_b_id`,
        accessToken
      ),
      supabaseUserRest<RegistroRow[]>(
        "registros?order=creado_en.desc",
        accessToken
      ),
      supabaseUserRest<PreguntaRow[]>(
        "preguntas?order=creado_en.asc",
        accessToken
      ),
    ]);

  const retos = retoRows ?? [];
  const pairs = pairRows ?? [];
  const registros = registroRows ?? [];
  const preguntas = preguntaRows ?? [];

  const pairMap = new Map(pairs.map((p) => [p.id, p]));

  const allUserIds = new Set<string>();
  for (const p of pairs) {
    allUserIds.add(p.estudiante_a_id);
    allUserIds.add(p.estudiante_b_id);
  }
  for (const r of registros) {
    allUserIds.add(r.autor_a_id);
    allUserIds.add(r.autor_b_id);
  }
  for (const q of preguntas) {
    allUserIds.add(q.autor_pregunta_id);
    if (q.respondido_por_id) allUserIds.add(q.respondido_por_id);
  }

  let codeMap = new Map<string, string>();
  if (allUserIds.size > 0) {
    const idList = Array.from(allUserIds)
      .map((id) => `"${id}"`)
      .join(",");
    const { data: users } = await supabaseAdminRest<
      Pick<UsuarioRow, "id" | "codigo_participante">[]
    >(
      `usuarios?id=in.(${encodeURIComponent(idList)})&select=id,codigo_participante`
    );
    codeMap = new Map((users ?? []).map((u) => [u.id, u.codigo_participante]));
  }

  const retosCompletados: CompletedRetoOption[] = retos.map((r) => {
    const pair = pairMap.get(r.emparejamiento_id);
    const partnerId = pair
      ? pair.estudiante_a_id === usuarioId
        ? pair.estudiante_b_id
        : pair.estudiante_a_id
      : "";
    const { fechaLabel } = formatRetoWindowLima(r.fecha_hora_inicio);
    return {
      retoId: r.id,
      parejaCodigo: codeMap.get(partnerId) ?? "Participante",
      lugarCampus: r.lugar_campus,
      fechaLabel,
    };
  });

  const preguntasByRegistro = new Map<string, EnrichedPregunta[]>();
  for (const q of preguntas) {
    const list = preguntasByRegistro.get(q.registro_id) ?? [];
    list.push({
      id: q.id,
      registroId: q.registro_id,
      autorPreguntaCodigo: codeMap.get(q.autor_pregunta_id) ?? "Participante",
      textoPregunta: q.texto_pregunta,
      textoRespuesta: q.texto_respuesta,
      respondidoPorCodigo: q.respondido_por_id
        ? codeMap.get(q.respondido_por_id) ?? "Autor"
        : null,
      creadoEn: q.creado_en,
      respondidoEn: q.respondido_en,
    });
    preguntasByRegistro.set(q.registro_id, list);
  }

  const enrichedRegistros: EnrichedRegistro[] = await Promise.all(
    registros.map(async (r) => {
      const signedUrl = r.imagen_url_opcional
        ? await createSignedRegistroImageUrl(r.imagen_url_opcional)
        : null;

      return {
        id: r.id,
        retoId: r.reto_id,
        autorACodigo: codeMap.get(r.autor_a_id) ?? "Autor A",
        autorBCodigo: codeMap.get(r.autor_b_id) ?? "Autor B",
        esAutor: r.autor_a_id === usuarioId || r.autor_b_id === usuarioId,
        textoComo: r.texto_como,
        imagenUrl: signedUrl,
        visibilidad: r.visibilidad,
        creadoEn: r.creado_en,
        preguntas: preguntasByRegistro.get(r.id) ?? [],
      };
    })
  );

  return {
    retosCompletados,
    registros: enrichedRegistros,
  };
}
