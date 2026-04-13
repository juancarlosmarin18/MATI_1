# Documento de Requisitos

## Introducción

M.A.T.I (Modelo Asistido de Traducción Inclusiva) es un sistema de inteligencia artificial que traduce Lengua de Señas Colombiana (LSC) a texto y voz en tiempo real. El frontend descrito en este documento corresponde a la interfaz de kiosko/tablet instalada en la ventanilla de un banco, orientada hacia el cliente sordo o con discapacidad auditiva mientras el asesor bancario opera desde el otro lado del escritorio.

El sistema captura el video de las manos del cliente mediante cámara, procesa los gestos con MediaPipe Hands, envía los datos al backend de inferencia vía WebSockets, y presenta la traducción resultante en texto grande y legible, con opción de reproducción de voz para el asesor.

---

## Glosario

- **M.A.T.I**: Modelo Asistido de Traducción Inclusiva. Sistema completo de traducción LSC → texto/voz.
- **Interfaz_Kiosko**: Aplicación React que corre en el dispositivo tablet/kiosko en la ventanilla bancaria.
- **Feed_Camara**: Componente que muestra el stream de video en tiempo real capturado por la cámara del dispositivo.
- **Motor_Deteccion**: Módulo basado en MediaPipe Hands que analiza los fotogramas del video y detecta landmarks de manos.
- **Panel_Traduccion**: Componente que muestra el texto traducido resultante de la inferencia del modelo.
- **Indicador_Confianza**: Elemento visual que muestra el porcentaje de confianza de la última traducción (0–100%).
- **Historial_Sesion**: Registro cronológico de todas las traducciones producidas durante la sesión activa.
- **Motor_Voz**: Módulo basado en Web Speech API que convierte texto a voz audible.
- **Conector_WebSocket**: Módulo que gestiona la conexión bidireccional con el backend de inferencia.
- **Modo_Alto_Contraste**: Configuración visual que aumenta el contraste de colores para mejorar la legibilidad.
- **Sesion**: Período de interacción continua entre un cliente y un asesor, desde que se inicia hasta que se cierra explícitamente.
- **LSC**: Lengua de Señas Colombiana.
- **Asesor**: Empleado bancario que atiende al cliente desde el otro lado del escritorio.
- **Cliente**: Persona sorda o con discapacidad auditiva que interactúa con el kiosko.

---

## Requisitos

### Requisito 1: Visualización del feed de cámara en tiempo real

**Historia de usuario:** Como Cliente, quiero ver mi propia imagen en la pantalla mientras hago señas, para confirmar que la cámara me está capturando correctamente.

#### Criterios de aceptación

1. THE Interfaz_Kiosko SHALL mostrar el Feed_Camara en la zona izquierda del layout ocupando al menos el 45% del ancho de la pantalla.
2. WHEN el dispositivo tiene una cámara disponible y el usuario otorga permiso de acceso, THE Feed_Camara SHALL iniciar la transmisión de video en un máximo de 3 segundos.
3. WHEN el Motor_Deteccion identifica landmarks de manos en el fotograma, THE Feed_Camara SHALL superponer una visualización de los puntos y conexiones de los landmarks sobre la imagen en tiempo real.
4. WHEN no se detectan manos en el fotograma durante más de 1 segundo, THE Interfaz_Kiosko SHALL mostrar el indicador de estado "Sin señal" en el Feed_Camara.
5. WHEN se detectan manos en el fotograma, THE Interfaz_Kiosko SHALL mostrar el indicador de estado "Manos detectadas" en el Feed_Camara.
6. IF el acceso a la cámara es denegado por el usuario o el sistema operativo, THEN THE Interfaz_Kiosko SHALL mostrar un mensaje de error descriptivo indicando que se requiere permiso de cámara para operar.
7. IF la cámara se desconecta durante una sesión activa, THEN THE Interfaz_Kiosko SHALL mostrar un mensaje de error y detener el procesamiento de señas hasta que la cámara sea restaurada.

---

