import type { SubescalaSelsa } from "@/types/database";

/**
 * Módulo desacoplado para insumos marcados con [verificar] en los documentos rectores.
 * Permite sustituir textos finales sin refactorizar lógica de negocio antes de cerrar Fase 2.
 */

export const CONSENTIMIENTO_INFORMADO = {
  version: "v0-verificar",
  estado: "[verificar Anexo 4]",
  titulo: "Consentimiento informado de participación",
  resumen:
    "[verificar Anexo 4] Texto oficial del consentimiento informado del estudio EPIS-UNSCH pendiente de incorporación por el orquestador.",
} as const;

/**
 * [verificar lista cerrada de lugares del campus]
 * Lista cerrada provisional de espacios presenciales en Ciudad Universitaria UNSCH.
 * Sustituir por la lista oficial aprobada por el orquestador antes de cerrar Fase 2.
 */
export const LUGARES_CAMPUS_ESTADO = "[verificar lista cerrada]" as const;

export const LUGARES_CAMPUS: readonly string[] = [
  "Biblioteca Central UNSCH — Sala de lectura",
  "Pabellón EPIS — Área de estudio común",
  "Explanada Ciudad Universitaria (bancas centrales)",
  "Cafetería Universitaria — Mesas exteriores",
  "Jardines del Pabellón FIMGC",
] as const;

export interface SelsaItemConfig {
  numero_item: number;
  subescala: SubescalaSelsa;
  invertido?: boolean;
  texto: string;
}

/**
 * [verificar ítems Gil Vidal y Riera Ángeles, 2022]
 * Estructura provisional de 15 ítems (5 Social, 5 Familiar, 5 Romántica, Likert 1–7).
 * Sustituir por la redacción literal y clave de ítems invertidos de Gil Vidal y Riera Ángeles (2022)
 * antes de cerrar Fase 2 sin modificar la lógica de cálculo ni persistencia.
 */
export const SELSA_S_CONFIG = {
  estado: "[verificar ítems Gil Vidal y Riera Ángeles, 2022]",
  totalItems: 15,
  escalaMin: 1,
  escalaMax: 7,
  subescalas: ["social", "familiar", "romantica"] as const,
} as const;

export const SELSA_S_LIKERT_LABELS: ReadonlyArray<{
  valor: number;
  etiqueta: string;
}> = [
  { valor: 1, etiqueta: "1 · Totalmente en desacuerdo" },
  { valor: 2, etiqueta: "2 · En desacuerdo" },
  { valor: 3, etiqueta: "3 · Algo en desacuerdo" },
  { valor: 4, etiqueta: "4 · Ni de acuerdo ni en desacuerdo" },
  { valor: 5, etiqueta: "5 · Algo de acuerdo" },
  { valor: 6, etiqueta: "6 · De acuerdo" },
  { valor: 7, etiqueta: "7 · Totalmente de acuerdo" },
];

export const SELSA_S_ITEMS: readonly SelsaItemConfig[] = [
  // Subescala Social (5 ítems: 1..5)
  {
    numero_item: 1,
    subescala: "social",
    texto: "[verificar ítem 1 — Social] Siento que formo parte de un grupo de amistades con quienes puedo contar.",
  },
  {
    numero_item: 2,
    subescala: "social",
    texto: "[verificar ítem 2 — Social] Tengo compañeros o amigos con quienes puedo compartir mis ideas y proyectos.",
  },
  {
    numero_item: 3,
    subescala: "social",
    texto: "[verificar ítem 3 — Social] Puedo acudir a mis amistades cuando necesito conversar o pedir ayuda.",
  },
  {
    numero_item: 4,
    subescala: "social",
    texto: "[verificar ítem 4 — Social] Siento cercanía y comprensión en mis relaciones con pares.",
  },
  {
    numero_item: 5,
    subescala: "social",
    texto: "[verificar ítem 5 — Social] Me siento acompañado(a) en mi vida social universitaria.",
  },
  // Subescala Familiar (5 ítems: 6..10)
  {
    numero_item: 6,
    subescala: "familiar",
    texto: "[verificar ítem 6 — Familiar] Me siento cercano(a) a mi familia en el día a día.",
  },
  {
    numero_item: 7,
    subescala: "familiar",
    texto: "[verificar ítem 7 — Familiar] Siento que mi familia me apoya y comprende lo que hago.",
  },
  {
    numero_item: 8,
    subescala: "familiar",
    texto: "[verificar ítem 8 — Familiar] Siento que pertenezco y soy escuchado(a) dentro de mi entorno familiar.",
  },
  {
    numero_item: 9,
    subescala: "familiar",
    texto: "[verificar ítem 9 — Familiar] Puedo hablar con confianza con algún miembro de mi familia.",
  },
  {
    numero_item: 10,
    subescala: "familiar",
    texto: "[verificar ítem 10 — Familiar] Percibo calidez y respaldo afectivo en mi familia.",
  },
  // Subescala Romántica (5 ítems: 11..15)
  {
    numero_item: 11,
    subescala: "romantica",
    texto: "[verificar ítem 11 — Romántica] Siento satisfacción respecto a mi vida afectiva o de pareja.",
  },
  {
    numero_item: 12,
    subescala: "romantica",
    texto: "[verificar ítem 12 — Romántica] Tengo o siento tranquilidad respecto a compartir afecto con alguien especial.",
  },
  {
    numero_item: 13,
    subescala: "romantica",
    texto: "[verificar ítem 13 — Romántica] Me siento comprendido(a) en el plano afectivo-romántico.",
  },
  {
    numero_item: 14,
    subescala: "romantica",
    texto: "[verificar ítem 14 — Romántica] Siento que mis necesidades de cercanía romántica están atendidas.",
  },
  {
    numero_item: 15,
    subescala: "romantica",
    texto: "[verificar ítem 15 — Romántica] Me siento acompañado(a) en el aspecto afectivo de mi vida.",
  },
] as const;

export const IDIOMAS_SOPORTADOS = [
  { codigo: "es", etiqueta: "ES", nombre: "Español" },
  { codigo: "en", etiqueta: "EN", nombre: "English" },
  { codigo: "qu", etiqueta: "QU", nombre: "Runasimi [verificar glosario]" },
] as const;
