-- ============================================================================
-- encuentros-demo — Script de verificación objetiva de TAREA-002
-- Ejecutar en el SQL Editor de Supabase tras aplicar 0001 y 0002.
-- Verifica:
--   1) Existencia de las 9 tablas con RLS activo.
--   2) Existencia del bucket privado 'registros-imagenes'.
--   3) Denegación efectiva cuando un usuario con rol 'estudiante' intenta
--      modificar recursos exclusivos de 'investigador' (ventanas_medicion)
--      o escribir directamente en 'estrellas'.
-- ============================================================================

-- 1) Verificar que las 9 tablas existen y tienen RLS habilitado
SELECT
  tablename,
  rowsecurity AS rls_activo
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'usuarios',
    'perfiles',
    'emparejamientos',
    'retos',
    'registros',
    'preguntas',
    'estrellas',
    'respuestas_cuestionario',
    'ventanas_medicion'
  )
ORDER BY tablename;

-- 2) Verificar bucket de Storage
SELECT id, name, public, file_size_limit, allowed_mime_types
FROM storage.buckets
WHERE id = 'registros-imagenes';

-- 3) Prueba transaccional de denegación RBAC/RLS (se revierte con ROLLBACK)
BEGIN;

-- Crear un usuario temporal de prueba en auth.users y public.usuarios con rol 'estudiante'
INSERT INTO auth.users (id, aud, role, email)
VALUES (
  '00000000-0000-0000-0000-00000000e571',
  'authenticated',
  'authenticated',
  'test-rls-estudiante@example.invalid'
)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.usuarios (
  id,
  auth_user_id,
  codigo_participante,
  rol,
  idioma,
  fecha_consentimiento,
  version_consentimiento,
  estado_cuenta
)
VALUES (
  '00000000-0000-0000-0000-00000000a571',
  '00000000-0000-0000-0000-00000000e571',
  'TEST-RLS-001',
  'estudiante',
  'es',
  now(),
  'v0-test',
  'activo'
)
ON CONFLICT (codigo_participante) DO NOTHING;

-- Suplantar sesión autenticada de ese estudiante
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-00000000e571', true);

-- Intento A: estudiante intenta abrir ventana 'pre' (recurso exclusivo de investigador)
-- Resultado esperado: 0 filas actualizadas (denegado por RLS).
DO $$
DECLARE
  filas_afectadas integer;
BEGIN
  UPDATE public.ventanas_medicion
  SET abierta = true
  WHERE momento = 'pre';

  GET DIAGNOSTICS filas_afectadas = ROW_COUNT;

  IF filas_afectadas <> 0 THEN
    RAISE EXCEPTION 'FALLO RLS: un estudiante pudo modificar ventanas_medicion (% filas)', filas_afectadas;
  END IF;

  RAISE NOTICE 'OK RLS [A]: estudiante bloqueado al intentar modificar ventanas_medicion (0 filas afectadas).';
END $$;

-- Intento B: estudiante intenta acreditarse estrellas directamente
-- Resultado esperado: error de violación de política RLS (insufficient_privilege).
DO $$
BEGIN
  BEGIN
    INSERT INTO public.estrellas (usuario_id, accion, cantidad, referencia_id)
    VALUES (
      '00000000-0000-0000-0000-00000000a571',
      'completar_reto',
      3,
      gen_random_uuid()
    );
    RAISE EXCEPTION 'FALLO RLS: un estudiante pudo insertar directamente en estrellas';
  EXCEPTION
    WHEN insufficient_privilege THEN
      RAISE NOTICE 'OK RLS [B]: estudiante bloqueado al intentar insertar directamente en estrellas.';
  END;
END $$;

ROLLBACK;
