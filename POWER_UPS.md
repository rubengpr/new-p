# Power-ups — Almond

## Objetivo

El track `AI as an Agency` concede 25 puntos por cada integración de partner demostrada en funcionamiento real. Las seis integraciones suman hasta 150 puntos.

La prioridad sigue siendo completar el flujo principal de la agencia agrícola. Una integración decorativa puede ser invalidada por el mentor y no debe comprometer los 80 puntos del parámetro raíz `Working product shipping real output`.

## Resumen de prioridades

| Power-up      |     Encaje | Tiempo estimado | Riesgo |       Prioridad |
| ------------- | ---------: | --------------: | -----: | --------------: |
| Wispr Flow    |       Alto |           5 min |   Bajo |       Inmediata |
| ElevenLabs    |       Alto |       25–40 min |   Bajo |            Alta |
| Linkup        |   Muy alto |       30–45 min |  Medio |            Alta |
| Cloudflare    |       Alto |       20–35 min |   Bajo |            Alta |
| Convex        |      Medio |       40–60 min |   Alto | Después del MVP |
| Dodo Payments | Bajo/medio |       30–45 min |  Medio |          Última |

Objetivo prudente: completar Wispr Flow, ElevenLabs, Linkup y Cloudflare para conseguir 100 puntos adicionales. Convex y Dodo Payments solo se añaden cuando el flujo principal funciona de extremo a extremo.

## 1. Wispr Flow — 25 puntos

### Condición

Dictar al menos 500 palabras durante el evento.

### Uso propuesto

Utilizar Wispr Flow para dictar:

- Prompts para Hermes.
- Casos de evaluación.
- Descripciones de parcelas.
- Textos del producto.
- Guion de la demo.

No requiere integración dentro de la aplicación.

### Evidencia

- Abrir `Insights → Your Usage`.
- Mostrar el total de palabras dictadas.
- Guardar una captura de las estadísticas.

### Acción

Empezar a utilizar Wispr desde el comienzo del desarrollo, no al final.

### Referencia

- https://docs.wisprflow.ai/articles/8760230576-your-usage-tab-track-your-dictation-stats-in-wispr-flow

## 2. ElevenLabs — 25 puntos

### Condición

La voz debe realizar trabajo real dentro del producto. Un audio fijo o decorativo no cuenta.

### Integración propuesta

Generar un briefing agronómico hablado a partir de cada ejecución real:

1. La agencia analiza la explotación.
2. Produce decisiones y escalados.
3. ElevenLabs convierte ese resultado concreto en audio.
4. El técnico escucha el informe desde el dashboard.

El informe debe incluir:

- Parcelas que requieren atención.
- Evidencias utilizadas.
- Decisión recomendada.
- Siguiente acción.
- Casos escalados.

Esto permite al técnico escuchar el resultado mientras trabaja en campo. No se utilizará un audio pregrabado.

### Demo

1. El jurado inicia un análisis nuevo.
2. La agencia genera un resultado.
3. El jurado pulsa `Escuchar informe`.
4. ElevenLabs produce y reproduce el resumen dinámico de esa ejecución.

### Evidencia

- Interacción de voz en vivo.
- Request real visible en la traza o logs.
- Audio correspondiente a la ejecución actual.

### Referencias

- https://elevenlabs.io/docs/api-reference/introduction/
- https://elevenlabs.io/docs/eleven-api/guides/how-to/text-to-speech/streaming

## 3. Linkup — 25 puntos

### Condición

Una búsqueda en vivo debe realizar trabajo real dentro del producto.

### Integración propuesta

El `Weather Specialist` utiliza Linkup para buscar información actual y verificable sobre:

- Previsión de lluvia de la explotación.
- Alertas meteorológicas regionales.
- Evidencia procedente de fuentes oficiales.
- Recomendaciones agronómicas relevantes cuando sean necesarias.

Flujo:

```text
Petición del técnico
→ Linkup ejecuta una búsqueda en vivo
→ Se guardan fuentes y fragmentos en la traza
→ Las reglas deterministas evalúan humedad y lluvia
→ Se registra la decisión
```

Linkup aporta evidencia. No puede saltarse ni sustituir las reglas deterministas de seguridad definidas en `AGENTS.md` y `BUILD_MANUAL.md`.

Siempre que sea posible, la consulta debe limitarse a fuentes oficiales relevantes para la ubicación de la explotación.

### Demo

1. Ejecutar un análisis nuevo.
2. Abrir el paso del `Weather Specialist`.
3. Mostrar la consulta real de Linkup.
4. Mostrar fuentes y fragmentos recuperados.
5. Explicar cómo la lluvia prevista cambia una decisión de `regar` a `esperar`.

### Evidencia

- Código de la integración.
- Consulta en vivo.
- Fuentes persistidas en el paso de la ejecución.

### Referencias

- https://docs.linkup.so/pages/documentation/endpoints/search/reference
- https://docs.linkup.so/pages/documentation/get-started/introduction

## 4. Cloudflare — 25 puntos

### Condición

