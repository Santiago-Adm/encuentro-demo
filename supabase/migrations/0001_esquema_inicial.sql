-- ============================================================================
-- encuentros-demo — Migración 0001: Esquema PostgreSQL (9 entidades) + RLS
-- Fuente de verdad: .orquestador/DOC-5-Backend.md (§5.1 a §5.5)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- ----------------------------------------------------------------------------
-- 1. ENTIDADES (9 tablas del modelo mínimo)
-- ----------------------------------------------------------------------------

-- 1.1 Usuario
-- Nota RF16 / RN-07: auth_user_id es nullable (ON DELETE SET NULL) para poder
-- eliminar la cuenta de auth.users al solicitar baja y conservar los
-- indicadores cuantitativos de forma anonimizada (estado_cuenta = 'anonimizado').
CREATE TABLE IF NOT EXISTS public.usuarios (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  auth_user_id uuid UNIQUE REFERENCES auth.users(id) ON DELETE SET NULL,
  codigo_participante text NOT NULL UNIQUE,
  rol text NOT NULL CHECK (rol IN ('estudiante', 'investigador')),
  idioma text NOT NULL DEFAULT 'es' CHECK (idioma IN ('es', 'en', 'qu')),
  fecha_consentimiento timestamptz NOT NULL,
  version_consentimiento text NOT NULL,
  estado_cuenta text NOT NULL DEFAULT 'activo' CHECK (estado_cuenta IN ('activo', 'anonimizado')),
  creado_en timestamptz NOT NULL DEFAULT now()
);

-- 1.2 Perfil
CREATE TABLE IF NOT EXISTS public.perfiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL UNIQUE REFERENCES public.usuarios(id) ON DELETE CASCADE,
  sabe_texto text NOT NULL,
  gusta_texto text NOT NULL,
  aprender_texto text NOT NULL,
  ciclo text NOT NULL,
  procedencia text NOT NULL,
  sexo_opcional text,
  actualizado_en timestamptz NOT NULL DEFAULT now()
);

-- 1.3 Emparejamiento
CREATE TABLE IF NOT EXISTS public.emparejamientos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  estudiante_a_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE RESTRICT,
  estudiante_b_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE RESTRICT,
  motivo text NOT NULL,
  complementariedad numeric(4, 3) NOT NULL CHECK (complementariedad >= 0 AND complementariedad <= 1),
  origen text NOT NULL CHECK (origen IN ('IA', 'reglas')),
  estado text NOT NULL DEFAULT 'propuesto' CHECK (estado IN ('propuesto', 'aceptado', 'rechazado')),
  aceptado_a boolean NOT NULL DEFAULT false,
  aceptado_b boolean NOT NULL DEFAULT false,
  creado_en timestamptz NOT NULL DEFAULT now(),
  actualizado_en timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_emparejamiento_distintos CHECK (estudiante_a_id <> estudiante_b_id)
);

-- Impide duplicar exactamente la misma pareja en cualquier orden (P4)
CREATE UNIQUE INDEX IF NOT EXISTS idx_emparejamientos_pareja_unica
  ON public.emparejamientos (
    LEAST(estudiante_a_id, estudiante_b_id),
    GREATEST(estudiante_a_id, estudiante_b_id)
  );

-- 1.4 Reto (90 minutos fijos dentro de 08:00–20:00 hora local America/Lima)
CREATE TABLE IF NOT EXISTS public.retos (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  emparejamiento_id uuid NOT NULL REFERENCES public.emparejamientos(id) ON DELETE RESTRICT,
  lugar_campus text NOT NULL,
  fecha_hora_inicio timestamptz NOT NULL,
  duracion_minutos integer NOT NULL DEFAULT 90 CHECK (duracion_minutos = 90),
  estado text NOT NULL DEFAULT 'propuesto' CHECK (estado IN ('propuesto', 'agendado', 'completado', 'cancelado')),
  confirmado_a boolean NOT NULL DEFAULT false,
  confirmado_b boolean NOT NULL DEFAULT false,
  creado_en timestamptz NOT NULL DEFAULT now(),
  -- RN-04 / RNT-04: ventana de 90 min íntegramente entre 08:00 y 20:00 (inicio entre 08:00 y 18:30)
  CONSTRAINT chk_reto_horario_saludable CHECK (
    (fecha_hora_inicio AT TIME ZONE 'America/Lima')::time >= TIME '08:00:00'
    AND (fecha_hora_inicio AT TIME ZONE 'America/Lima')::time <= TIME '18:30:00'
  )
);

