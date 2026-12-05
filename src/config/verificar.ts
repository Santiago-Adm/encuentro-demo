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

export const LUGARES_CAMPUS: readonly string[] = [
  "[verificar lista cerrada de lugares del campus]",
] as const;

export const SELSA_S_CONFIG = {
  estado: "[verificar ítems Gil Vidal y Riera Ángeles, 2022]",
  totalItems: 15,
  escalaMin: 1,
  escalaMax: 7,
  subescalas: ["Social", "Familiar", "Romántica"] as const,
} as const;

export const IDIOMAS_SOPORTADOS = [
  { codigo: "es", etiqueta: "ES", nombre: "Español" },
  { codigo: "en", etiqueta: "EN", nombre: "English" },
  { codigo: "qu", etiqueta: "QU", nombre: "Runasimi [verificar glosario]" },
] as const;
