import { SELSA_S_ITEMS } from "@/config/verificar";
import type { RespuestaCuestionarioRow, SubescalaSelsa } from "@/types/database";

export interface SelsaAnswerInput {
  numero_item: number;
  valor_likert: number;
}

export interface SelsaSubscaleScores {
  social: number;
  familiar: number;
  romantica: number;
  total: number;
  respondidos: number;
}

const ITEM_CONFIG_MAP = new Map(
  SELSA_S_ITEMS.map((item) => [item.numero_item, item])
);

export function validateSelsaSubmission(respuestas: SelsaAnswerInput[]): {
  ok: boolean;
  error?: string;
  normalized?: Array<{
    numero_item: number;
    subescala: SubescalaSelsa;
    valor_likert: number;
  }>;
} {
  if (!Array.isArray(respuestas) || respuestas.length !== 15) {
    return {
      ok: false,
      error: "Debes responder exactamente los 15 ítems del cuestionario SELSA-S.",
    };
  }

  const seen = new Set<number>();
  const normalized: Array<{
    numero_item: number;
    subescala: SubescalaSelsa;
    valor_likert: number;
  }> = [];

  for (const item of respuestas) {
    const num = Number(item.numero_item);
    const val = Number(item.valor_likert);
    const cfg = ITEM_CONFIG_MAP.get(num);

    if (!cfg || !Number.isInteger(num) || seen.has(num)) {
      return {
        ok: false,
        error: "Hay ítems duplicados o fuera del rango 1–15.",
      };
    }

    if (!Number.isInteger(val) || val < 1 || val > 7) {
      return {
        ok: false,
        error: `El ítem ${num} debe tener un valor Likert entero entre 1 y 7.`,
      };
    }

    seen.add(num);
    normalized.push({
      numero_item: num,
      subescala: cfg.subescala,
      valor_likert: val,
    });
  }

  if (seen.size !== 15) {
    return {
      ok: false,
      error: "Faltan ítems por responder. Completa los 15 ítems antes de enviar.",
    };
  }

  return { ok: true, normalized };
}

export function computeSelsaSubscales(
  rows: Array<
    Pick<
      RespuestaCuestionarioRow,
      "numero_item" | "subescala" | "valor_likert"
    >
  >
): SelsaSubscaleScores | null {
  if (rows.length === 0) return null;

  let social = 0;
  let familiar = 0;
  let romantica = 0;

  for (const row of rows) {
    const cfg = ITEM_CONFIG_MAP.get(row.numero_item);
    const score = cfg?.invertido ? 8 - row.valor_likert : row.valor_likert;

    if (row.subescala === "social") social += score;
    else if (row.subescala === "familiar") familiar += score;
    else if (row.subescala === "romantica") romantica += score;
  }

  return {
    social,
    familiar,
    romantica,
    total: social + familiar + romantica,
    respondidos: rows.length,
  };
}
