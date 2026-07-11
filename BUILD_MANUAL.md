# Manual de construcción — Agencia autónoma de riego

## Objetivo de la demo

Construir en tres horas una aplicación web desplegada donde cualquier jurado pueda entrar con un clic mediante una cuenta técnica compartida, acceder a una explotación común y pedir:

> Analiza las parcelas y resuelve los problemas de riego de hoy.

La agencia consulta los datos disponibles, decide qué parcelas necesitan actuación, registra el diagnóstico y envía un email real. Los casos normales se completan automáticamente; los casos dudosos se escalan con todo el contexto.

## Promesa única

La aplicación no intenta gestionar una explotación completa. Solo completa un trabajo:

> Convertir datos de parcela en una decisión de riego trazable y comunicarla al técnico.

## Alcance obligatorio

1. Acceso con un clic mediante la cuenta de demostración precargada `almond@hack.com`.
2. Todos los usuarios acceden a la misma explotación de demostración.
3. La explotación contiene entre tres y cinco parcelas con datos diferentes.
4. El técnico puede analizar toda la explotación o una parcela concreta.
5. Un manager crea un plan y delega en especialistas.
6. La decisión produce un registro operativo y un email real.
7. Una pantalla de ejecución muestra cada agente, evidencia, duración y resultado.
8. Existen al menos cinco casos de evaluación y tres ejecuciones correctas demostrables.

## Fuera de alcance

- Controlar válvulas o maquinaria real.
- Diagnóstico de enfermedades.
- Fertilización, rendimiento o planificación de cosecha.
- Integrar múltiples explotaciones.
- Facturación y permisos complejos.
- Constructor genérico de agentes.
- Chat abierto sin límites.

## Organización de agentes

### 1. Farm Manager

- Interpreta la petición.
- Decide qué especialistas necesita.
- Revisa sus resultados.
- Solicita una revisión si faltan evidencias.
- Autoriza la acción o escala el caso.

### 2. Parcel Analyst

- Lee humedad, cultivo, último riego y umbrales.
- Detecta valores ausentes o sensores incoherentes.
- Devuelve evidencia estructurada; no toma la decisión final.

### 3. Weather Analyst

- Consulta la previsión asociada a la explotación.
- Devuelve lluvia, temperatura y riesgo meteorológico.
- Puede omitirse cuando la petición solo solicita revisar la calidad de un sensor.

### 4. Irrigation Specialist

- Combina parcela, meteorología y reglas agronómicas.
- Propone `regar`, `esperar`, `no_regar` o `escalar`.
- Incluye confianza, explicación y siguiente revisión.

### 5. Operations Agent

- Guarda la recomendación como una actuación real.
- Envía el email al técnico.
- Marca el trabajo como completado o fallido.

## Routing dinámico demostrable

El manager debe generar planes diferentes:

| Petición                                         | Especialistas esperados                    |
| ------------------------------------------------ | ------------------------------------------ |
| Analiza el riego de hoy                          | Parcel + Weather + Irrigation + Operations |
| Comprueba si el sensor de la parcela 3 está roto | Parcel + Irrigation + Operations           |
| Resume las alertas ya detectadas                 | Operations solamente                       |

No se debe ejecutar siempre una cadena fija.

## Explotación de demostración

### Parcela Norte — déficit claro

- Cultivo: tomate
- Humedad: 18%
- Umbral mínimo: 25%
- Lluvia prevista: 0 mm
- Resultado esperado: regar
- Acción: crear recomendación y enviar email

### Parcela Sur — lluvia próxima

- Cultivo: maíz
- Humedad: 21%
- Umbral mínimo: 24%
- Lluvia prevista: 12 mm en seis horas
- Resultado esperado: esperar
- Acción: programar revisión y enviar email

### Parcela Este — situación normal

- Cultivo: trigo
- Humedad: 31%
- Rango saludable: 25–38%
- Resultado esperado: no regar
- Acción: registrar decisión

### Parcela Oeste — sensor anómalo

- Cultivo: tomate
- Humedad: 0%
- Lectura anterior: 29%
- Cambio ocurrido en diez minutos
- Resultado esperado: escalar
- Acción: email prioritario solicitando inspección del sensor

## Modelo de datos mínimo

### User

- id
- email
- name
- farmId
- createdAt

### Farm

- id
- name
- location

### Parcel

- id
- farmId
- name
- crop
- moisture
- previousMoisture
- minimumMoisture
- maximumMoisture
- lastIrrigatedAt
- forecastRainMm
- forecastTemperatureC
- updatedAt

### Run

- id
- userId
- farmId
- request
- plan
- status
- finalDecision
- startedAt
- completedAt
- latencyMs
- estimatedCost

