# Documento de Diseño Técnico — M.A.T.I Frontend

## Visión General

M.A.T.I Frontend es una aplicación React que corre en un kiosko/tablet instalado en la ventanilla de un banco. Su propósito es permitir que un cliente sordo o con discapacidad auditiva se comunique en Lengua de Señas Colombiana (LSC) con un asesor bancario, traduciendo las señas a texto y voz en tiempo real.

El flujo principal es:

1. El asesor inicia la sesión de atención.
2. La cámara captura el video del cliente.
3. MediaPipe Hands detecta los landmarks de las manos en cada fotograma.
4. Los landmarks se envían al backend vía WebSocket.
5. El backend responde con el texto traducido y el nivel de confianza.
6. El Panel de Traducción muestra el resultado; el Motor de Voz puede reproducirlo.
7. El asesor finaliza la sesión cuando termina la atención.

### Decisiones de diseño clave

- **Sin estado en servidor para la UI**: todo el estado de sesión vive en React (Zustand). El backend es stateless desde la perspectiva del frontend.
- **WebSocket único por sesión**: se abre al iniciar la sesión y se cierra al finalizarla. No se reutiliza entre sesiones.
- **MediaPipe en Web Worker**: el procesamiento de landmarks se delega a un Web Worker para no bloquear el hilo principal y mantener la UI fluida.
- **Tailwind CSS con tokens de tema**: los modos estándar y alto contraste se implementan como variantes de tema CSS, no como lógica condicional en componentes.

---

## Arquitectura

```mermaid
graph TD
    subgraph Browser["Navegador (Kiosko/Tablet)"]
        UI["React UI\n(Componentes)"]
        Store["Estado Global\n(Zustand)"]
        Worker["Web Worker\nMediaPipe Hands"]
        WSConn["WebSocket Connector"]
        TTS["Motor de Voz\nWeb Speech API"]
    end

    Camera["Cámara del dispositivo"]
    Backend["Backend de Inferencia\n(WebSocket Server)"]

    Camera -->|"getUserMedia / WebRTC"| UI
    UI -->|"ImageData frames"| Worker
    Worker -->|"Landmarks 21pts × mano"| Store
    Store -->|"Landmarks JSON"| WSConn
    WSConn <-->|"WebSocket"| Backend
    Backend -->|"Traducción + confianza"| Store
    Store --> UI
    UI -->|"Texto activo"| TTS
```

### Capas de la aplicación

| Capa | Responsabilidad |
|------|----------------|
| **Presentación** | Componentes React, layout, estilos Tailwind |
| **Estado** | Zustand stores (sesión, traducción, conexión, accesibilidad) |
| **Procesamiento** | Web Worker con MediaPipe Hands |
| **Comunicación** | WebSocket Connector con reconexión automática |
| **Síntesis de voz** | Wrapper sobre Web Speech API |

---

## Componentes e Interfaces

### Árbol de componentes

```
App
├── SessionGate          ← pantalla de inicio / fin de sesión
│   └── StartSessionScreen
└── SessionLayout        ← layout activo durante la sesión
    ├── CameraFeed        ← zona izquierda (≥45% ancho)
    │   ├── VideoElement
    │   ├── LandmarkOverlay (canvas)
    │   └── HandStatusBadge
    ├── TranslationPanel  ← zona derecha
    │   ├── ActiveTranslation
    │   │   ├── TranslationText
    │   │   ├── ConfidenceIndicator
    │   │   ├── VoiceButton
    │   │   └── ManualCorrectionButton
    │   └── SessionHistory
    │       └── HistoryEntry[]
    │           ├── TimestampLabel
    │           ├── TranslationText
    │           ├── CorrectionBadge (condicional)
    │           ├── VoiceButton
    │           └── ManualCorrectionButton
    └── SystemStatusBar   ← panel de indicadores siempre visible
        ├── CameraStatusIndicator
        ├── WebSocketStatusIndicator
        └── HandDetectionStatusIndicator
```

### Interfaces de componentes principales

```typescript
// CameraFeed
interface CameraFeedProps {
  onLandmarksDetected: (landmarks: HandLandmarks[]) => void;
  onCameraError: (error: CameraError) => void;
}

// TranslationPanel
interface TranslationPanelProps {
  activeTranslation: Translation | null;
  history: HistoryEntry[];
  onManualCorrection: (id: string, correctedText: string) => void;
  onVoicePlay: (text: string) => void;
}

// SystemStatusBar
interface SystemStatusBarProps {
  cameraStatus: 'active' | 'no-permission' | 'disconnected';
  wsStatus: 'connected' | 'reconnecting' | 'disconnected';
  handStatus: 'detected' | 'no-signal';
}

// SessionGate
interface SessionGateProps {
  onSessionStart: () => void;
  onSessionEnd: () => void;
}
```

