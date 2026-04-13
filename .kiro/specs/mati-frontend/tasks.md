# Plan de Implementación: M.A.T.I Frontend

## Visión General

Implementación incremental de la interfaz React para el kiosko M.A.T.I. Cada tarea construye sobre la anterior, comenzando por la estructura base y los modelos de datos, avanzando por los módulos de procesamiento y comunicación, y terminando con la integración completa de la UI.

## Tareas

- [x] 1. Configurar proyecto base y estructura de archivos
  - Inicializar proyecto React + TypeScript con Vite
  - Instalar dependencias: `zustand`, `tailwindcss`, `fast-check`, `@mediapipe/hands`
  - Configurar Tailwind con tokens de tema para modo estándar y alto contraste (variables CSS)
  - Crear estructura de carpetas: `components/`, `stores/`, `workers/`, `modules/ws/`, `modules/tts/`, `types/`
  - Definir todos los tipos e interfaces TypeScript del documento de diseño en `types/index.ts`
  - _Requisitos: 1.1, 3.1, 8.2, 8.3_

- [x] 2. Implementar stores Zustand
  - [x] 2.1 Implementar `SessionStore` (`sessionId`, `isActive`, `startedAt`, `activeTranslation`, `history`)
    - Incluir acciones: `startSession`, `endSession`, `addTranslation`, `applyCorrection`
    - `startSession` genera un `sessionId` único (UUID v4)
    - `endSession` limpia el historial y resetea el estado
    - _Requisitos: 9.1, 9.2, 9.5, 9.6, 5.6_

  - [x] 2.2 Escribir test de propiedad para unicidad de sessionId
    - **Propiedad 13: Unicidad de identificadores de sesión**
    - **Valida: Requisito 9.6**

  - [x] 2.3 Implementar `ConnectionStore` (`wsStatus`, `reconnectAttempts`, `cameraStatus`, `handStatus`)
    - Incluir acciones: `setWsStatus`, `setCameraStatus`, `setHandStatus`, `incrementReconnectAttempts`, `resetReconnectAttempts`
    - _Requisitos: 4.3, 10.2, 10.3, 10.4_

  - [x] 2.4 Implementar `AccessibilityStore` (`highContrast`)
    - Incluir acciones: `toggleHighContrast`, `setHighContrast`
    - Persistir preferencia durante la sesión activa
    - _Requisitos: 8.1, 8.4, 8.5_

  - [x] 2.5 Escribir test de propiedad para crecimiento del historial
    - **Propiedad 4: Crecimiento del historial con cada traducción**
    - **Valida: Requisito 3.5**

  - [x] 2.6 Escribir test de propiedad para corrección que preserva texto original
    - **Propiedad 5: Corrección preserva el texto original**
    - **Valida: Requisitos 6.3, 6.4**

  - [x] 2.7 Escribir test de propiedad para historial vacío al iniciar sesión
    - **Propiedad 6: Historial se vacía al iniciar nueva sesión**
    - **Valida: Requisito 5.6**

- [x] 3. Implementar WebSocket Connector
  - [x] 3.1 Crear módulo `modules/ws/connector.ts` con la interfaz `WSConnector`
    - Implementar `connect(sessionId)`, `disconnect()`, `sendLandmarks(payload)`, `onTranslation()`, `onStatusChange()`
    - Incluir lógica de heartbeat cada 30 segundos
    - Incluir lógica de reconexión automática: máximo 5 intentos con intervalo de 3 segundos
    - Serializar payloads a JSON incluyendo `sessionId` en cada mensaje
    - Al agotar reintentos, notificar estado `'disconnected'` definitivo
    - _Requisitos: 4.1, 4.2, 4.3, 4.4, 4.5, 4.6_

  - [x] 3.2 Escribir test de propiedad para serialización de payload
    - **Propiedad 1: Serialización de payload con integridad de sesión**
    - **Valida: Requisitos 4.5, 4.6**

  - [x] 3.3 Escribir tests unitarios para lógica de reconexión WebSocket
    - Usar fake timers para simular intervalos de reconexión
    - Verificar que se intenta exactamente 5 veces antes de fallar
    - _Requisitos: 4.3, 4.4_

- [x] 4. Checkpoint — Verificar stores y conector
  - Asegurarse de que todos los tests pasen. Consultar al usuario si surgen dudas.

