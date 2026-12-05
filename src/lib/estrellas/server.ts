import { supabaseAdminRest } from "@/lib/supabase/server";
import type { AccionEstrella, EstrellaRow } from "@/types/database";

/**
 * Tabla única oficial de estrellas por conexión (RF11 / RN-05).
 * Prohibido: rankings públicos o puntos por horas.
 */
export const TABLA_ESTRELLAS: Record<AccionEstrella, 1 | 2 | 3> = {
  aceptar_emparejamiento: 1,
  completar_reto: 3,
  publicar_registro: 2,
  hacer_pregunta: 1,
  responder_pregunta: 1,
};

/**
 * Acredita estrellas exclusivamente desde el servidor (service_role),
 * de forma idempotente gracias a la restricción uq_estrella_evento.
 */
export async function acreditarEstrellaServer(params: {
  usuarioId: string;
  accion: AccionEstrella;
  referenciaId: string;
}): Promise<{ ok: boolean; error: string | null }> {
  const cantidad = TABLA_ESTRELLAS[params.accion];

  const { error } = await supabaseAdminRest<EstrellaRow[]>(
    "estrellas?on_conflict=usuario_id,accion,referencia_id",
    {
      method: "POST",
      headers: {
        Prefer: "resolution=ignore-duplicates,return=minimal",
      },
      body: JSON.stringify({
        usuario_id: params.usuarioId,
        accion: params.accion,
        cantidad,
        referencia_id: params.referenciaId,
      }),
    }
  );

  return { ok: !error, error };
}