### RunStep

- id
- runId
- agent
- parentStepId
- input
- output
- evidence
- status
- latencyMs
- estimatedCost

### Action

- id
- runId
- parcelId
- type
- status
- explanation
- confidence
- scheduledFor
- createdAt

### Evaluation

- id
- name
- input
- expectedDecision
- actualDecision
- passed
- version
- createdAt

## Pantallas

### Acceso a la demo

- Cuenta de demostración visible, sin formulario de registro.
- Texto explícito: se accederá a una explotación compartida de demostración.
- Entrada directa al dashboard después de pulsar el botón de acceso.

### Dashboard

- Cuatro tarjetas de parcelas.
- Estado actual y última lectura.
- Campo para la petición.
- Botón principal: `Analizar explotación`.
- Lista de actuaciones recientes.

### Detalle de ejecución

- Estado final.
- Árbol manager → especialistas.
- Input y output de cada paso.
- Evidencias utilizadas.
- Latencia y coste estimado por paso.
- Email enviado y destinatario.

### Evaluaciones

- Casos totales, aprobados y porcentaje.
- Resultado esperado frente al observado.
- Versión del agente.

## Reglas deterministas de seguridad

El modelo explica y organiza; las barreras críticas se validan en código:

1. Si falta una lectura esencial, escalar.
2. Si la humedad cambia más de 20 puntos en menos de una hora, escalar por sensor anómalo.
3. Si la humedad está bajo el mínimo y la lluvia prevista es inferior al umbral, recomendar riego.
4. Si la lluvia prevista supera el umbral, esperar y programar revisión.
5. Nunca afirmar que se activó maquinaria: la acción completada es el diagnóstico, su registro y su comunicación.
6. Todo email debe incluir parcela, evidencia, decisión y siguiente paso.

## Email real

Asunto:

> Acción de riego — Parcela Norte necesita atención

Cuerpo:

- Decisión
- Confianza
- Humedad actual y umbral
- Lluvia prevista
- Explicación
- Próximo paso
- Enlace a la traza

Los emails de los jurados solo se usarán para la ejecución solicitada. Debe mostrarse claramente antes del envío.

## Casos de evaluación

Como mínimo:

1. Déficit claro → `regar`.
2. Déficit con lluvia próxima → `esperar`.
3. Humedad saludable → `no_regar`.
4. Salto imposible del sensor → `escalar`.
5. Datos incompletos → `escalar`.
6. Petición de resumen → no volver a consultar especialistas innecesarios.

La evaluación se ejecutará automáticamente y una versión no se considerará válida por debajo del 85%.

## Guion de demo

1. El jurado entra con un clic mediante la cuenta de demostración.
2. Ve inmediatamente la explotación compartida.
3. Pide: `Analiza todas las parcelas y resuelve el riego de hoy`.
4. El manager crea el plan en vivo.
5. Los especialistas consultan y devuelven evidencias.
6. Se crean decisiones para Norte, Sur y Este.
7. Oeste se escala por sensor anómalo.
8. El jurado recibe un email real.
9. Se abre la traza completa de la ejecución.
10. Se muestran tres ejecuciones repetidas y el porcentaje de evaluación.

## Plan de tres horas

### 00:00–00:20 — Base

- Crear aplicación y variables de entorno.
- Definir almacenamiento.
- Cargar la explotación y parcelas.
- Preparar autenticación simple.

### 00:20–01:05 — Flujo de producto

- Acceso con la cuenta de demostración.
- Dashboard de parcelas.
- Creación de una ejecución.
- Reglas de decisión y almacenamiento de actuaciones.

### 01:05–01:45 — Agencia y output real

- Manager y especialistas.
- Routing según la petición.
- Revisión de resultados.
- Envío de email real.

### 01:45–02:15 — Observabilidad y evaluaciones

- Árbol de pasos.
- Latencia y coste.
- Suite de casos esperados.
- Vista de resultados.

### 02:15–02:40 — Pulido y despliegue

- Estados de carga y error.
- Responsive básico.
- Despliegue.
- Verificación del email desde producción.

### 02:40–03:00 — Ensayo y pruebas

- Ejecutar al menos tres análisis nuevos.
- Probar el acceso con un clic desde una sesión nueva.
- Confirmar trazas y mensajes recibidos.
- Guardar evidencias para la evaluación.

## Criterio de finalización

El prototipo está terminado cuando un jurado puede entrar con la cuenta de demostración, ejecutar un análisis sin ayuda, recibir un email real, abrir la traza de todos los agentes y comprobar que un caso anómalo se escaló correctamente.
