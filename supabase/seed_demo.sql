-- ============================================================================
-- encuentros-demo — Semilla de datos ficticios para demostración (TAREA-012 / RNF08)
-- Ejecutar en el SQL Editor de Supabase (idempotente: ON CONFLICT DO NOTHING).
--
-- Contenido (100% ficticio, sin datos reales de estudiantes UNSCH):
--   * 12 estudiantes ficticios (DEMO-01 a DEMO-12) con sus 12 perfiles
--   * 6 emparejamientos (4 aceptados, 1 propuesto, 1 rechazado; mezcla IA / reglas)
--   * 5 retos presenciales de 90 min dentro de 08:00–20:00 (4 completados, 1 agendado)
--   * 4 registros compartidos comunitarios con 6 preguntas del cómo (4 respondidas)
--   * Estrellas acreditadas estrictamente según tabla RF11 (sin rankings ni horas)
--   * Respuestas SELSA-S de 15 ítems en pre (12 estudiantes) y post (8 estudiantes)
-- ============================================================================

BEGIN;

-- 1) 12 Estudiantes ficticios (sin PII ni correos reales)
INSERT INTO public.usuarios (
  id, auth_user_id, codigo_participante, rol, idioma,
  fecha_consentimiento, version_consentimiento, estado_cuenta
) VALUES
  ('10000000-0000-0000-0000-000000000001', NULL, 'DEMO-01', 'estudiante', 'es', now() - interval '21 days', 'v0-verificar', 'activo'),
  ('10000000-0000-0000-0000-000000000002', NULL, 'DEMO-02', 'estudiante', 'es', now() - interval '21 days', 'v0-verificar', 'activo'),
  ('10000000-0000-0000-0000-000000000003', NULL, 'DEMO-03', 'estudiante', 'qu', now() - interval '20 days', 'v0-verificar', 'activo'),
  ('10000000-0000-0000-0000-000000000004', NULL, 'DEMO-04', 'estudiante', 'es', now() - interval '20 days', 'v0-verificar', 'activo'),
  ('10000000-0000-0000-0000-000000000005', NULL, 'DEMO-05', 'estudiante', 'en', now() - interval '19 days', 'v0-verificar', 'activo'),
  ('10000000-0000-0000-0000-000000000006', NULL, 'DEMO-06', 'estudiante', 'es', now() - interval '19 days', 'v0-verificar', 'activo'),
  ('10000000-0000-0000-0000-000000000007', NULL, 'DEMO-07', 'estudiante', 'es', now() - interval '18 days', 'v0-verificar', 'activo'),
  ('10000000-0000-0000-0000-000000000008', NULL, 'DEMO-08', 'estudiante', 'qu', now() - interval '18 days', 'v0-verificar', 'activo'),
  ('10000000-0000-0000-0000-000000000009', NULL, 'DEMO-09', 'estudiante', 'es', now() - interval '17 days', 'v0-verificar', 'activo'),
  ('10000000-0000-0000-0000-000000000010', NULL, 'DEMO-10', 'estudiante', 'es', now() - interval '17 days', 'v0-verificar', 'activo'),
  ('10000000-0000-0000-0000-000000000011', NULL, 'DEMO-11', 'estudiante', 'en', now() - interval '16 days', 'v0-verificar', 'activo'),
  ('10000000-0000-0000-0000-000000000012', NULL, 'DEMO-12', 'estudiante', 'es', now() - interval '16 days', 'v0-verificar', 'activo')
ON CONFLICT (codigo_participante) DO NOTHING;