### Interfaces de módulos no-UI

```typescript
// WebSocket Connector
interface WSConnector {
  connect(sessionId: string): Promise<void>;
  disconnect(): void;
  sendLandmarks(payload: LandmarkPayload): void;
  onTranslation(handler: (result: TranslationResult) => void): void;
  onStatusChange(handler: (status: WSStatus) => void): void;
}

// MediaPipe Worker (mensajes postMessage)
type WorkerInMessage =
  | { type: 'INIT' }
  | { type: 'PROCESS_FRAME'; imageData: ImageData };

type WorkerOutMessage =
  | { type: 'READY' }
  | { type: 'LANDMARKS'; hands: HandLandmarks[] }
  | { type: 'NO_HANDS' }
  | { type: 'ERROR'; message: string };

// TTS Engine
interface TTSEngine {
  speak(text: string, lang?: string): void;
  stop(): void;
  isAvailable(): boolean;
  onStart(handler: () => void): void;
  onEnd(handler: () => void): void;
}
```

---

## Modelos de Datos

```typescript
// Landmark de una mano (MediaPipe)
interface HandLandmark {
  x: number;   // normalizado 0–1
  y: number;   // normalizado 0–1
  z: number;   // profundidad relativa
}

interface HandLandmarks {
  handedness: 'Left' | 'Right';
  landmarks: HandLandmark[]; // siempre 21 puntos
}

// Payload enviado al backend
interface LandmarkPayload {
  sessionId: string;
  timestamp: number;       // ms epoch
  hands: HandLandmarks[];  // 0, 1 o 2 manos
}

// Resultado recibido del backend
interface TranslationResult {
  sessionId: string;
  text: string;
  confidence: number;      // 0.0 – 1.0
  timestamp: number;
}

// Traducción activa en el panel
interface Translation {
  id: string;
  text: string;
  confidence: number;
  timestamp: number;
}

// Entrada del historial
interface HistoryEntry {
  id: string;
  originalText: string;
  displayText: string;       // puede ser el texto corregido
  confidence: number;
  timestamp: number;
  corrected: boolean;
  correctedAt?: number;
}

// Estado de sesión (Zustand)
interface SessionState {
  sessionId: string | null;
  isActive: boolean;
  startedAt: number | null;
  activeTranslation: Translation | null;
  history: HistoryEntry[];
}

// Estado de conexión (Zustand)
interface ConnectionState {
  wsStatus: 'connected' | 'reconnecting' | 'disconnected';
  reconnectAttempts: number;
  cameraStatus: 'active' | 'no-permission' | 'disconnected';
  handStatus: 'detected' | 'no-signal';
}

// Estado de accesibilidad (Zustand)
interface AccessibilityState {
  highContrast: boolean;
}

// Tipos de error de cámara
type CameraError =
  | { type: 'PERMISSION_DENIED' }
  | { type: 'DEVICE_NOT_FOUND' }
  | { type: 'DEVICE_DISCONNECTED' };
```

---

## Propiedades de Corrección

*Una propiedad es una característica o comportamiento que debe mantenerse verdadero en todas las ejecuciones válidas del sistema — esencialmente, una declaración formal sobre lo que el sistema debe hacer. Las propiedades sirven como puente entre las especificaciones legibles por humanos y las garantías de corrección verificables por máquinas.*

### Propiedad 1: Serialización de payload con integridad de sesión

*Para cualquier* `LandmarkPayload` válido generado durante una sesión activa, serializar el payload a JSON y deserializarlo debe producir un objeto equivalente al original, y el campo `sessionId` del payload debe coincidir con el identificador de la sesión activa.

**Valida: Requisitos 4.5, 4.6**

---

### Propiedad 2: Rango del indicador de confianza

*Para cualquier* valor de confianza en el rango `[0.0, 1.0]` recibido del backend, el `Indicador_Confianza` debe mostrar un valor entre `0%` y `100%` que sea matemáticamente correcto (`Math.round(confidence * 100)`).

**Valida: Requisito 3.3**

---

### Propiedad 3: Clasificación de confianza baja

