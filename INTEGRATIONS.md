# Integraciones de Almond

Todas las integraciones usan `fetch` nativo, se ejecutan en servidor y son opcionales para el diagnóstico agrícola. Un fallo externo nunca cambia una decisión ni afirma que se haya operado infraestructura física.

## Variables

| Variable                         | Uso                                           | Exposición         |
| -------------------------------- | --------------------------------------------- | ------------------ |
| `APP_URL`                        | Origen canónico del enlace privado a la traza | Servidor           |
| `HERMES_API_URL`                 | API HTTP del Farm Manager de Hermes           | Servidor           |
| `HERMES_API_KEY`                 | Bearer token del API Server de Hermes         | Secreto servidor   |
| `HERMES_MODEL`                   | Perfil/modelo; `hermes-agent` por defecto     | Servidor           |
| `RESEND_API_KEY`                 | Envío del informe por Resend                  | Secreto servidor   |
| `EMAIL_FROM`                     | Remitente verificado de Resend                | Servidor           |
| `LINKUP_API_KEY`                 | Búsqueda de fuentes meteorológicas oficiales  | Secreto servidor   |
| `ELEVENLABS_API_KEY`             | Text-to-speech                                | Secreto servidor   |
| `ELEVENLABS_VOICE_ID`            | Voz del briefing                              | Servidor           |
| `ELEVENLABS_MODEL_ID`            | Modelo; por defecto `eleven_multilingual_v2`  | Servidor           |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Site key del widget de signup                 | Pública, navegador |
| `TURNSTILE_SECRET_KEY`           | Validación Siteverify                         | Secreto servidor   |
| `TURNSTILE_EXPECTED_HOSTNAME`    | Host permitido en producción                  | Servidor           |
| `TURNSTILE_EXPECTED_ACTION`      | Acción esperada; por defecto `signup`         | Servidor           |

## Hermes — planificación dentro de `POST /api/runs`

Hermes implementa `PlanningProvider` y actúa como Farm Manager durante la creación normal de una ejecución. `POST /api/runs` autentica al técnico y pasa la petición a `AgencyService`; el servicio solicita a Hermes una de las tres rutas seguras admitidas, valida la secuencia y persiste el plan en la ejecución y en la traza del manager.

No existe un endpoint separado `/api/plans`. Si Hermes no está configurado, agota el timeout, devuelve JSON inválido o propone una secuencia no permitida, `AgencyService` usa inmediatamente el routing determinista. Hermes no decide el riego, no accede a Supabase o Resend y no puede sobreescribir las salvaguardas agrícolas.

Demo: crea una ejecución con `POST /api/runs`, abre el primer paso `farm_manager` y muestra `planningSource: "hermes"`. Detén Hermes o retira sus credenciales, repite la misma petición y muestra `planningSource: "deterministic_fallback"` con una ejecución válida.

## Email — envío automático y `POST /api/notifications`

Al completar una ejecución, `AgencyService` encarga automáticamente a Operations Agent el envío de cada recomendación accionable al email autenticado. El destinatario se obtiene en servidor; el cliente nunca puede proporcionarlo. El resultado del envío queda persistido junto con la acción y la traza.

`POST /api/notifications` se conserva como reintento manual con body `{ "runId": "uuid", "locale": "es" }`. La ruta comprueba la propiedad mediante RLS y usa exclusivamente `user.email`. El informe contiene parcela, evidencia, decisión, explicación, siguiente paso y enlace privado. Sin Resend configurado, el diagnóstico se conserva y el envío se marca como fallido sin exponer información sensible.

Demo: completa una ejecución autenticada, llama la ruta con su `runId`, enseña el `200`, el email recibido y el enlace de la traza. En Resend muestra el mismo envío.

## Linkup — `POST /api/weather`

Body: `{ "location": "Lleida, Cataluña" }`. Requiere sesión. Busca previsión y alertas sólo en dominios oficiales predefinidos y devuelve `evidence[]` con `title`, `url` y `snippet`. El campo `role: "evidence_only"` explicita que el resultado no decide ni sobreescribe reglas agrícolas. Timeout: 8 segundos.

Demo: realiza una búsqueda nueva, muestra la request de Linkup y las fuentes oficiales devueltas; después enseña que la decisión sigue procediendo de las reglas deterministas.

## ElevenLabs — `POST /api/audio`

Body: `{ "runId": "uuid" }`. Requiere sesión y propiedad de la ejecución. Genera un MP3 nuevo a partir de decisiones, evidencias, siguientes pasos y escalados de esa ejecución; nunca sirve un audio fijo. Timeout: 20 segundos.

Demo: ejecuta un análisis nuevo, llama la ruta con ese `runId`, reproduce el MP3 y contrasta su contenido con la traza. Muestra la petición en ElevenLabs.

## Cloudflare Turnstile — `POST /api/turnstile`

Body: `{ "token": "token-del-widget" }`. El servidor envía el token y la IP a Siteverify, y opcionalmente comprueba hostname y la acción `signup`. El secreto nunca llega al cliente. En desarrollo, la ausencia de secreto permite un bypass explícito (`configured: false`, `bypassed: true`) para no bloquear signup local; en producción devuelve `503`.

El formulario de signup bloquea `supabase.auth.signUp(...)` hasta recibir `success: true` de esta ruta. En producción, si faltan las claves de Turnstile, el registro queda bloqueado de forma segura.

Demo: configura las claves, envía un token válido y otro inválido, muestra el `200` y el `403`, y abre las métricas de validación de Turnstile.