CREATE INDEX IF NOT EXISTS idx_retos_emparejamiento_id
  ON public.retos (emparejamiento_id);

-- 1.5 Registro compartido del proceso
CREATE TABLE IF NOT EXISTS public.registros (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  reto_id uuid NOT NULL REFERENCES public.retos(id) ON DELETE RESTRICT,
  autor_a_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE RESTRICT,
  autor_b_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE RESTRICT,
  texto_como text NOT NULL CHECK (length(trim(texto_como)) > 0),
  imagen_url_opcional text,
  visibilidad text NOT NULL DEFAULT 'comunidad' CHECK (visibilidad IN ('solo_autores', 'comunidad')),
  creado_en timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT chk_registro_autores_distintos CHECK (autor_a_id <> autor_b_id)
);

CREATE INDEX IF NOT EXISTS idx_registros_reto_id ON public.registros (reto_id);
CREATE INDEX IF NOT EXISTS idx_registros_visibilidad ON public.registros (visibilidad);

-- 1.6 Pregunta del cómo
CREATE TABLE IF NOT EXISTS public.preguntas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registro_id uuid NOT NULL REFERENCES public.registros(id) ON DELETE RESTRICT,
  autor_pregunta_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE RESTRICT,
  texto_pregunta text NOT NULL CHECK (length(trim(texto_pregunta)) > 0),
  texto_respuesta text,
  respondido_por_id uuid REFERENCES public.usuarios(id) ON DELETE RESTRICT,
  creado_en timestamptz NOT NULL DEFAULT now(),
  respondido_en timestamptz
);

CREATE INDEX IF NOT EXISTS idx_preguntas_registro_id ON public.preguntas (registro_id);

-- 1.7 Estrella (inmutable, otorgada solo por servidor según tabla RF11)
CREATE TABLE IF NOT EXISTS public.estrellas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE RESTRICT,
  accion text NOT NULL CHECK (
    accion IN (
      'aceptar_emparejamiento',
      'completar_reto',
      'publicar_registro',
      'hacer_pregunta',
      'responder_pregunta'
    )
  ),
  cantidad integer NOT NULL CHECK (cantidad IN (1, 2, 3)),
  referencia_id uuid NOT NULL,
  creado_en timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_estrella_evento UNIQUE (usuario_id, accion, referencia_id)
);

CREATE INDEX IF NOT EXISTS idx_estrellas_usuario_id ON public.estrellas (usuario_id);

-- 1.8 Respuesta_cuestionario (SELSA-S: 15 ítems, Likert 1–7, pre/post)
CREATE TABLE IF NOT EXISTS public.respuestas_cuestionario (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  usuario_id uuid NOT NULL REFERENCES public.usuarios(id) ON DELETE RESTRICT,
  momento text NOT NULL CHECK (momento IN ('pre', 'post')),
  numero_item integer NOT NULL CHECK (numero_item BETWEEN 1 AND 15),
  subescala text NOT NULL CHECK (subescala IN ('social', 'familiar', 'romantica')),
  valor_likert integer NOT NULL CHECK (valor_likert BETWEEN 1 AND 7),
  respondido_en timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_respuesta_item UNIQUE (usuario_id, momento, numero_item)
);

CREATE INDEX IF NOT EXISTS idx_respuestas_usuario_momento
  ON public.respuestas_cuestionario (usuario_id, momento);

-- 1.9 Ventana_medicion (control temporal pre y post)
CREATE TABLE IF NOT EXISTS public.ventanas_medicion (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  momento text NOT NULL UNIQUE CHECK (momento IN ('pre', 'post')),
  abierta boolean NOT NULL DEFAULT false,
  fecha_apertura timestamptz,
  fecha_cierre timestamptz,
  actualizado_por_id uuid REFERENCES public.usuarios(id) ON DELETE SET NULL
);

-- Semilla inicial de ventanas de medición (cerradas por defecto)
INSERT INTO public.ventanas_medicion (momento, abierta)
VALUES ('pre', false), ('post', false)
ON CONFLICT (momento) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. FUNCIONES AUXILIARES DE AUTORIZACIÓN (RBAC sin recursión RLS)
-- ----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.current_usuario_id()
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id
  FROM public.usuarios
  WHERE auth_user_id = auth.uid()
    AND estado_cuenta = 'activo'
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.current_usuario_rol()
RETURNS text
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT rol
  FROM public.usuarios
  WHERE auth_user_id = auth.uid()
    AND estado_cuenta = 'activo'
  LIMIT 1;