- [x] 5. Implementar Web Worker de MediaPipe Hands
  - [x] 5.1 Crear `workers/mediapipe.worker.ts` con el protocolo de mensajes `WorkerInMessage` / `WorkerOutMessage`
    - Manejar mensajes `INIT`, `PROCESS_FRAME`
    - Emitir `READY`, `LANDMARKS`, `NO_HANDS`, `ERROR`
    - Inicializar `@mediapipe/hands` con `maxNumHands: 2`
    - Extraer 21 landmarks normalizados por mano detectada
    - Si la inicialización falla, emitir `ERROR` con mensaje descriptivo
    - _Requisitos: 2.1, 2.2, 2.3, 2.5_

  - [x] 5.2 Crear hook `useMediaPipeWorker` que gestione el ciclo de vida del worker
    - Inicializar el worker al montar, terminarlo al desmontar
    - Exponer función `processFrame(imageData: ImageData)` y estado `workerReady`
    - Actualizar `ConnectionStore.handStatus` según mensajes `LANDMARKS` / `NO_HANDS`
    - _Requisitos: 2.1, 2.4, 1.4, 1.5_

- [x] 6. Implementar TTS Engine
  - [x] 6.1 Crear módulo `modules/tts/engine.ts` con la interfaz `TTSEngine`
    - Implementar `speak(text, lang?)`, `stop()`, `isAvailable()`, `onStart()`, `onEnd()`
    - Usar `es-CO` como idioma por defecto
    - Si `speechSynthesis` no está disponible, `isAvailable()` retorna `false`
    - Al llamar `speak()` mientras hay reproducción activa, detener la actual e iniciar nueva
    - _Requisitos: 7.2, 7.3, 7.4, 7.5, 7.6_

  - [x] 6.2 Escribir tests unitarios para TTS Engine con mock de `speechSynthesis`
    - Verificar comportamiento cuando la API no está disponible
    - Verificar que `speak()` interrumpe reproducción activa
    - _Requisitos: 7.5, 7.6_

- [x] 7. Implementar componentes base de layout y sesión
  - [x] 7.1 Crear `components/SessionGate.tsx`
    - Mostrar `StartSessionScreen` con botón "Iniciar atención" cuando no hay sesión activa
    - Al activar el botón, llamar `SessionStore.startSession()` y conectar WebSocket
    - _Requisitos: 9.1, 9.2_

  - [x] 7.2 Crear `components/SessionLayout.tsx`
    - Layout de dos columnas: `CameraFeed` (≥45% ancho) a la izquierda, `TranslationPanel` a la derecha
    - Incluir botón "Finalizar atención" siempre visible
    - Al activar "Finalizar atención", mostrar diálogo de confirmación
    - Al confirmar, llamar `SessionStore.endSession()`, desconectar WebSocket, detener cámara
    - _Requisitos: 1.1, 3.1, 9.3, 9.4, 9.5_

  - [x] 7.3 Escribir tests unitarios para flujos de inicio y cierre de sesión
    - Verificar que el historial se limpia al cerrar sesión
    - Verificar que se solicita confirmación antes de cerrar
    - _Requisitos: 9.4, 9.5, 5.6_

- [x] 8. Implementar componente CameraFeed
  - [x] 8.1 Crear `components/CameraFeed.tsx`
    - Solicitar acceso a cámara con `getUserMedia`; iniciar stream en ≤3 segundos
    - Renderizar `<video>` con el stream activo
    - Enviar frames al worker vía `useMediaPipeWorker` a ≥15 fps
    - Manejar errores `PERMISSION_DENIED`, `DEVICE_NOT_FOUND`, `DEVICE_DISCONNECTED` y actualizar `ConnectionStore.cameraStatus`
    - _Requisitos: 1.1, 1.2, 1.6, 1.7, 2.1_

  - [x] 8.2 Crear `components/LandmarkOverlay.tsx` (canvas superpuesto)
    - Dibujar puntos y conexiones de landmarks sobre el video cuando se detectan manos
    - Limpiar el canvas cuando no hay manos detectadas
    - _Requisitos: 1.3_

  - [x] 8.3 Crear `components/HandStatusBadge.tsx`
    - Mostrar "Manos detectadas" cuando `handStatus === 'detected'`
    - Mostrar "Sin señal" cuando `handStatus === 'no-signal'` por más de 1 segundo
    - _Requisitos: 1.4, 1.5_