-- 2) 12 Perfiles de intereses complementarios
INSERT INTO public.perfiles (
  usuario_id, sabe_texto, gusta_texto, aprender_texto, ciclo, procedencia, sexo_opcional
) VALUES
  ('10000000-0000-0000-0000-000000000001', 'Diseño en Figma y maquetación CSS', 'Interfaces limpias y música andina', 'Programación backend en Node.js y SQL', 'V', 'Huamanga', 'Femenino'),
  ('10000000-0000-0000-0000-000000000002', 'SQL, PostgreSQL y APIs con Node.js', 'Arquitectura de software y ajedrez', 'Diseño UI en Figma y accesibilidad web', 'VI', 'Huanta', 'Masculino'),
  ('10000000-0000-0000-0000-000000000003', 'Python para análisis de datos y pandas', 'Estadística aplicada y caminatas', 'Visualización web interactiva con React', 'VII', 'Cangallo', 'Femenino'),
  ('10000000-0000-0000-0000-000000000004', 'React, TypeScript y Tailwind CSS', 'Prototipos rápidos y fotografía', 'Análisis de datos con Python y notebooks', 'VI', 'Huamanga', 'Masculino'),
  ('10000000-0000-0000-0000-000000000005', 'Linux, redes y seguridad básica', 'Automatización en bash y lectura', 'Desarrollo web fullstack con Next.js', 'VIII', 'La Mar', NULL),
  ('10000000-0000-0000-0000-000000000006', 'Next.js, JavaScript y pruebas unitarias', 'Hackathons universitarios y ciclismo', 'Administración Linux y despliegue seguro', 'VII', 'Huamanga', 'Femenino'),
  ('10000000-0000-0000-0000-000000000007', 'Electrónica básica y Arduino', 'Robótica educativa y café', 'Aplicaciones web para mostrar sensores', 'IV', 'Vilcas Huamán', 'Masculino'),
  ('10000000-0000-0000-0000-000000000008', 'HTML, CSS y gráficos web', 'Arte digital y tejido andino', 'Hardware con Arduino y sensores', 'III', 'Huamanga', 'Femenino'),
  ('10000000-0000-0000-0000-000000000009', 'Git, documentación técnica y UML', 'Organizar proyectos en equipo', 'Bases de datos relacionales y RLS', 'V', 'Lucanas', 'Masculino'),
  ('10000000-0000-0000-0000-000000000010', 'Modelado de bases de datos y SQL', 'Resolver problemas lógicos', 'Buenas prácticas de Git y documentación', 'IV', 'Huanta', 'Femenino'),
  ('10000000-0000-0000-0000-000000000011', 'Edición de video y presentaciones', 'Divulgación científica', 'Programación básica en Python', 'II', 'Huamanga', NULL),
  ('10000000-0000-0000-0000-000000000012', 'Algoritmos en Python y C++', 'Competencias de programación', 'Comunicación visual y presentaciones', 'III', 'Parinacochas', 'Masculino')
ON CONFLICT (usuario_id) DO NOTHING;

-- 3) 6 Emparejamientos (4 aceptados, 1 propuesto, 1 rechazado; mezcla IA y reglas)
INSERT INTO public.emparejamientos (
  id, estudiante_a_id, estudiante_b_id, motivo, complementariedad, origen, estado, aceptado_a, aceptado_b
) VALUES
  ('20000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002',
   'Se complementan entre diseño UI en Figma y desarrollo backend con SQL/Node.js para prototipar juntos.', 0.910, 'IA', 'aceptado', true, true),
  ('20000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000004',
   'Uno aporta análisis de datos en Python y el otro visualización interactiva en React para crear un tablero breve.', 0.880, 'IA', 'aceptado', true, true),
  ('20000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000006',
   'Sus intereses se complementan alrededor de linux, nextjs y despliegue para construir algo práctico juntos en 90 minutos.', 0.840, 'reglas', 'aceptado', true, true),
  ('20000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000008',
   'Combinan electrónica con Arduino y diseño web visual para mostrar lecturas de sensores en una página sencilla.', 0.860, 'IA', 'aceptado', true, true),
  ('20000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000010',
   'Sus intereses se complementan alrededor de git, sql y documentación para ordenar un proyecto real.', 0.790, 'reglas', 'propuesto', true, false),
  ('20000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000012',
   'Pueden intercambiar habilidades entre programación en Python y comunicación visual.', 0.740, 'reglas', 'rechazado', false, false)
ON CONFLICT (id) DO NOTHING;

