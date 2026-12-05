export type ScreenId =
  | "SCR-01"
  | "SCR-02"
  | "SCR-03"
  | "SCR-04"
  | "SCR-05"
  | "SCR-06"
  | "SCR-07"
  | "SCR-08";

export type UserRole = "visitante" | "estudiante" | "investigador";

export interface AppRouteDefinition {
  id: ScreenId;
  path: string;
  label: string;
  access: "publico" | "protegido";
  roles: UserRole[];
}

export const APP_ROUTES: Record<ScreenId, AppRouteDefinition> = {
  "SCR-01": {
    id: "SCR-01",
    path: "/",
    label: "Inicio y acceso",
    access: "publico",
    roles: ["visitante", "estudiante", "investigador"],
  },
  "SCR-02": {
    id: "SCR-02",
    path: "/perfil",
    label: "Perfil de intereses",
    access: "protegido",
    roles: ["estudiante"],
  },
  "SCR-03": {
    id: "SCR-03",
    path: "/emparejamientos",
    label: "Emparejamientos",
    access: "protegido",
    roles: ["estudiante"],
  },
  "SCR-04": {
    id: "SCR-04",
    path: "/retos",
    label: "Retos de 90 minutos",
    access: "protegido",
    roles: ["estudiante"],
  },
  "SCR-05": {
    id: "SCR-05",
    path: "/bitacora",
    label: "Bitácora y preguntas",
    access: "protegido",
    roles: ["estudiante"],
  },
  "SCR-06": {
    id: "SCR-06",
    path: "/estrellas",
    label: "Estrellas y SELSA-S",
    access: "protegido",
    roles: ["estudiante"],
  },
  "SCR-07": {
    id: "SCR-07",
    path: "/cuenta",
    label: "Cuenta y privacidad",
    access: "protegido",
    roles: ["estudiante"],
  },
  "SCR-08": {
    id: "SCR-08",
    path: "/investigador",
    label: "Panel del investigador",
    access: "protegido",
    roles: ["investigador"],
  },
};

export const STUDENT_NAV_ROUTES: AppRouteDefinition[] = [
  APP_ROUTES["SCR-02"],
  APP_ROUTES["SCR-03"],
  APP_ROUTES["SCR-04"],
  APP_ROUTES["SCR-05"],
  APP_ROUTES["SCR-06"],
  APP_ROUTES["SCR-07"],
];