- [x] 9. Implementar Panel de Traducción e Historial
  - [x] 9.1 Crear `components/ActiveTranslation.tsx`
    - Mostrar texto de traducción activa con fuente ≥32px
    - Mostrar `ConfidenceIndicator` con valor `Math.round(confidence * 100)%`
    - Aplicar estilo de advertencia al texto cuando `confidence < 0.7`
    - Mostrar `VoiceButton` y `ManualCorrectionButton`
    - Actualizar en ≤200ms desde recepción del mensaje WebSocket
    - _Requisitos: 3.1, 3.2, 3.3, 3.4_

  - [x] 9.2 Escribir test de propiedad para rango del indicador de confianza
    - **Propiedad 2: Rango del indicador de confianza**
    - **Valida: Requisito 3.3**

  - [x] 9.3 Escribir test de propiedad para clasificación de confianza baja
    - **Propiedad 3: Clasificación de confianza baja**
    - **Valida: Requisito 3.4**

  - [x] 9.4 Crear `components/SessionHistory.tsx` con `components/HistoryEntry.tsx`
    - Mostrar entradas en orden cronológico ascendente con timestamp `HH:MM:SS`
    - Auto-scroll a la entrada más reciente al agregar nueva entrada
    - Área de scroll vertical cuando el contenido supera el área visible
    - Mostrar `CorrectionBadge` en entradas corregidas
    - Mostrar `VoiceButton` individual por cada entrada
    - _Requisitos: 5.1, 5.2, 5.3, 5.4, 7.7_

  - [x] 9.5 Escribir test de propiedad para formato de timestamp
    - **Propiedad 7: Formato de timestamp en el historial**
    - **Valida: Requisito 5.3**

  - [x] 9.6 Escribir test de propiedad para botones de voz en el historial
    - **Propiedad 8: Botones de voz en el historial**
    - **Valida: Requisito 7.7**

- [x] 10. Implementar corrección manual
  - [x] 10.1 Crear `components/ManualCorrectionModal.tsx`
    - Campo de texto editable precargado con el texto de la traducción actual
    - Botones "Confirmar" y "Cancelar"
    - Al confirmar: llamar `SessionStore.applyCorrection(id, correctedText)`
    - Al cancelar: cerrar sin modificar el estado
    - Accesible desde `ActiveTranslation` y desde cada `HistoryEntry`
    - _Requisitos: 6.1, 6.2, 6.3, 6.4, 6.5_

  - [x] 10.2 Escribir tests unitarios para flujo de corrección manual
    - Verificar que cancelar no modifica el texto original
    - Verificar que confirmar marca la entrada como corregida y preserva `originalText`
    - _Requisitos: 6.4, 6.5_

- [x] 11. Implementar SystemStatusBar
  - [x] 11.1 Crear `components/SystemStatusBar.tsx` con indicadores `CameraStatusIndicator`, `WebSocketStatusIndicator`, `HandDetectionStatusIndicator`
    - Mapear `cameraStatus` → "Activa" / "Sin permiso" / "Desconectada"
    - Mapear `wsStatus` → "Conectado" / "Reconectando" / "Sin conexión"
    - Mapear `handStatus` → "Manos detectadas" / "Sin señal"
    - Aplicar color de alerta rojo a indicadores en estado de error
    - Actualizar en ≤500ms ante cambios de estado
    - _Requisitos: 10.1, 10.2, 10.3, 10.4, 10.5, 10.6_

  - [x] 11.2 Escribir test de propiedad para mapeo de estados del sistema
    - **Propiedad 14: Mapeo correcto de estados del sistema**
    - **Valida: Requisitos 10.2, 10.3, 10.4, 10.6**

- [x] 12. Checkpoint — Verificar integración de componentes principales
  - Asegurarse de que todos los tests pasen. Consultar al usuario si surgen dudas.