$$;

CREATE OR REPLACE FUNCTION public.is_investigador()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_usuario_rol() = 'investigador', false);
$$;

CREATE OR REPLACE FUNCTION public.is_estudiante()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT COALESCE(public.current_usuario_rol() = 'estudiante', false);
$$;

REVOKE ALL ON FUNCTION public.current_usuario_id() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.current_usuario_rol() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_investigador() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_estudiante() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.current_usuario_id() TO authenticated;
GRANT EXECUTE ON FUNCTION public.current_usuario_rol() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_investigador() TO authenticated;
GRANT EXECUTE ON FUNCTION public.is_estudiante() TO authenticated;

-- ----------------------------------------------------------------------------
-- 3. ACTIVACIÓN DE ROW LEVEL SECURITY (RLS) EN LAS 9 TABLAS
-- ----------------------------------------------------------------------------

ALTER TABLE public.usuarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.perfiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.emparejamientos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.retos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.registros ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.preguntas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.estrellas ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.respuestas_cuestionario ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ventanas_medicion ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- 4. POLÍTICAS RLS POR ENTIDAD Y ROL (DOC-5-Backend §5.4)
-- ----------------------------------------------------------------------------

-- 4.1 USUARIOS
DROP POLICY IF EXISTS usuarios_select_propio ON public.usuarios;
CREATE POLICY usuarios_select_propio ON public.usuarios
  FOR SELECT TO authenticated
  USING (auth_user_id = auth.uid());

DROP POLICY IF EXISTS usuarios_select_investigador ON public.usuarios;
CREATE POLICY usuarios_select_investigador ON public.usuarios
  FOR SELECT TO authenticated
  USING (public.is_investigador());

DROP POLICY IF EXISTS usuarios_update_propio ON public.usuarios;
CREATE POLICY usuarios_update_propio ON public.usuarios
  FOR UPDATE TO authenticated
  USING (auth_user_id = auth.uid() AND estado_cuenta = 'activo')
  WITH CHECK (
    auth_user_id = auth.uid()
    AND rol = public.current_usuario_rol()
  );

-- 4.2 PERFILES (estudiante propio; investigador NO accede directamente — §5.4)
DROP POLICY IF EXISTS perfiles_select_propio ON public.perfiles;
CREATE POLICY perfiles_select_propio ON public.perfiles
  FOR SELECT TO authenticated
  USING (public.is_estudiante() AND usuario_id = public.current_usuario_id());

DROP POLICY IF EXISTS perfiles_insert_propio ON public.perfiles;
CREATE POLICY perfiles_insert_propio ON public.perfiles
  FOR INSERT TO authenticated
  WITH CHECK (public.is_estudiante() AND usuario_id = public.current_usuario_id());

DROP POLICY IF EXISTS perfiles_update_propio ON public.perfiles;
CREATE POLICY perfiles_update_propio ON public.perfiles
  FOR UPDATE TO authenticated
  USING (public.is_estudiante() AND usuario_id = public.current_usuario_id())
  WITH CHECK (public.is_estudiante() AND usuario_id = public.current_usuario_id());

-- 4.3 EMPAREJAMIENTOS (creación solo servidor; lectura propios o investigador P6)
DROP POLICY IF EXISTS emparejamientos_select_propios ON public.emparejamientos;
CREATE POLICY emparejamientos_select_propios ON public.emparejamientos
  FOR SELECT TO authenticated
  USING (
    public.is_estudiante()
    AND (
      estudiante_a_id = public.current_usuario_id()
      OR estudiante_b_id = public.current_usuario_id()
    )
  );

DROP POLICY IF EXISTS emparejamientos_select_investigador ON public.emparejamientos;
CREATE POLICY emparejamientos_select_investigador ON public.emparejamientos
  FOR SELECT TO authenticated
  USING (public.is_investigador());

DROP POLICY IF EXISTS emparejamientos_update_propios ON public.emparejamientos;
CREATE POLICY emparejamientos_update_propios ON public.emparejamientos
  FOR UPDATE TO authenticated
  USING (
    public.is_estudiante()
    AND (
      estudiante_a_id = public.current_usuario_id()
      OR estudiante_b_id = public.current_usuario_id()
    )
  )
  WITH CHECK (
    public.is_estudiante()
    AND (
      estudiante_a_id = public.current_usuario_id()
      OR estudiante_b_id = public.current_usuario_id()
    )
  );

