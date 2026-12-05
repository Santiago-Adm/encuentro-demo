# Encuentros entre estudiantes — Demo Web Tesis EPIS-UNSCH

Aplicación web de demostración (Actividad 4 — *Demostrar* de Design Science Research) desarrollada para la sustentación de tesis de la **Escuela Profesional de Ingeniería de Sistemas (EPIS) — Universidad Nacional de San Cristóbal de Huamanga (UNSCH), Ayacucho, Perú**.

- **URL pública (Vercel):** `https://encuentro-demo.vercel.app/`
- **Stack:** Next.js 14 (App Router + TypeScript) · Tailwind CSS · Supabase (PostgreSQL, Auth, RLS, Storage) · Vercel

---

## Principios éticos y funcionales cubiertos (`RF01–RF16`, `RNF01–RNF08`)

- **Consentimiento informado obligatorio (`RF01`, `RN-01`):** bloquea la creación de cuenta sin aceptación explícita, registrando `codigo_participante`, `fecha_consentimiento` y `version_consentimiento`.
- **Perfil de intereses (`RF02`):** qué sabe, qué le gusta, qué quiere aprender, ciclo académico, procedencia y sexo opcional.
- **Emparejamiento explicable con IA anonimizada y respaldo por reglas (`RF03–RF05`, `RNT-02`, `RNT-03`):**
  - Invocación exclusiva desde servidor a Gemini usando alias efímeros (`C1..Cn`) sin nombres, correos ni códigos.
  - Fallback determinista automático por palabras clave (`origen = 'reglas'`) ante falta de clave, timeout o JSON inválido.
  - Aceptación bilateral (`+1 estrella` al confirmar ambos) y rechazo sin repetición (`P4`) ni penalización (`P5`).
- **Retos presenciales de 90 minutos (`RF06–RF08`, `RNT-04`):** lista cerrada de espacios del campus (sin GPS en tiempo real), duración fija de 90 min dentro del horario saludable `08:00–20:00` (`America/Lima`) y confirmación bilateral (`+3 estrellas` c/u).
- **Bitácora compartida y preguntas del cómo (`RF09–RF10`):** publicación tras reto completado con imagen opcional en Storage privado (`+2 estrellas` por autor), preguntas en registros comunitarios (`+1 estrella`) y respuestas de autores (`+1 estrella`).
- **Estrellas sin competencia (`RF11`, `RNT-05`):** reconocimiento personal sereno sin rankings públicos ni puntos por horas.
- **Cuestionario SELSA-S (`RF12`, `RN-06`):** 15 ítems Likert 1–7 habilitados únicamente cuando el investigador abre la ventana `pre` (O₁) o `post` (O₂), con cálculo automático de las subescalas Social, Familiar y Romántica (5–35 c/u).
- **Panel del investigador y CSV anonimizado (`RF13–RF14`, `RNF03`, `P6`):** exclusivo para rol `investigador`, apertura/cierre de ventanas, supervisión de parejas y descarga `.csv` por `codigo_participante` sin PII.
- **Soporte multilingüe (`RF15`):** cambio dinámico en toda la interfaz entre Español (`es`), Inglés (`en`) y Quechua (`qu`).
- **Eliminación de cuenta con anonimización (`RF16`, `RN-07`):** borra datos personales y credenciales manteniendo solo indicadores cuantitativos anonimizados.

---

## Instalación y ejecución local segura

1. Instalar dependencias:
   ```bash
   npm install
   ```
2. Copiar [.env.example](.env.example) a `.env.local` (ignorado por Git) y completar las variables sin versionar secretos:
   | Variable | Descripción |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | URL base del proyecto Supabase (`https://<ref>.supabase.co`) |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública (`anon` / `publishable`) de Supabase |
   | `SUPABASE_SERVICE_ROLE_KEY` | Clave privada de servidor (`service_role` / `secret`) — solo servidor |
   | `GEMINI_API_KEY` | Clave de API de Gemini *(opcional; si está vacía opera el respaldo por reglas)* |
3. Aplicar las migraciones SQL en Supabase (SQL Editor) en este orden:
   1. `supabase/migrations/0001_esquema_inicial.sql` (9 tablas + RLS)
   2. `supabase/migrations/0002_storage_bucket.sql` (bucket privado `registros-imagenes`)
   3. `supabase/verify_rls.sql` (verificación transaccional RBAC/RLS)
   4. `supabase/seed_demo.sql` (semilla ficticia de 12 estudiantes, 6 parejas, 4 retos completados y 4 registros con preguntas)
4. Iniciar el servidor local (vinculado exclusivamente a `127.0.0.1:3000`):
   ```bash
   npm run dev
   ```

---

## Insumos marcados con `[verificar]`

Los textos sujetos a validación metodológica final están aislados en `src/config/verificar.ts` para sustituirse sin refactorizar lógica:
- Texto final del consentimiento informado (`Anexo 4`).
- Lista cerrada definitiva de espacios del campus UNSCH.
- Redacción literal de los 15 ítems SELSA-S (Gil Vidal y Riera Ángeles, 2022).
- Revisión de glosario en Quechua (`src/i18n/qu.json`).

---

## Guion de demostración para sustentación (3 minutos)

1. **Portada y acceso (`/`):** mostrar identidad visual, cambio de idioma (`ES`/`EN`/`QU`) y bloqueo de registro sin marcar consentimiento informado.
2. **Ciclo de encuentro (`/perfil` → `/emparejamientos` → `/retos` → `/bitacora`):** mostrar sugerencia explicable (`IA` o `reglas`), validación de reto de 90 min (`08:00–20:00`), publicación comunitaria y preguntas del cómo.
3. **Estrellas y SELSA-S (`/estrellas`):** mostrar reconocimiento personal sin rankings y cuestionario SELSA-S controlado por ventana.
4. **Panel del investigador (`/investigador`):** mostrar control de ventanas `pre`/`post`, supervisión `P6`, métricas agregadas/por `codigo_participante` y descarga del `.csv` anonimizado sin nombres ni correos.