### Requisito 2: Detección de manos con MediaPipe Hands

**Historia de usuario:** Como Cliente, quiero que el sistema detecte mis manos con precisión, para que mis señas sean capturadas correctamente antes de ser traducidas.

#### Criterios de aceptación

1. THE Motor_Deteccion SHALL procesar cada fotograma del Feed_Camara a una tasa mínima de 15 fotogramas por segundo.
2. WHEN el Motor_Deteccion procesa un fotograma, THE Motor_Deteccion SHALL extraer los 21 landmarks de cada mano detectada en coordenadas normalizadas (x, y, z).
3. THE Motor_Deteccion SHALL detectar simultáneamente hasta 2 manos en el mismo fotograma.
4. WHEN el Motor_Deteccion extrae landmarks de un fotograma, THE Conector_WebSocket SHALL enviar los datos de landmarks al backend en un máximo de 50 milisegundos.
5. IF el Motor_Deteccion no puede inicializarse por falta de recursos del dispositivo, THEN THE Interfaz_Kiosko SHALL mostrar un mensaje de error indicando que el dispositivo no cumple los requisitos mínimos.

---

### Requisito 3: Traducción en tiempo real y Panel de Traducción

**Historia de usuario:** Como Asesor, quiero ver el texto traducido de las señas del cliente en tiempo real y en tamaño grande, para entender lo que el cliente comunica sin necesidad de intermediarios.

#### Criterios de aceptación

1. THE Panel_Traduccion SHALL ocupar la zona derecha del layout con un tamaño de fuente mínimo de 32px para el texto de traducción activa.
2. WHEN el backend envía un resultado de traducción vía WebSocket, THE Panel_Traduccion SHALL mostrar el texto traducido en un máximo de 200 milisegundos desde la recepción del mensaje.
3. WHEN se muestra una traducción, THE Indicador_Confianza SHALL mostrar el porcentaje de confianza asociado a esa traducción con un valor entre 0% y 100%.
4. WHILE el Indicador_Confianza muestra un valor menor al 70%, THE Panel_Traduccion SHALL resaltar visualmente el texto traducido con un color de advertencia para indicar baja confianza.
5. WHEN el backend envía una nueva traducción, THE Panel_Traduccion SHALL reemplazar el texto activo y agregar la traducción anterior al Historial_Sesion.
6. IF la conexión WebSocket se interrumpe durante una sesión activa, THEN THE Interfaz_Kiosko SHALL mostrar un indicador de "Conexión perdida" y suspender la visualización de nuevas traducciones hasta que la conexión sea restaurada.

---

### Requisito 4: Conexión WebSocket con el backend

**Historia de usuario:** Como sistema, quiero mantener una conexión estable con el backend de inferencia, para garantizar la transmisión continua de datos de señas y resultados de traducción.

#### Criterios de aceptación

1. WHEN la Interfaz_Kiosko se carga, THE Conector_WebSocket SHALL establecer una conexión con el backend en un máximo de 5 segundos.
2. WHILE la conexión WebSocket está activa, THE Conector_WebSocket SHALL enviar un mensaje de heartbeat al backend cada 30 segundos para mantener la conexión viva.
3. IF la conexión WebSocket se cierra inesperadamente, THEN THE Conector_WebSocket SHALL intentar reconectarse automáticamente con un intervalo de espera de 3 segundos entre intentos, hasta un máximo de 5 intentos consecutivos.
4. IF el Conector_WebSocket agota los 5 intentos de reconexión sin éxito, THEN THE Interfaz_Kiosko SHALL mostrar un mensaje de error indicando que el servicio no está disponible y solicitar asistencia técnica.
5. THE Conector_WebSocket SHALL serializar los datos de landmarks en formato JSON antes de enviarlos al backend.
6. FOR ALL mensajes enviados por el Conector_WebSocket, THE Conector_WebSocket SHALL incluir un identificador único de sesión para que el backend asocie los datos al contexto correcto (propiedad de round-trip: el backend devuelve el mismo identificador de sesión en la respuesta).