-- 4.4 RETOS (solo sobre emparejamientos aceptados de la pareja; lectura investigador)
DROP POLICY IF EXISTS retos_select_propios ON public.retos;
CREATE POLICY retos_select_propios ON public.retos
  FOR SELECT TO authenticated
  USING (
    public.is_estudiante()
    AND EXISTS (
      SELECT 1 FROM public.emparejamientos e
      WHERE e.id = retos.emparejamiento_id
        AND (
          e.estudiante_a_id = public.current_usuario_id()
          OR e.estudiante_b_id = public.current_usuario_id()
        )
    )
  );

DROP POLICY IF EXISTS retos_select_investigador ON public.retos;
CREATE POLICY retos_select_investigador ON public.retos
  FOR SELECT TO authenticated
  USING (public.is_investigador());

DROP POLICY IF EXISTS retos_insert_propios ON public.retos;
CREATE POLICY retos_insert_propios ON public.retos
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_estudiante()
    AND EXISTS (
      SELECT 1 FROM public.emparejamientos e
      WHERE e.id = retos.emparejamiento_id
        AND e.estado = 'aceptado'
        AND (
          e.estudiante_a_id = public.current_usuario_id()
          OR e.estudiante_b_id = public.current_usuario_id()
        )
    )
  );

DROP POLICY IF EXISTS retos_update_propios ON public.retos;
CREATE POLICY retos_update_propios ON public.retos
  FOR UPDATE TO authenticated
  USING (
    public.is_estudiante()
    AND EXISTS (
      SELECT 1 FROM public.emparejamientos e
      WHERE e.id = retos.emparejamiento_id
        AND (
          e.estudiante_a_id = public.current_usuario_id()
          OR e.estudiante_b_id = public.current_usuario_id()
        )
    )
  )
  WITH CHECK (
    public.is_estudiante()
    AND EXISTS (
      SELECT 1 FROM public.emparejamientos e
      WHERE e.id = retos.emparejamiento_id
        AND (
          e.estudiante_a_id = public.current_usuario_id()
          OR e.estudiante_b_id = public.current_usuario_id()
        )
    )
  );

-- 4.5 REGISTROS (autores siempre; comunidad si visibilidad = 'comunidad'; investigador indicadores)
DROP POLICY IF EXISTS registros_select_estudiante ON public.registros;
CREATE POLICY registros_select_estudiante ON public.registros
  FOR SELECT TO authenticated
  USING (
    public.is_estudiante()
    AND (
      visibilidad = 'comunidad'
      OR autor_a_id = public.current_usuario_id()
      OR autor_b_id = public.current_usuario_id()
    )
  );

DROP POLICY IF EXISTS registros_select_investigador ON public.registros;
CREATE POLICY registros_select_investigador ON public.registros
  FOR SELECT TO authenticated
  USING (public.is_investigador());

DROP POLICY IF EXISTS registros_insert_autores ON public.registros;
CREATE POLICY registros_insert_autores ON public.registros
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_estudiante()
    AND (
      autor_a_id = public.current_usuario_id()
      OR autor_b_id = public.current_usuario_id()
    )
    AND EXISTS (
      SELECT 1 FROM public.retos r
      WHERE r.id = registros.reto_id
        AND r.estado = 'completado'
    )
  );

DROP POLICY IF EXISTS registros_update_autores ON public.registros;
CREATE POLICY registros_update_autores ON public.registros
  FOR UPDATE TO authenticated
  USING (
    public.is_estudiante()
    AND (
      autor_a_id = public.current_usuario_id()
      OR autor_b_id = public.current_usuario_id()
    )
  )
  WITH CHECK (
    public.is_estudiante()
    AND (
      autor_a_id = public.current_usuario_id()
      OR autor_b_id = public.current_usuario_id()
    )
  );

-- 4.6 PREGUNTAS (preguntar en registros comunidad de otros; responder solo autores)
DROP POLICY IF EXISTS preguntas_select_estudiante ON public.preguntas;
CREATE POLICY preguntas_select_estudiante ON public.preguntas
  FOR SELECT TO authenticated
  USING (
    public.is_estudiante()
    AND EXISTS (
      SELECT 1 FROM public.registros reg
      WHERE reg.id = preguntas.registro_id
        AND (
          reg.visibilidad = 'comunidad'
          OR reg.autor_a_id = public.current_usuario_id()
          OR reg.autor_b_id = public.current_usuario_id()
        )
    )
  );