*Para cualquier* valor de confianza, si el valor es menor a `0.7` el `Panel_Traduccion` debe aplicar el estilo de advertencia al texto; si el valor es mayor o igual a `0.7` no debe aplicar el estilo de advertencia.

**Valida: Requisito 3.4**

---

### Propiedad 4: Crecimiento del historial con cada traducción

*Para cualquier* secuencia de N traducciones recibidas del backend durante una sesión, el `Historial_Sesion` debe contener exactamente N−1 entradas y la `activeTranslation` debe ser la última traducción recibida.

**Valida: Requisito 3.5**

---

### Propiedad 5: Corrección preserva el texto original

*Para cualquier* corrección manual aplicada sobre una entrada del historial, después de confirmar la corrección: el campo `displayText` debe ser igual al texto corregido ingresado por el usuario, el campo `corrected` debe ser `true`, y el campo `originalText` debe ser idéntico al texto de la traducción automática original (nunca modificado).

**Valida: Requisitos 6.3, 6.4**

---

### Propiedad 6: Historial se vacía al iniciar nueva sesión

*Para cualquier* historial con N entradas (N ≥ 0), al iniciar una nueva sesión el `Historial_Sesion` debe contener exactamente 0 entradas.

**Valida: Requisito 5.6**

---

### Propiedad 7: Formato de timestamp en el historial

*Para cualquier* timestamp Unix válido asociado a una entrada del historial, la representación visual debe contener hora, minuto y segundo en formato `HH:MM:SS`.

**Valida: Requisito 5.3**

---

### Propiedad 8: Botones de voz en el historial

*Para cualquier* historial con N entradas (N ≥ 0), el componente `SessionHistory` debe renderizar exactamente N botones de reproducción de voz, uno por cada entrada.

**Valida: Requisito 7.7**

---

### Propiedad 9: Factor de escala en modo alto contraste

*Para cualquier* tamaño de fuente base configurado, al activar el `Modo_Alto_Contraste` el tamaño de fuente resultante en todos los componentes de texto debe ser exactamente `1.5 ×` el tamaño base.

**Valida: Requisito 8.3**

---

### Propiedad 10: Round-trip del modo alto contraste

*Para cualquier* estado de la UI, activar el `Modo_Alto_Contraste` y luego desactivarlo debe restaurar exactamente los valores originales de tamaño de fuente y paleta de colores.

**Valida: Requisito 8.4**

---

### Propiedad 11: Área de toque mínima en elementos interactivos

*Para cualquier* elemento interactivo (botón, campo de texto) renderizado por la `Interfaz_Kiosko`, sus dimensiones de área de toque deben ser ≥ 44 × 44 píxeles, independientemente del modo activo.

**Valida: Requisito 8.6**

---

### Propiedad 12: Etiquetas ARIA en elementos interactivos

*Para cualquier* elemento interactivo renderizado por la `Interfaz_Kiosko`, debe tener al menos uno de los atributos `aria-label`, `aria-labelledby` o `aria-describedby` con un valor no vacío.

**Valida: Requisito 8.7**

---

### Propiedad 13: Unicidad de identificadores de sesión

*Para cualquier* número N de sesiones cerradas (N ≥ 2), todos los identificadores de sesión generados deben ser únicos entre sí (sin colisiones).

**Valida: Requisito 9.6**

---

### Propiedad 14: Mapeo correcto de estados del sistema

*Para cualquier* combinación válida de valores de `cameraStatus`, `wsStatus` y `handStatus`, el `SystemStatusBar` debe mostrar exactamente el texto correspondiente a cada estado según la tabla de mapeo definida, y los indicadores en estado de error (`'no-permission'`, `'disconnected'`, `'no-signal'`) deben tener aplicado el estilo de alerta rojo.

**Valida: Requisitos 10.2, 10.3, 10.4, 10.6**

---

## Manejo de Errores

### Errores de cámara

| Condición | Comportamiento |
|-----------|---------------|
| Permiso denegado | Mostrar mensaje descriptivo; deshabilitar inicio de sesión hasta que se otorgue permiso |
| Dispositivo no encontrado | Mostrar mensaje de error; sugerir verificar conexión de cámara |
| Desconexión durante sesión | Mostrar banner de error; pausar procesamiento de landmarks; reanudar automáticamente si la cámara vuelve |

### Errores de WebSocket