---

### Requisito 5: Historial de la sesión

**Historia de usuario:** Como Asesor, quiero ver el historial de todas las traducciones de la sesión actual, para poder revisar lo que el cliente comunicó anteriormente sin perder el contexto de la conversación.

#### Criterios de aceptación

1. THE Historial_Sesion SHALL mostrar todas las traducciones de la sesión activa en orden cronológico ascendente.
2. WHEN se agrega una nueva entrada al Historial_Sesion, THE Historial_Sesion SHALL hacer scroll automático hasta la entrada más reciente.
3. THE Historial_Sesion SHALL mostrar la marca de tiempo (hora:minuto:segundo) de cada entrada de traducción.
4. WHEN el Historial_Sesion contiene más entradas de las que caben en el área visible, THE Historial_Sesion SHALL ser desplazable verticalmente mediante scroll.
5. WHEN el usuario activa el botón de corrección manual sobre una entrada del Historial_Sesion, THE Historial_Sesion SHALL permitir editar el texto de esa entrada y marcarla visualmente como "corregida manualmente".
6. WHEN se inicia una nueva Sesion, THE Historial_Sesion SHALL vaciarse y comenzar desde cero.

---

### Requisito 6: Corrección manual de traducciones

**Historia de usuario:** Como Asesor, quiero poder corregir manualmente una traducción incorrecta, para mantener la precisión del registro de la conversación cuando el modelo comete errores.

#### Criterios de aceptación

1. THE Interfaz_Kiosko SHALL mostrar un botón de corrección manual accesible desde el Panel_Traduccion y desde cada entrada del Historial_Sesion.
2. WHEN el usuario activa el botón de corrección manual, THE Panel_Traduccion SHALL presentar un campo de texto editable con el contenido de la traducción actual precargado.
3. WHEN el usuario confirma una corrección manual, THE Historial_Sesion SHALL registrar el texto corregido y marcarlo con una etiqueta visual de "Corregido".
4. WHEN el usuario confirma una corrección manual, THE Interfaz_Kiosko SHALL conservar también el texto original de la traducción automática en el registro del Historial_Sesion para referencia futura.
5. IF el usuario cancela la corrección manual sin guardar cambios, THEN THE Panel_Traduccion SHALL restaurar el texto de traducción original sin modificaciones.

---

### Requisito 7: Reproducción de voz (texto a voz)

**Historia de usuario:** Como Asesor, quiero escuchar en voz alta el texto traducido, para entender la comunicación del cliente sin necesidad de leer la pantalla constantemente.

#### Criterios de aceptación

1. THE Interfaz_Kiosko SHALL mostrar un botón de reproducción de voz en el Panel_Traduccion.
2. WHEN el usuario activa el botón de reproducción de voz, THE Motor_Voz SHALL sintetizar y reproducir el texto activo del Panel_Traduccion en español colombiano.
3. WHILE el Motor_Voz está reproduciendo audio, THE Interfaz_Kiosko SHALL mostrar un indicador visual de reproducción activa en el botón de voz.
4. WHEN el Motor_Voz termina de reproducir el texto, THE Interfaz_Kiosko SHALL restaurar el botón de voz a su estado inactivo.
5. WHEN el usuario activa el botón de reproducción de voz mientras el Motor_Voz ya está reproduciendo, THE Motor_Voz SHALL detener la reproducción actual e iniciar una nueva reproducción desde el inicio del texto activo.
6. IF el Motor_Voz no está disponible en el navegador, THEN THE Interfaz_Kiosko SHALL ocultar el botón de reproducción de voz y mostrar una nota indicando que la función de voz no está soportada en este dispositivo.
7. WHERE el Historial_Sesion está visible, THE Interfaz_Kiosko SHALL mostrar un botón de reproducción de voz individual por cada entrada del historial.

---

### Requisito 8: Accesibilidad — Modo de alto contraste y texto grande

**Historia de usuario:** Como Cliente con baja visión, quiero activar un modo de alto contraste y texto grande, para poder leer la interfaz con mayor facilidad.

