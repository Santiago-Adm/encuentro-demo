import type { OrigenEmparejamiento } from "@/types/database";

export interface AnonymizedInterests {
  sabe: string;
  gusta: string;
  aprender: string;
}

export interface MatchingCandidate {
  usuarioId: string;
  interests: AnonymizedInterests;
}

export interface MatchingResult {
  candidatoUsuarioId: string;
  motivo: string;
  complementariedad: number;
  origen: OrigenEmparejamiento;
}

const STOPWORDS = new Set([
  "de",
  "la",
  "el",
  "los",
  "las",
  "un",
  "una",
  "unos",
  "unas",
  "y",
  "o",
  "en",
  "con",
  "por",
  "para",
  "que",
  "me",
  "mi",
  "mis",
  "del",
  "al",
  "como",
  "mas",
  "muy",
  "sobre",
  "hacer",
  "crear",
  "aprender",
  "gustaria",
  "quiero",
  "poco",
  "basico",
  "basica",
  "nivel",
  "todo",
  "usar",
  "ser",
  "tener",
]);

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ");
}

export function extractKeywords(text: string): Set<string> {
  const words = normalizeText(text)
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOPWORDS.has(w));
  return new Set(words);
}

function intersect(a: Set<string>, b: Set<string>): string[] {
  const matches: string[] = [];
  a.forEach((word) => {
    if (b.has(word)) {
      matches.push(word);
    }
  });
  return matches;
}

/**
 * Motor determinista de respaldo por coincidencia de palabras clave (RF04 / RNF07 / RN-02).
 * Garantiza continuidad operativa cuando Gemini no tiene clave, falla o devuelve JSON inválido.
 */
export function runRulesFallback(
  requester: AnonymizedInterests,
  candidates: MatchingCandidate[]
): MatchingResult {
  const reqSabe = extractKeywords(requester.sabe);
  const reqGusta = extractKeywords(requester.gusta);
  const reqAprender = extractKeywords(requester.aprender);

  let bestCandidate = candidates[0];
  let bestScore = -1;
  let bestKeywords: string[] = [];

  for (const candidate of candidates) {
    const candSabe = extractKeywords(candidate.interests.sabe);
    const candGusta = extractKeywords(candidate.interests.gusta);
    const candAprender = extractKeywords(candidate.interests.aprender);

    // Complementariedad cruzada (lo que uno sabe y el otro quiere aprender)
    const aToB = intersect(reqSabe, candAprender);
    const bToA = intersect(candSabe, reqAprender);
    // Intereses compartidos
    const sharedGusta = intersect(reqGusta, candGusta);
    const sharedAll = intersect(
      new Set([...Array.from(reqSabe), ...Array.from(reqGusta), ...Array.from(reqAprender)]),
      new Set([...Array.from(candSabe), ...Array.from(candGusta), ...Array.from(candAprender)])
    );

    const rawScore =
      aToB.length * 3 +
      bToA.length * 3 +
      sharedGusta.length * 2 +
      sharedAll.length * 0.5;

    const highlighted = Array.from(
      new Set([...aToB, ...bToA, ...sharedGusta, ...sharedAll])
    ).slice(0, 3);

    if (rawScore > bestScore) {
      bestScore = rawScore;
      bestCandidate = candidate;
      bestKeywords = highlighted;
    }
  }

  // Normalizar complementariedad en [0.42, 0.94]
  const complementariedad = Number(
    Math.min(0.94, Math.max(0.42, 0.48 + bestScore * 0.07)).toFixed(2)
  );

  const motivo =
    bestKeywords.length > 0
      ? `Sus intereses se complementan alrededor de ${bestKeywords.join(", ")} para construir algo práctico juntos en 90 minutos.`
      : "Tienen habilidades y metas distintas que se complementan bien para aprender mutuamente durante un reto presencial de 90 minutos.";

  return {
    candidatoUsuarioId: bestCandidate.usuarioId,
    motivo,
    complementariedad,
    origen: "reglas",
  };
}