-- 4) 5 Retos presenciales de 90 min (4 completados + 1 agendado, todos entre 08:00 y 20:00 America/Lima)
INSERT INTO public.retos (
  id, emparejamiento_id, lugar_campus, fecha_hora_inicio, duracion_minutos, estado, confirmado_a, confirmado_b
) VALUES
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001',
   'Biblioteca Central UNSCH — Sala de lectura', '2026-11-20T15:00:00-05:00', 90, 'completado', true, true),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000002',
   'Pabellón EPIS — Área de estudio común', '2026-11-22T10:00:00-05:00', 90, 'completado', true, true),
  ('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000003',
   'Explanada Ciudad Universitaria (bancas centrales)', '2026-11-24T16:00:00-05:00', 90, 'completado', true, true),
  ('30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000004',
   'Cafetería Universitaria — Mesas exteriores', '2026-11-26T14:30:00-05:00', 90, 'completado', true, true),
  ('30000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000001',
   'Jardines del Pabellón FIMGC', '2026-12-08T16:00:00-05:00', 90, 'agendado', false, false)
ON CONFLICT (id) DO NOTHING;

-- 5) 4 Registros compartidos comunitarios sobre los 4 retos completados
INSERT INTO public.registros (
  id, reto_id, autor_a_id, autor_b_id, texto_como, imagen_url_opcional, visibilidad
) VALUES
  ('40000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001',
   '10000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002',
   'En 90 minutos diseñamos en papel y Figma una pantalla de horario universitario y levantamos la tabla SQL de cursos en paralelo. Terminamos conectando un endpoint de prueba y compartiendo apuntes.', NULL, 'comunidad'),
  ('40000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000002',
   '10000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000004',
   'Limpiamos un conjunto de datos abierto sobre transporte en Ayacucho usando Python durante los primeros 40 minutos y en los siguientes 50 armamos una vista con tarjetas resumen en React.', NULL, 'comunidad'),
  ('40000000-0000-0000-0000-000000000003', '30000000-0000-0000-0000-000000000003',
   '10000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000006',
   'Revisamos cómo estructurar variables de entorno sin exponer secretos y probamos un flujo de pruebas unitarias rápidas en un repositorio de práctica.', NULL, 'comunidad'),
  ('40000000-0000-0000-0000-000000000004', '30000000-0000-0000-0000-000000000004',
   '10000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000008',
   'Conectamos un sensor de temperatura de práctica a Arduino, exportamos lecturas de muestra y armamos una tarjeta web inspirada en colores andinos para visualizarlas.', NULL, 'comunidad')
ON CONFLICT (id) DO NOTHING;

-- 6) 6 Preguntas del cómo (4 respondidas por autores + 2 abiertas)
INSERT INTO public.preguntas (
  id, registro_id, autor_pregunta_id, texto_pregunta, texto_respuesta, respondido_por_id, respondido_en
) VALUES
  ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001',
   '10000000-0000-0000-0000-000000000003',
   '¿Cómo se dividieron el tiempo para avanzar Figma y SQL en solo 90 minutos?',
   'Dedicamos 15 minutos a acordar los campos clave en una hoja y luego trabajamos 55 min en paralelo antes de integrar.',
   '10000000-0000-0000-0000-000000000001', now() - interval '10 days'),
  ('50000000-0000-0000-0000-000000000002', '40000000-0000-0000-0000-000000000002',
   '10000000-0000-0000-0000-000000000005',
   '¿Qué formato usaron para pasar los datos de Python hacia React sin demorar?',
   'Exportamos un JSON pequeño ya resumido desde pandas y lo cargamos directo como dato estático en la vista.',
   '10000000-0000-0000-0000-000000000004', now() - interval '8 days'),
  ('50000000-0000-0000-0000-000000000003', '40000000-0000-0000-0000-000000000003',
   '10000000-0000-0000-0000-000000000009',
   '¿Qué herramienta usaron para validar que no quedaran claves en los commits?',
   'Usamos .gitignore con .env.local y un escaneo rápido con gitleaks antes de confirmar el commit.',
   '10000000-0000-0000-0000-000000000005', now() - interval '6 days'),
  ('50000000-0000-0000-0000-000000000004', '40000000-0000-0000-0000-000000000004',
   '10000000-0000-0000-0000-000000000002',
   '¿Necesitaron internet en la cafetería para probar las lecturas del sensor?',
   'No, todo corrió en local por puerto serial y luego pasamos un archivo JSON de ejemplo a la interfaz.',
   '10000000-0000-0000-0000-000000000007', now() - interval '5 days'),
  ('50000000-0000-0000-0000-000000000005', '40000000-0000-0000-0000-000000000001',
   '10000000-0000-0000-0000-000000000010',
   '¿Qué les resultó más retador al unir el diseño con las tablas SQL?',
   NULL, NULL, NULL),
  ('50000000-0000-0000-0000-000000000006', '40000000-0000-0000-0000-000000000002',
   '10000000-0000-0000-0000-000000000011',
   '¿Podrían compartir qué librería de Python recomiendan para empezar desde cero?',
   NULL, NULL, NULL)