DROP POLICY IF EXISTS preguntas_select_investigador ON public.preguntas;
CREATE POLICY preguntas_select_investigador ON public.preguntas
  FOR SELECT TO authenticated
  USING (public.is_investigador());

DROP POLICY IF EXISTS preguntas_insert_comunidad ON public.preguntas;
CREATE POLICY preguntas_insert_comunidad ON public.preguntas
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_estudiante()
    AND autor_pregunta_id = public.current_usuario_id()
    AND texto_respuesta IS NULL
    AND respondido_por_id IS NULL
    AND EXISTS (
      SELECT 1 FROM public.registros reg
      WHERE reg.id = preguntas.registro_id
        AND reg.visibilidad = 'comunidad'
        AND reg.autor_a_id <> public.current_usuario_id()
        AND reg.autor_b_id <> public.current_usuario_id()
    )
  );

DROP POLICY IF EXISTS preguntas_update_respuesta_autores ON public.preguntas;
CREATE POLICY preguntas_update_respuesta_autores ON public.preguntas
  FOR UPDATE TO authenticated
  USING (
    public.is_estudiante()
    AND EXISTS (
      SELECT 1 FROM public.registros reg
      WHERE reg.id = preguntas.registro_id
        AND (
          reg.autor_a_id = public.current_usuario_id()
          OR reg.autor_b_id = public.current_usuario_id()
        )
    )
  )
  WITH CHECK (
    public.is_estudiante()
    AND respondido_por_id = public.current_usuario_id()
    AND EXISTS (
      SELECT 1 FROM public.registros reg
      WHERE reg.id = preguntas.registro_id
        AND (
          reg.autor_a_id = public.current_usuario_id()
          OR reg.autor_b_id = public.current_usuario_id()
        )
    )
  );

-- 4.7 ESTRELLAS (lectura propia o investigador; escritura exclusiva de servidor/service_role)
DROP POLICY IF EXISTS estrellas_select_propias ON public.estrellas;
CREATE POLICY estrellas_select_propias ON public.estrellas
  FOR SELECT TO authenticated
  USING (public.is_estudiante() AND usuario_id = public.current_usuario_id());

DROP POLICY IF EXISTS estrellas_select_investigador ON public.estrellas;
CREATE POLICY estrellas_select_investigador ON public.estrellas
  FOR SELECT TO authenticated
  USING (public.is_investigador());

-- 4.8 RESPUESTAS_CUESTIONARIO (lectura propia o investigador; insert solo con ventana abierta)
DROP POLICY IF EXISTS respuestas_select_propias ON public.respuestas_cuestionario;
CREATE POLICY respuestas_select_propias ON public.respuestas_cuestionario
  FOR SELECT TO authenticated
  USING (public.is_estudiante() AND usuario_id = public.current_usuario_id());

DROP POLICY IF EXISTS respuestas_select_investigador ON public.respuestas_cuestionario;
CREATE POLICY respuestas_select_investigador ON public.respuestas_cuestionario
  FOR SELECT TO authenticated
  USING (public.is_investigador());

DROP POLICY IF EXISTS respuestas_insert_ventana_abierta ON public.respuestas_cuestionario;
CREATE POLICY respuestas_insert_ventana_abierta ON public.respuestas_cuestionario
  FOR INSERT TO authenticated
  WITH CHECK (
    public.is_estudiante()
    AND usuario_id = public.current_usuario_id()
    AND EXISTS (
      SELECT 1 FROM public.ventanas_medicion vm
      WHERE vm.momento = respuestas_cuestionario.momento
        AND vm.abierta = true
    )
  );

-- 4.9 VENTANAS_MEDICION (lectura autenticados; modificación EXCLUSIVA de investigador)
DROP POLICY IF EXISTS ventanas_select_autenticados ON public.ventanas_medicion;
CREATE POLICY ventanas_select_autenticados ON public.ventanas_medicion
  FOR SELECT TO authenticated
  USING (public.is_estudiante() OR public.is_investigador());

DROP POLICY IF EXISTS ventanas_update_investigador ON public.ventanas_medicion;
CREATE POLICY ventanas_update_investigador ON public.ventanas_medicion
  FOR UPDATE TO authenticated
  USING (public.is_investigador())
  WITH CHECK (public.is_investigador());