interface GeminiMatchResponse {
  pareja_id?: unknown;
  motivo?: unknown;
  complementariedad?: unknown;
}

function parseAndValidateGeminiJson(
  rawText: string,
  aliasToUsuarioId: Map<string, string>
): MatchingResult | null {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  let parsed: GeminiMatchResponse;
  try {
    parsed = JSON.parse(cleaned) as GeminiMatchResponse;
  } catch {
    return null;
  }

  if (typeof parsed.pareja_id !== "string") return null;
  const candidatoUsuarioId = aliasToUsuarioId.get(parsed.pareja_id.trim());
  if (!candidatoUsuarioId) return null;

  if (typeof parsed.motivo !== "string") return null;
  const motivo = parsed.motivo.trim().replace(/\s+/g, " ");
  if (motivo.length < 12 || motivo.length > 260) return null;

  const comp = Number(parsed.complementariedad);
  if (!Number.isFinite(comp) || comp < 0 || comp > 1) return null;

  return {
    candidatoUsuarioId,
    motivo,
    complementariedad: Number(comp.toFixed(2)),
    origen: "IA",
  };
}

/**
 * Invoca Gemini exclusivamente desde el servidor con intereses anonimizados
 * (nunca nombres, correos, códigos ni UUIDs reales — RNT-02 / RC-04 / RN-02).
 * Si falta clave, hay timeout, fallo HTTP o JSON inválido, ejecuta fallback determinista.
 */
export async function suggestPairWithAiOrRules(
  requester: AnonymizedInterests,
  candidates: MatchingCandidate[]
): Promise<MatchingResult> {
  if (candidates.length === 0) {
    throw new Error("No hay candidatos elegibles para emparejar.");
  }

  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    return runRulesFallback(requester, candidates);
  }

  // Mapa efímero anónimo: C1, C2, ... -> usuarioId real
  const aliasToUsuarioId = new Map<string, string>();
  const anonymizedCandidates = candidates.slice(0, 15).map((cand, index) => {
    const alias = `C${index + 1}`;
    aliasToUsuarioId.set(alias, cand.usuarioId);
    return {
      pareja_id: alias,
      sabe: cand.interests.sabe,
      gusta: cand.interests.gusta,
      aprender: cand.interests.aprender,
    };
  });

  const prompt = [
    "Eres un selector de afinidad académica para encuentros presenciales de 90 minutos entre estudiantes universitarios.",
    "No eres un chatbot. Responde ÚNICAMENTE con un objeto JSON válido sin texto adicional ni bloques markdown.",
    "El JSON debe tener exactamente estas 3 claves:",
    '- "pareja_id": uno de los identificadores exactos de la lista de candidatos (ej. "C1").',
    '- "motivo": una sola frase clara, cálida y concreta en español (máximo 180 caracteres) explicando por qué se complementan.',
    '- "complementariedad": número decimal entre 0 y 1.',
    "",
    "Estudiante solicitante (intereses anonimizados):",
    JSON.stringify({
      sabe: requester.sabe,
      gusta: requester.gusta,
      aprender: requester.aprender,
    }),
    "",
    "Candidatos elegibles (intereses anonimizados):",
    JSON.stringify(anonymizedCandidates),
  ].join("\n");

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.3,
            responseMimeType: "application/json",
          },
        }),
        signal: AbortSignal.timeout(7000),
        cache: "no-store",
      }
    );

    if (!response.ok) {
      return runRulesFallback(requester, candidates);
    }

    const payload = (await response.json()) as {
      candidates?: Array<{
        content?: { parts?: Array<{ text?: string }> };
      }>;
    };

    const text = payload.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!text) {
      return runRulesFallback(requester, candidates);
    }

    const validated = parseAndValidateGeminiJson(text, aliasToUsuarioId);
    if (!validated) {
      return runRulesFallback(requester, candidates);
    }

    return validated;
  } catch {
    return runRulesFallback(requester, candidates);
  }
}