ON CONFLICT (id) DO NOTHING;

-- 7) Estrellas consistentes con RF11 (idempotentes por uq_estrella_evento)
-- +1 aceptar pareja (DEMO-01..DEMO-08)
INSERT INTO public.estrellas (usuario_id, accion, cantidad, referencia_id) VALUES
  ('10000000-0000-0000-0000-000000000001', 'aceptar_emparejamiento', 1, '20000000-0000-0000-0000-000000000001'),
  ('10000000-0000-0000-0000-000000000002', 'aceptar_emparejamiento', 1, '20000000-0000-0000-0000-000000000001'),
  ('10000000-0000-0000-0000-000000000003', 'aceptar_emparejamiento', 1, '20000000-0000-0000-0000-000000000002'),
  ('10000000-0000-0000-0000-000000000004', 'aceptar_emparejamiento', 1, '20000000-0000-0000-0000-000000000002'),
  ('10000000-0000-0000-0000-000000000005', 'aceptar_emparejamiento', 1, '20000000-0000-0000-0000-000000000003'),
  ('10000000-0000-0000-0000-000000000006', 'aceptar_emparejamiento', 1, '20000000-0000-0000-0000-000000000003'),
  ('10000000-0000-0000-0000-000000000007', 'aceptar_emparejamiento', 1, '20000000-0000-0000-0000-000000000004'),
  ('10000000-0000-0000-0000-000000000008', 'aceptar_emparejamiento', 1, '20000000-0000-0000-0000-000000000004'),
  -- +3 completar reto (DEMO-01..DEMO-08)
  ('10000000-0000-0000-0000-000000000001', 'completar_reto', 3, '30000000-0000-0000-0000-000000000001'),
  ('10000000-0000-0000-0000-000000000002', 'completar_reto', 3, '30000000-0000-0000-0000-000000000001'),
  ('10000000-0000-0000-0000-000000000003', 'completar_reto', 3, '30000000-0000-0000-0000-000000000002'),
  ('10000000-0000-0000-0000-000000000004', 'completar_reto', 3, '30000000-0000-0000-0000-000000000002'),
  ('10000000-0000-0000-0000-000000000005', 'completar_reto', 3, '30000000-0000-0000-0000-000000000003'),
  ('10000000-0000-0000-0000-000000000006', 'completar_reto', 3, '30000000-0000-0000-0000-000000000003'),
  ('10000000-0000-0000-0000-000000000007', 'completar_reto', 3, '30000000-0000-0000-0000-000000000004'),
  ('10000000-0000-0000-0000-000000000008', 'completar_reto', 3, '30000000-0000-0000-0000-000000000004'),
  -- +2 publicar registro (DEMO-01..DEMO-08)
  ('10000000-0000-0000-0000-000000000001', 'publicar_registro', 2, '40000000-0000-0000-0000-000000000001'),
  ('10000000-0000-0000-0000-000000000002', 'publicar_registro', 2, '40000000-0000-0000-0000-000000000001'),
  ('10000000-0000-0000-0000-000000000003', 'publicar_registro', 2, '40000000-0000-0000-0000-000000000002'),
  ('10000000-0000-0000-0000-000000000004', 'publicar_registro', 2, '40000000-0000-0000-0000-000000000002'),
  ('10000000-0000-0000-0000-000000000005', 'publicar_registro', 2, '40000000-0000-0000-0000-000000000003'),
  ('10000000-0000-0000-0000-000000000006', 'publicar_registro', 2, '40000000-0000-0000-0000-000000000003'),
  ('10000000-0000-0000-0000-000000000007', 'publicar_registro', 2, '40000000-0000-0000-0000-000000000004'),
  ('10000000-0000-0000-0000-000000000008', 'publicar_registro', 2, '40000000-0000-0000-0000-000000000004'),
  -- +1 hacer pregunta y +1 responder pregunta
  ('10000000-0000-0000-0000-000000000003', 'hacer_pregunta', 1, '50000000-0000-0000-0000-000000000001'),
  ('10000000-0000-0000-0000-000000000001', 'responder_pregunta', 1, '50000000-0000-0000-0000-000000000001'),
  ('10000000-0000-0000-0000-000000000005', 'hacer_pregunta', 1, '50000000-0000-0000-0000-000000000002'),
  ('10000000-0000-0000-0000-000000000004', 'responder_pregunta', 1, '50000000-0000-0000-0000-000000000002'),
  ('10000000-0000-0000-0000-000000000009', 'hacer_pregunta', 1, '50000000-0000-0000-0000-000000000003'),
  ('10000000-0000-0000-0000-000000000005', 'responder_pregunta', 1, '50000000-0000-0000-0000-000000000003'),
  ('10000000-0000-0000-0000-000000000002', 'hacer_pregunta', 1, '50000000-0000-0000-0000-000000000004'),
  ('10000000-0000-0000-0000-000000000007', 'responder_pregunta', 1, '50000000-0000-0000-0000-000000000004'),
  ('10000000-0000-0000-0000-000000000010', 'hacer_pregunta', 1, '50000000-0000-0000-0000-000000000005'),
  ('10000000-0000-0000-0000-000000000011', 'hacer_pregunta', 1, '50000000-0000-0000-0000-000000000006')