Hosting, Workers o cualquier producto de Cloudflare debe realizar trabajo real.

### Integración propuesta

Mantener el despliegue principal compatible con Vercel y utilizar Cloudflare Turnstile con un Worker de validación para proteger el registro de técnicos.

Flujo:

```text
Usuario completa registro
→ Turnstile genera token
→ Worker valida token con Cloudflare
→ Backend permite crear la cuenta
```

La verificación debe realizarse en servidor. Nunca se debe confiar en una validación únicamente del navegador ni exponer el secreto de Turnstile al cliente.

### Demo

1. El jurado abre el registro.
2. Completa Turnstile.
3. El Worker valida la solicitud.
4. Se crea la cuenta y se asigna la explotación compartida.

### Evidencia

- Registro funcionando desde la URL en vivo.
- Worker desplegado.
- Dashboard de Cloudflare.
- Verificación correcta y rechazo de un token inválido.

### Referencias

- https://developers.cloudflare.com/turnstile/
- https://developers.cloudflare.com/turnstile/get-started/

## 5. Convex — 25 puntos

### Condición

Convex debe almacenar estado real del producto o ser el backend principal.

### Restricción arquitectónica

Supabase sigue siendo obligatorio para autenticación y Postgres según `AGENTS.md`. Convex no debe sustituirlo sin aprobación explícita.

Añadir Convex introduce un segundo backend y una nueva capa arquitectónica. Su incorporación requiere aprobación explícita y debe ocurrir después de completar el MVP principal.

### Integración propuesta

Utilizar Convex para el estado vivo de una ejecución:

- Agente activo.
- Pasos completados.
- Estado y progreso.
- Evidencias parciales.
- Errores y escalados.

Supabase conserva:

- Usuarios y autenticación.
- Explotación y parcelas.
- Ejecuciones finalizadas.
- Acciones y evaluaciones persistentes.

Convex conserva el estado reactivo mientras la agencia trabaja. Al finalizar, el resultado completo se persiste atómicamente en Supabase.

### Riesgos

- Duplicación temporal de estado.
- Sincronización Convex → Supabase.
- Mayor superficie de fallo.
- Posible pérdida de tiempo frente al flujo principal.

### Demo

Mostrar el árbol de agentes actualizándose en tiempo real mientras se ejecuta el análisis y abrir después el dashboard de Convex con el estado almacenado.

### Evidencia

- Código de integración.
- Dashboard de Convex.
- Estado real de una ejecución visible en vivo.

### Referencia

- https://docs.convex.dev/

## 6. Dodo Payments — 25 puntos

### Condición

Debe existir un checkout real dentro del producto. Crear o activar una cuenta de Dodo sin checkout no cuenta.

### Integración propuesta

Después del diagnóstico gratuito, ofrecer:

> Activa siete días de monitorización automática de esta explotación por 1 €.

El pago activa una capacidad real:

- Monitorización programada.
- Nuevos análisis periódicos.
- Informes por email.
- Briefings de voz opcionales.

El checkout no debe bloquear la demo principal ni el primer diagnóstico.

### Demo

1. Completar un diagnóstico gratuito.
2. Pulsar `Activar monitorización`.
3. Crear una sesión real de checkout.
4. Abrir el checkout alojado de Dodo.
5. Mostrar el estado en el dashboard de Dodo.

### Riesgos

- Encaje menos natural con el track.
- Configuración comercial y de producto.
- Puede distraer del output principal.
- No debe implementarse antes de que la agencia funcione.

### Evidencia

- Checkout en vivo.
- Código que crea la sesión.
- Dashboard de Dodo Payments.
- Activación de monitorización asociada al estado del checkout.

### Referencias

- https://docs.dodopayments.com/developer-resources/express-adaptor
- https://docs.dodopayments.com/api-reference/checkout-sessions/get-checkouts

## Orden de implementación

1. Activar Wispr Flow y comenzar a dictar.
2. Completar el flujo principal con Supabase.
3. Integrar Linkup en el `Weather Specialist`.
4. Integrar ElevenLabs para el briefing dinámico.
5. Proteger el registro con Cloudflare Turnstile y Worker.
6. Evaluar tiempo y estabilidad.
7. Añadir Convex para estado vivo únicamente con aprobación explícita.
8. Añadir Dodo Payments únicamente cuando todo lo anterior funcione.

## Checklist de validación

- [ ] Wispr muestra al menos 500 palabras dictadas.
- [ ] El audio de ElevenLabs corresponde a una ejecución nueva.
- [ ] Linkup realiza una búsqueda nueva y las fuentes quedan en la traza.
- [ ] Turnstile protege realmente el registro mediante validación de servidor.
- [ ] Convex almacena estado real, no datos de ejemplo sin uso.
- [ ] Dodo abre un checkout real conectado con una capacidad del producto.
- [ ] Todas las integraciones pueden demostrarse desde sus dashboards.
- [ ] Ninguna integración afirma que se activaron válvulas o maquinaria.
- [ ] El flujo principal sigue completándose de extremo a extremo.
