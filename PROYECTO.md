# Si te ríes, pierdes (nombre provisional)

Juego web para ver videos de YouTube en grupo, con cámaras. Quien se ríe, pierde.

## Decisiones

- Todo en JavaScript, sin instalar nada. Los jugadores entran desde el navegador (PC o celular).
- La página web solo sirve los archivos y conecta a los jugadores (señalización).
- El anfitrión hospeda la sala en una pestaña de su PC. Si la cierra, la sala termina.
- Los videos son solo de YouTube. No se suben ni se guardan archivos.
- La detección de risa corre en el dispositivo de cada jugador.

## Tecnología

| Parte | Herramienta |
|---|---|
| Página | React (JavaScript) + Vite, publicada en un hosting estático con HTTPS |
| Conexión entre jugadores | WebRTC con PeerJS (usar su servidor gratuito al inicio) |
| Videos | YouTube IFrame Player API |
| Detección de risa | MediaPipe Face Landmarker (versión web) |

Se necesita Node.js para desarrollar; los jugadores no instalan nada.

```powershell
npm create vite@latest si-te-ries -- --template react
```

Dentro de la carpeta `si-te-ries`: `npm install`, `npm install peerjs @mediapipe/tasks-vision` y `npm run dev`. Para publicar, `npm run build` y subir la carpeta `dist`.

Para probar la cámara desde un celular se necesita HTTPS; `localhost` solo sirve en la misma PC.

## Estructura propuesta

```
src/
  components/   Lobby, Player, Queue, PlayerList, Cameras
  hooks/        useRoom, useYouTube, useLaughDetector
  lib/          messages.js, sync.js
  App.jsx
```

La conexión (PeerJS), el reproductor y la detección van en hooks; los componentes solo muestran el estado.

## Cómo funciona

1. El anfitrión crea una sala y obtiene un código o enlace.
2. Los jugadores entran, escriben su nombre y pulsan **Estoy listo** (permite el sonido).
3. Cualquiera pega un enlace de YouTube; el anfitrión lo agrega a la cola.
4. El anfitrión controla reproducir, pausar y pasar al siguiente.

El anfitrión es la única fuente de verdad: los demás le piden cambios y él avisa a todos.

## Mensajes entre jugadores

| Mensaje | De → a | Datos |
|---|---|---|
| `join` | jugador → anfitrión | `name` |
| `ready` | jugador → anfitrión | |
| `add_video` | jugador → anfitrión | `videoId` |
| `state` | anfitrión → todos | `players`, `queue` |
| `playback` | anfitrión → todos | `videoId`, `status`, `time` |
| `video_error` | jugador → anfitrión | `videoId`, `code` |
| `laughed` | jugador → anfitrión | |

## Sincronización

- El anfitrión envía `playback` al cambiar algo y cada 2 segundos.
- Cada jugador salta al tiempo del anfitrión solo si la diferencia pasa de 1 segundo.
- Los anuncios pueden desfasar a un jugador; al terminar, se corrige con el siguiente `playback`.
- Si un video no permite insertarse (errores 101 o 150), se salta con un aviso.

## Fases

### 1. Sala y videos
- [ ] Crear sala y entrar con código
- [ ] Lista de jugadores y botón **Estoy listo**
- [ ] Cola de videos a partir de enlaces
- [ ] Reproducción sincronizada

**Listo cuando:** dos dispositivos en redes distintas ven el mismo video con menos de 1 segundo de diferencia.

### 2. Cámaras
- [ ] Pedir permiso de cámara y micrófono
- [ ] Mostrar las cámaras de todos (conexión directa entre cada par)
- [ ] Silenciar micrófono

**Listo cuando:** 4 personas se ven y se oyen sin cortes.

### 3. Detector de risa
- [ ] Calibrar con cara seria durante 3 segundos
- [ ] Medir `mouthSmileLeft`, `mouthSmileRight` y `jawOpen` contra la calibración
- [ ] Contar risa solo si se mantiene cerca de 1 segundo
- [ ] Avisar si la cara sale de cámara; penalizar a los 3 segundos

**Listo cuando:** detecta risas reales y no marca a alguien que solo está hablando. Los umbrales se ajustan probando.

### 4. Juego
- [ ] Vidas, eliminación y ganador
- [ ] Aviso de quién se rió
- [ ] Nueva partida

## Reglas (propuesta, se pueden cambiar)

- Cada jugador tiene 3 vidas.
- Cada risa quita una, con 5 segundos de protección después.
- Gana el último con vidas.

## Límites conocidos

- Recomendado para 4 a 6 jugadores.
- Algunas redes necesitan un servidor de relevo (TURN), que puede costar dinero.
- La detección local se puede falsear; es un juego entre amigos.
- Usar audífonos para evitar que el micrófono repita el video.