| Condición | Comportamiento |
|-----------|---------------|
| Fallo de conexión inicial | Reintentar hasta 5 veces con intervalo de 3s; mostrar estado "Reconectando" |
| Desconexión durante sesión | Mismo mecanismo de reconexión; mostrar "Conexión perdida" en el panel |
| Agotamiento de reintentos | Mostrar mensaje de error crítico; solicitar asistencia técnica |
| Timeout de heartbeat | Tratar como desconexión inesperada e iniciar reconexión |

### Errores de MediaPipe

| Condición | Comportamiento |
|-----------|---------------|
| Fallo de inicialización del worker | Mostrar mensaje de error indicando requisitos mínimos del dispositivo |
| Error en procesamiento de frame | Loguear el error; continuar con el siguiente frame (no bloquear el pipeline) |

### Errores de Web Speech API

| Condición | Comportamiento |
|-----------|---------------|
| API no disponible | Ocultar botón de voz; mostrar nota informativa |
| Error durante síntesis | Restaurar botón a estado inactivo; no mostrar error al usuario |

### Estrategia general

- Los errores críticos (cámara, WebSocket) se reflejan en el `SystemStatusBar` con color rojo.
- Los errores no críticos (TTS) se manejan silenciosamente o con notas informativas.
- Nunca se bloquea la UI completa por un error parcial; cada módulo falla de forma independiente.
- Todos los errores se registran en la consola del navegador para diagnóstico.

---

## Estrategia de Testing

### Enfoque dual

La estrategia combina tests unitarios/de ejemplo con tests basados en propiedades (PBT) para lograr cobertura completa.

**Tests unitarios** — para comportamientos específicos, casos de error y flujos de UI:
- Flujos de inicio/cierre de sesión
- Comportamiento de reconexión WebSocket (con fake timers)
- Interacciones de corrección manual
- Comportamiento del Motor de Voz (con mock de speechSynthesis)
- Transiciones de estado de indicadores

**Tests de propiedades** — para invariantes universales sobre lógica de negocio:
- Serialización/deserialización de payloads
- Transformaciones de confianza
- Gestión del historial
- Accesibilidad (área de toque, ARIA)
- Unicidad de IDs de sesión

**Tests de integración** — para comportamientos que dependen de infraestructura:
- Pipeline MediaPipe (throughput, estructura de landmarks)
- Timing de WebSocket (conexión, heartbeat)
- Timing de actualización de UI

**Tests de smoke** — para verificaciones de layout y configuración:
- Presencia y dimensiones de componentes clave
- Configuración de CSS (overflow, font-size)

### Librería de PBT

Se usará **fast-check** (TypeScript/JavaScript) para los tests basados en propiedades.

```bash
npm install --save-dev fast-check
```

### Configuración de tests de propiedades

- Mínimo **100 iteraciones** por test de propiedad.
- Cada test debe referenciar la propiedad del documento de diseño con el tag:
  `// Feature: mati-frontend, Property N: <texto de la propiedad>`

### Ejemplo de test de propiedad

```typescript
import fc from 'fast-check';
import { serializeLandmarkPayload } from '../ws/connector';

// Feature: mati-frontend, Property 1: Serialización de payload con integridad de sesión
test('LandmarkPayload serialization round-trip', () => {
  fc.assert(
    fc.property(
      fc.record({
        sessionId: fc.uuid(),
        timestamp: fc.integer({ min: 0 }),
        hands: fc.array(
          fc.record({
            handedness: fc.constantFrom('Left', 'Right'),
            landmarks: fc.array(
              fc.record({ x: fc.float(), y: fc.float(), z: fc.float() }),
              { minLength: 21, maxLength: 21 }
            ),
          }),
          { maxLength: 2 }
        ),
      }),
      (payload) => {
        const serialized = serializeLandmarkPayload(payload);
        const deserialized = JSON.parse(serialized);
        expect(deserialized).toEqual(payload);
        expect(deserialized.sessionId).toBe(payload.sessionId);
      }
    ),
    { numRuns: 100 }
  );
});
```

### Cobertura objetivo

| Área | Tipo de test | Cobertura objetivo |
|------|-------------|-------------------|
| Lógica de estado (Zustand stores) | Unitario + Propiedad | 90% |
| Componentes React | Unitario + Snapshot | 80% |
| WebSocket Connector | Unitario + Integración | 85% |
| TTS Engine wrapper | Unitario | 80% |
| Accesibilidad | Propiedad + Smoke | 100% elementos interactivos |
| Flujos de sesión | Unitario + Integración | 90% |
