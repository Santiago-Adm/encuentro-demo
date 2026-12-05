/**
 * Tipos TypeScript del esquema PostgreSQL de encuentros-demo (9 entidades).
 * Fuente de verdad: .orquestador/DOC-5-Backend.md §5.1
 */

export type RolUsuario = "estudiante" | "investigador";
export type IdiomaApp = "es" | "en" | "qu";
export type EstadoCuenta = "activo" | "anonimizado";
export type OrigenEmparejamiento = "IA" | "reglas";
export type EstadoEmparejamiento = "propuesto" | "aceptado" | "rechazado";
export type EstadoReto = "propuesto" | "agendado" | "completado" | "cancelado";
export type VisibilidadRegistro = "solo_autores" | "comunidad";
export type AccionEstrella =
  | "aceptar_emparejamiento"
  | "completar_reto"
  | "publicar_registro"
  | "hacer_pregunta"
  | "responder_pregunta";
export type MomentoMedicion = "pre" | "post";
export type SubescalaSelsa = "social" | "familiar" | "romantica";

export interface UsuarioRow {
  id: string;
  auth_user_id: string | null;
  codigo_participante: string;
  rol: RolUsuario;
  idioma: IdiomaApp;
  fecha_consentimiento: string;
  version_consentimiento: string;
  estado_cuenta: EstadoCuenta;
  creado_en: string;
}

export interface PerfilRow {
  id: string;
  usuario_id: string;
  sabe_texto: string;
  gusta_texto: string;
  aprender_texto: string;
  ciclo: string;
  procedencia: string;
  sexo_opcional: string | null;
  actualizado_en: string;
}

export interface EmparejamientoRow {
  id: string;
  estudiante_a_id: string;
  estudiante_b_id: string;
  motivo: string;
  complementariedad: number;
  origen: OrigenEmparejamiento;
  estado: EstadoEmparejamiento;
  aceptado_a: boolean;
  aceptado_b: boolean;
  creado_en: string;
  actualizado_en: string;
}

export interface RetoRow {
  id: string;
  emparejamiento_id: string;
  lugar_campus: string;
  fecha_hora_inicio: string;
  duracion_minutos: 90;
  estado: EstadoReto;
  confirmado_a: boolean;
  confirmado_b: boolean;
  creado_en: string;
}

export interface RegistroRow {
  id: string;
  reto_id: string;
  autor_a_id: string;
  autor_b_id: string;
  texto_como: string;
  imagen_url_opcional: string | null;
  visibilidad: VisibilidadRegistro;
  creado_en: string;
}

export interface PreguntaRow {
  id: string;
  registro_id: string;
  autor_pregunta_id: string;
  texto_pregunta: string;
  texto_respuesta: string | null;
  respondido_por_id: string | null;
  creado_en: string;
  respondido_en: string | null;
}

export interface EstrellaRow {
  id: string;
  usuario_id: string;
  accion: AccionEstrella;
  cantidad: 1 | 2 | 3;
  referencia_id: string;
  creado_en: string;
}

export interface RespuestaCuestionarioRow {
  id: string;
  usuario_id: string;
  momento: MomentoMedicion;
  numero_item: number;
  subescala: SubescalaSelsa;
  valor_likert: number;
  respondido_en: string;
}

export interface VentanaMedicionRow {
  id: string;
  momento: MomentoMedicion;
  abierta: boolean;
  fecha_apertura: string | null;
  fecha_cierre: string | null;
  actualizado_por_id: string | null;
}

export const STORAGE_BUCKETS = {
  REGISTROS_IMAGENES: "registros-imagenes",
} as const;
