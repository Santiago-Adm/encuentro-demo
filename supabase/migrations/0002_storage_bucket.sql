-- ============================================================================
-- encuentros-demo — Migración 0002: Bucket de Storage para imágenes de registros (RF09)
-- Fuente de verdad: .orquestador/DOC-5-Backend.md (§5.5)
-- ============================================================================

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'registros-imagenes',
  'registros-imagenes',
  false,
  5242880, -- 5 MB máximo por imagen
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Políticas RLS sobre storage.objects para el bucket 'registros-imagenes'
-- Convención de ruta: <usuario_id>/<reto_id>/<archivo>

DROP POLICY IF EXISTS registros_img_select_autorizado ON storage.objects;
CREATE POLICY registros_img_select_autorizado ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'registros-imagenes'
    AND (
      public.is_investigador()
      OR (
        public.is_estudiante()
        AND (
          (storage.foldername(name))[1] = public.current_usuario_id()::text
          OR EXISTS (
            SELECT 1
            FROM public.registros reg
            WHERE reg.imagen_url_opcional = name
              AND (
                reg.visibilidad = 'comunidad'
                OR reg.autor_a_id = public.current_usuario_id()
                OR reg.autor_b_id = public.current_usuario_id()
              )
          )
        )
      )
    )
  );

DROP POLICY IF EXISTS registros_img_insert_estudiante ON storage.objects;
CREATE POLICY registros_img_insert_estudiante ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (
    bucket_id = 'registros-imagenes'
    AND public.is_estudiante()
    AND (storage.foldername(name))[1] = public.current_usuario_id()::text
  );

DROP POLICY IF EXISTS registros_img_update_propio ON storage.objects;
CREATE POLICY registros_img_update_propio ON storage.objects
  FOR UPDATE TO authenticated
  USING (
    bucket_id = 'registros-imagenes'
    AND public.is_estudiante()
    AND (storage.foldername(name))[1] = public.current_usuario_id()::text
  )
  WITH CHECK (
    bucket_id = 'registros-imagenes'
    AND public.is_estudiante()
    AND (storage.foldername(name))[1] = public.current_usuario_id()::text
  );

DROP POLICY IF EXISTS registros_img_delete_propio ON storage.objects;
CREATE POLICY registros_img_delete_propio ON storage.objects
  FOR DELETE TO authenticated
  USING (
    bucket_id = 'registros-imagenes'
    AND public.is_estudiante()
    AND (storage.foldername(name))[1] = public.current_usuario_id()::text
  );