ON CONFLICT (usuario_id, accion, referencia_id) DO NOTHING;

-- 8) Respuestas SELSA-S ficticias: Preprueba (12 estudiantes) y Posprueba (DEMO-01..DEMO-08)
INSERT INTO public.respuestas_cuestionario (
  usuario_id, momento, numero_item, subescala, valor_likert, respondido_en
)
SELECT
  u.id,
  'pre',
  i.num,
  CASE
    WHEN i.num <= 5 THEN 'social'
    WHEN i.num <= 10 THEN 'familiar'
    ELSE 'romantica'
  END,
  CASE
    WHEN i.num <= 5 THEN 4 + ((ascii(right(u.codigo_participante, 1)) + i.num) % 3)
    WHEN i.num <= 10 THEN 3 + ((ascii(right(u.codigo_participante, 1)) + i.num) % 3)
    ELSE 4 + ((ascii(right(u.codigo_participante, 1)) + i.num) % 2)
  END,
  now() - interval '15 days'
FROM public.usuarios u
CROSS JOIN generate_series(1, 15) AS i(num)
WHERE u.codigo_participante LIKE 'DEMO-%'
ON CONFLICT (usuario_id, momento, numero_item) DO NOTHING;

INSERT INTO public.respuestas_cuestionario (
  usuario_id, momento, numero_item, subescala, valor_likert, respondido_en
)
SELECT
  u.id,
  'post',
  i.num,
  CASE
    WHEN i.num <= 5 THEN 'social'
    WHEN i.num <= 10 THEN 'familiar'
    ELSE 'romantica'
  END,
  CASE
    WHEN i.num <= 5 THEN 2 + ((ascii(right(u.codigo_participante, 1)) + i.num) % 3)
    WHEN i.num <= 10 THEN 2 + ((ascii(right(u.codigo_participante, 1)) + i.num) % 3)
    ELSE 3 + ((ascii(right(u.codigo_participante, 1)) + i.num) % 2)
  END,
  now() - interval '2 days'
FROM public.usuarios u
CROSS JOIN generate_series(1, 15) AS i(num)
WHERE u.codigo_participante IN (
  'DEMO-01','DEMO-02','DEMO-03','DEMO-04','DEMO-05','DEMO-06','DEMO-07','DEMO-08'
)
ON CONFLICT (usuario_id, momento, numero_item) DO NOTHING;

COMMIT;