#### Criterios de aceptación

1. THE Interfaz_Kiosko SHALL incluir un botón de activación del Modo_Alto_Contraste visible en todo momento durante la sesión.
2. WHEN el usuario activa el Modo_Alto_Contraste, THE Interfaz_Kiosko SHALL aplicar una paleta de colores con una relación de contraste mínima de 7:1 entre texto y fondo en todos los componentes visibles.
3. WHEN el usuario activa el Modo_Alto_Contraste, THE Interfaz_Kiosko SHALL aumentar el tamaño de fuente base en un 50% respecto al tamaño estándar en todos los componentes de texto.
4. WHEN el usuario desactiva el Modo_Alto_Contraste, THE Interfaz_Kiosko SHALL restaurar la paleta de colores y tamaños de fuente estándar.
5. THE Interfaz_Kiosko SHALL persistir la preferencia de Modo_Alto_Contraste durante toda la Sesion activa.
6. THE Interfaz_Kiosko SHALL garantizar que todos los elementos interactivos (botones, campos de texto) tengan un área de toque mínima de 44x44 píxeles, independientemente del modo activo.
7. THE Interfaz_Kiosko SHALL proveer etiquetas ARIA descriptivas en todos los elementos interactivos para compatibilidad con tecnologías de asistencia.

---

### Requisito 9: Gestión de sesión

**Historia de usuario:** Como Asesor, quiero iniciar y cerrar sesiones de atención de forma explícita, para que el historial de cada cliente sea independiente y no se mezclen conversaciones.

#### Criterios de aceptación

1. THE Interfaz_Kiosko SHALL mostrar una pantalla de inicio de sesión con un botón de "Iniciar atención" antes de activar la cámara o el procesamiento de señas.
2. WHEN el Asesor activa el botón "Iniciar atención", THE Interfaz_Kiosko SHALL iniciar la Sesion, activar el Feed_Camara y establecer la conexión WebSocket.
3. THE Interfaz_Kiosko SHALL mostrar un botón de "Finalizar atención" visible en todo momento durante la Sesion activa.
4. WHEN el Asesor activa el botón "Finalizar atención", THE Interfaz_Kiosko SHALL solicitar confirmación antes de cerrar la Sesion.
5. WHEN el Asesor confirma el cierre de la Sesion, THE Interfaz_Kiosko SHALL detener el Feed_Camara, cerrar la conexión WebSocket, limpiar el Historial_Sesion y regresar a la pantalla de inicio.
6. WHEN se cierra una Sesion, THE Interfaz_Kiosko SHALL generar un identificador único para esa sesión y enviarlo al backend para el registro de la interacción.

---

### Requisito 10: Indicadores de estado del sistema

**Historia de usuario:** Como Asesor, quiero ver en todo momento el estado del sistema (cámara, conexión, detección), para saber si el sistema está funcionando correctamente o si hay algún problema.

#### Criterios de aceptación

1. THE Interfaz_Kiosko SHALL mostrar un panel de indicadores de estado del sistema visible en todo momento durante la Sesion activa.
2. THE Interfaz_Kiosko SHALL mostrar el estado de la cámara con los valores posibles: "Activa", "Sin permiso" o "Desconectada".
3. THE Interfaz_Kiosko SHALL mostrar el estado de la conexión WebSocket con los valores posibles: "Conectado", "Reconectando" o "Sin conexión".
4. THE Interfaz_Kiosko SHALL mostrar el estado de detección de manos con los valores posibles: "Manos detectadas" o "Sin señal".
5. WHEN cualquier indicador de estado cambia de valor, THE Interfaz_Kiosko SHALL actualizar el indicador correspondiente en un máximo de 500 milisegundos.
6. WHILE algún indicador de estado muestra un valor de error ("Sin permiso", "Desconectada", "Sin conexión"), THE Interfaz_Kiosko SHALL resaltar ese indicador con un color de alerta rojo para llamar la atención del Asesor.
