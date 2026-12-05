import { getSupabasePublicEnv, getSupabaseServiceRoleEnv } from "@/lib/supabase/env";
import { STORAGE_BUCKETS } from "@/types/database";

const ALLOWED_MIME_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB (coincide con 0002_storage_bucket.sql)

export async function uploadRegistroImage(params: {
  accessToken: string;
  usuarioId: string;
  retoId: string;
  file: File;
}): Promise<{ objectPath: string | null; error: string | null }> {
  const { accessToken, usuarioId, retoId, file } = params;

  const ext = ALLOWED_MIME_TYPES[file.type];
  if (!ext) {
    return {
      objectPath: null,
      error: "Solo se permiten imágenes en formato JPG, PNG o WebP.",
    };
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return {
      objectPath: null,
      error: "La imagen supera el tamaño máximo permitido de 5 MB.",
    };
  }

  const { url, anonKey } = getSupabasePublicEnv();
  const objectPath = `${usuarioId}/${retoId}/${Date.now()}.${ext}`;
  const buffer = await file.arrayBuffer();

  const response = await fetch(
    `${url}/storage/v1/object/${STORAGE_BUCKETS.REGISTROS_IMAGENES}/${objectPath}`,
    {
      method: "POST",
      headers: {
        apikey: anonKey,
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": file.type,
        "x-upsert": "false",
      },
      body: buffer,
      cache: "no-store",
    }
  );

  if (!response.ok) {
    return {
      objectPath: null,
      error:
        "No pudimos subir la imagen en este momento. Puedes publicar tu relato solo con texto o intentar nuevamente.",
    };
  }

  return { objectPath, error: null };
}

export async function createSignedRegistroImageUrl(
  objectPath: string
): Promise<string | null> {
  if (!objectPath) return null;
  if (objectPath.startsWith("http://") || objectPath.startsWith("https://")) {
    return objectPath;
  }

  const { url, serviceRoleKey } = getSupabaseServiceRoleEnv();

  const response = await fetch(
    `${url}/storage/v1/object/sign/${STORAGE_BUCKETS.REGISTROS_IMAGENES}/${objectPath}`,
    {
      method: "POST",
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ expiresIn: 3600 }),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    return null;
  }

  const data = (await response.json().catch(() => null)) as {
    signedURL?: string;
    signedUrl?: string;
  } | null;

  const relative = data?.signedURL || data?.signedUrl;
  if (!relative) return null;

  return relative.startsWith("http")
    ? relative
    : `${url}/storage/v1${relative.startsWith("/") ? relative : `/${relative}`}`;
}