- [~] 13. Implementar accesibilidad y modo alto contraste
  - [x] 13.1 Configurar variables CSS de Tailwind para modo alto contraste
    - Definir clase `high-contrast` en el elemento raíz que sobreescriba tokens de color (relación ≥7:1)
    - Definir variable `--font-scale` que multiplique el tamaño base por `1.5` en modo alto contraste
    - Aplicar `--font-scale` a todos los componentes de texto
    - _Requisitos: 8.2, 8.3_

  - [x] 13.2 Conectar `AccessibilityStore` con el DOM
    - Al activar `highContrast`, agregar clase `high-contrast` al `<html>` o elemento raíz
    - Al desactivar, remover la clase y restaurar valores originales
    - _Requisitos: 8.2, 8.4_

  - [ ] 13.3 Agregar botón de activación de `Modo_Alto_Contraste` visible en todo momento durante la sesión
    - _Requisito: 8.1_

  - [ ] 13.4 Auditar y garantizar área de toque mínima de 44×44px en todos los elementos interactivos
    - Aplicar `min-w-[44px] min-h-[44px]` a todos los botones y campos de texto
    - _Requisito: 8.6_

  - [ ] 13.5 Agregar atributos ARIA a todos los elementos interactivos
    - Cada botón y campo de texto debe tener `aria-label`, `aria-labelledby` o `aria-describedby` con valor no vacío
    - _Requisito: 8.7_

  - [ ] 13.6 Escribir test de propiedad para factor de escala en modo alto contraste
    - **Propiedad 9: Factor de escala en modo alto contraste**
    - **Valida: Requisito 8.3**

  - [ ] 13.7 Escribir test de propiedad para round-trip del modo alto contraste
    - **Propiedad 10: Round-trip del modo alto contraste**
    - **Valida: Requisito 8.4**

  - [ ] 13.8 Escribir test de propiedad para área de toque mínima
    - **Propiedad 11: Área de toque mínima en elementos interactivos**
    - **Valida: Requisito 8.6**

  - [ ] 13.9 Escribir test de propiedad para etiquetas ARIA
    - **Propiedad 12: Etiquetas ARIA en elementos interactivos**
    - **Valida: Requisito 8.7**

- [x] 14. Integración final y cableado de módulos
  - [ ] 14.1 Conectar `useMediaPipeWorker` con `CameraFeed` y el flujo de envío de landmarks al WebSocket
    - Al recibir landmarks del worker, llamar `WSConnector.sendLandmarks(payload)` con el `sessionId` activo
    - Verificar que el envío ocurre en ≤50ms desde la detección
    - _Requisitos: 2.4, 4.5, 4.6_

  - [ ] 14.2 Conectar `WSConnector.onTranslation` con `SessionStore.addTranslation`
    - Al recibir `TranslationResult`, actualizar `activeTranslation` y mover la anterior al historial
    - Verificar que la UI se actualiza en ≤200ms
    - _Requisitos: 3.2, 3.5_

  - [ ] 14.3 Conectar `TTSEngine` con `VoiceButton` en `ActiveTranslation` y en cada `HistoryEntry`
    - Si `TTSEngine.isAvailable()` es `false`, ocultar botones de voz y mostrar nota informativa
    - _Requisitos: 7.1, 7.2, 7.6_

  - [ ] 14.4 Conectar `ConnectionStore` con `SystemStatusBar` y con los mensajes de error en `CameraFeed` y `TranslationPanel`
    - Mostrar "Conexión perdida" en `TranslationPanel` cuando `wsStatus !== 'connected'`
    - _Requisitos: 3.6, 10.1_

  - [ ] 14.5 Escribir tests de integración para el pipeline completo
    - Simular recepción de mensaje WebSocket y verificar actualización de `activeTranslation` e historial
    - Simular desconexión WebSocket y verificar indicadores de estado
    - _Requisitos: 3.2, 3.5, 3.6, 4.3_

- [ ] 15. Checkpoint final — Verificar todos los tests y flujos
  - Asegurarse de que todos los tests pasen. Consultar al usuario si surgen dudas.

## Notas

- Las tareas marcadas con `*` son opcionales y pueden omitirse para un MVP más rápido.
- Cada tarea referencia requisitos específicos para trazabilidad.
- Los tests de propiedades usan **fast-check** con mínimo 100 iteraciones y el tag `// Feature: mati-frontend, Property N: <texto>`.
- Los checkpoints garantizan validación incremental antes de avanzar a la siguiente fase.
- El diseño usa TypeScript + React + Zustand + Tailwind CSS; todos los ejemplos de código deben seguir estas tecnologías.
