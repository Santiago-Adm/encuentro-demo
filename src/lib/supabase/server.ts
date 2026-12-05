import { getSupabasePublicEnv, getSupabaseServiceRoleEnv } from "./env";

export interface SupabaseAuthTokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
  user: {
    id: string;
    email?: string;
  };
}

export interface SupabaseAuthUser {
  id: string;
  email?: string;
}

interface SupabaseErrorBody {
  msg?: string;
  message?: string;
  error_description?: string;
  error?: string;
  code?: string;
}

async function parseJsonSafe<T>(response: Response): Promise<T | null> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as T;
  } catch {
    return null;
  }
}

function extractErrorMessage(body: SupabaseErrorBody | null, fallback: string) {
  return (
    body?.msg ||
    body?.message ||
    body?.error_description ||
    body?.error ||
    fallback
  );
}

export async function supabaseUserRest<T>(
  path: string,
  accessToken: string,
  init: RequestInit = {}
): Promise<{ data: T | null; error: string | null; status: number }> {
  const { url, anonKey } = getSupabasePublicEnv();
  const headers = new Headers(init.headers);
  headers.set("apikey", anonKey);
  headers.set("Authorization", `Bearer ${accessToken}`);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    const errBody = await parseJsonSafe<SupabaseErrorBody>(response);
    return {
      data: null,
      error: extractErrorMessage(errBody, "Error al consultar la base de datos."),
      status: response.status,
    };
  }

  const data = await parseJsonSafe<T>(response);
  return { data, error: null, status: response.status };
}

export async function supabaseAdminRest<T>(
  path: string,
  init: RequestInit = {}
): Promise<{ data: T | null; error: string | null; status: number }> {
  const { url, serviceRoleKey } = getSupabaseServiceRoleEnv();
  const headers = new Headers(init.headers);
  headers.set("apikey", serviceRoleKey);
  headers.set("Authorization", `Bearer ${serviceRoleKey}`);
  if (!headers.has("Content-Type") && init.body) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${url}/rest/v1/${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    const errBody = await parseJsonSafe<SupabaseErrorBody>(response);
    return {
      data: null,
      error: extractErrorMessage(errBody, "Error en operación de servidor."),
      status: response.status,
    };
  }

  const data = await parseJsonSafe<T>(response);
  return { data, error: null, status: response.status };
}

export async function createAuthUserAdmin(
  email: string,
  password: string
): Promise<{ user: SupabaseAuthUser | null; error: string | null; status: number }> {
  const { url, serviceRoleKey } = getSupabaseServiceRoleEnv();
  const response = await fetch(`${url}/auth/v1/admin/users`, {
    method: "POST",
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      email,
      password,
      email_confirm: true,
    }),
    cache: "no-store",
  });

  if (!response.ok) {
    const errBody = await parseJsonSafe<SupabaseErrorBody>(response);
    return {
      user: null,
      error: extractErrorMessage(errBody, "No se pudo crear la cuenta."),
      status: response.status,
    };
  }

  const user = await parseJsonSafe<SupabaseAuthUser>(response);
  return { user, error: null, status: response.status };
}

export async function deleteAuthUserAdmin(authUserId: string): Promise<void> {
  const { url, serviceRoleKey } = getSupabaseServiceRoleEnv();
  await fetch(`${url}/auth/v1/admin/users/${encodeURIComponent(authUserId)}`, {
    method: "DELETE",
    headers: {
      apikey: serviceRoleKey,
      Authorization: `Bearer ${serviceRoleKey}`,
    },
    cache: "no-store",
  });
}

export async function signInWithPassword(
  email: string,
  password: string
): Promise<{
  session: SupabaseAuthTokenResponse | null;
  error: string | null;
  status: number;
}> {
  const { url, anonKey } = getSupabasePublicEnv();
  const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: {
      apikey: anonKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ email, password }),
    cache: "no-store",
  });

  if (!response.ok) {
    const errBody = await parseJsonSafe<SupabaseErrorBody>(response);
    return {
      session: null,
      error: extractErrorMessage(errBody, "Correo o contraseña incorrectos."),
      status: response.status,
    };
  }

  const session = await parseJsonSafe<SupabaseAuthTokenResponse>(response);
  return { session, error: null, status: response.status };
}

export async function getAuthUserFromToken(
  accessToken: string
): Promise<SupabaseAuthUser | null> {
  const { url, anonKey } = getSupabasePublicEnv();
  const response = await fetch(`${url}/auth/v1/user`, {
    method: "GET",
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    return null;
  }

  return parseJsonSafe<SupabaseAuthUser>(response);
}

export async function signOutToken(accessToken: string): Promise<void> {
  const { url, anonKey } = getSupabasePublicEnv();
  await fetch(`${url}/auth/v1/logout`, {
    method: "POST",
    headers: {
      apikey: anonKey,
      Authorization: `Bearer ${accessToken}`,
    },
    cache: "no-store",
  }).catch(() => undefined);
}
