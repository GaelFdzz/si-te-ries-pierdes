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
| Animaciones | GSAP (`src/lib/motion.js`); se apagan si el sistema pide menos movimiento |
| Íconos | Propios, en `src/components/Icon.jsx` |

Se necesita Node.js para desarrollar; los jugadores no instalan nada.

```powershell
npm install
npm run dev
```

`npm test` ejecuta las pruebas. Para publicar, `npm run build` y subir la carpeta `dist`. MediaPipe se queda fijo en la versión 0.10.35: desde la 1.0.0 envía métricas de uso a Google y exige pedir consentimiento a los jugadores.

Para probar la cámara desde un celular se necesita HTTPS; `localhost` solo sirve en la misma PC.

## Estructura propuesta

```
src/
  components/   Lobby, Room, Player, Queue, Cameras, Detector, Game, Face, LobbyFace, Icon, PopIn,
                Settings, Challenges, Roulette, Me, Tabs, Dialog,
                Devices, Controls
  hooks/        useRoom, useYouTube, useCamera, useCalls, useLaughDetector,
                useVolume, useCinema
  lib/          room.js, game.js, messages.js, sync.js, laugh.js, youtube.js, code.js, motion.js,
                settings.js, roulette.js, text.js, devices.js, time.js
  App.jsx
```

La conexión (PeerJS), el reproductor y la detección van en hooks; los componentes solo muestran el estado.

## Cómo funciona

1. El anfitrión elige las vidas y si habrá ruleta, crea la sala y obtiene un código o enlace.
2. Los jugadores entran, escriben su nombre y pulsan **Estoy listo** (permite el sonido).
3. Cualquiera pega un enlace de YouTube; el anfitrión lo agrega a la cola.
4. El anfitrión empieza la partida, que pone el primer video de la cola. También controla pausar y pasar al siguiente.

En la sala, la pantalla va arriba y las caras justo debajo. A su derecha, el anfitrión tiene el botón **Siguiente**; en celular va debajo. Entre ambas, una sola barra dice qué pasa, quién falta y qué sigue. Al lado quedan los pasos y controles de cada quien, y las pestañas de videos y retos. En PC todo cabe sin desplazarse.

Los controles del video son propios y van debajo, sin la barra de YouTube. Pausar y adelantar son del anfitrión; el volumen y la pantalla completa, de cada quien. La pantalla completa incluye las caras. YouTube no permite ocultar el título que muestra al iniciar, pausar o terminar, ni poner nada encima de su reproductor.

`legal.html` reúne la privacidad, los términos y los créditos. Hay que revisarla, y cambiar su fecha, cuando el juego guarde otros datos o use otro servicio. `npm run build` crea `licencias.txt` con las licencias de lo que se incluye.

El anfitrión es la única fuente de verdad: los demás le piden cambios y él avisa a todos.

## Mensajes entre jugadores

| Mensaje | De → a | Datos |
|---|---|---|
| `join` | jugador → anfitrión | `name` |
| `ready` | jugador → anfitrión | |
| `ping` | jugador → anfitrión | |
| `add_video` | jugador → anfitrión | `videoId` |
| `state` | anfitrión → todos | `players`, `queue`, `notice`, `game`, `settings`, `challenges`, `spins` |
| `playback` | anfitrión → todos | `item` (`id`, `videoId`, `addedBy`), `status`, `time` |
| `video_error` | jugador → anfitrión | `itemId`, `code` |
| `detector` | jugador → anfitrión | `on` |
| `laughed` | jugador → anfitrión | `reason` (`laugh` o `away`) |
| `add_challenge` | jugador → anfitrión | `text` |
| `spin` | jugador → anfitrión | `spinId` |

## Sincronización

- El anfitrión envía `playback` al cambiar algo y cada 2 segundos.
- Cada jugador salta al tiempo del anfitrión solo si la diferencia pasa de 0.5 segundos, y espera 4 segundos entre saltos.
- Los anuncios pueden desfasar a un jugador; al terminar, se corrige con el siguiente `playback`.
- Si un video no se puede ver (errores 100, 101 o 150), aunque sea para un solo jugador, se salta para todos con un aviso.
- Tras 15 segundos sin señales, el anfitrión retira al jugador, o el jugador sale de la sala.

## Fases

### 1. Sala y videos
- [x] Crear sala y entrar con código
- [x] Lista de jugadores y botón **Estoy listo**
- [x] Cola de videos a partir de enlaces
- [x] Reproducción sincronizada

**Listo cuando:** dos dispositivos en redes distintas ven el mismo video con menos de 1 segundo de diferencia. (Falta esta prueba: solo se ha medido entre dos pestañas de la misma PC, con unos 0.4 segundos.)

### 2. Cámaras
- [x] Pedir permiso de cámara y micrófono
- [x] Mostrar las cámaras de todos (conexión directa entre cada par)
- [x] Silenciar micrófono
- [x] Elegir y probar cámara y micrófono en **Configurar**; se recuerdan en ese navegador

**Listo cuando:** 4 personas se ven y se oyen sin cortes. (Falta esta prueba con cámaras reales: solo se ha probado con 4 pestañas y cámaras simuladas.)

### 3. Detector de risa
- [x] Calibrar con cara seria durante 3 segundos
- [x] Medir `mouthSmileLeft`, `mouthSmileRight` y `jawOpen` contra la calibración
- [x] Contar risa solo si se mantiene cerca de 1 segundo
- [x] Avisar si la cara sale de cámara; penalizar a los 3 segundos

**Listo cuando:** detecta risas reales y no marca a alguien que solo está hablando. Los umbrales se ajustan probando, en `src/lib/laugh.js`. (Falta probarlo con personas reales.)

### 4. Juego
- [x] Vidas, eliminación y ganador
- [x] Aviso de quién se rió
- [x] Nueva partida

### 5. Configuración y ruleta de retos
- [x] Pantalla de configuración antes de crear la sala; el anfitrión la cambia entre partidas
- [x] Retos de los jugadores o solo del anfitrión, con 8 de ejemplo
- [x] Ruleta al quedar fuera o en cada vida perdida

## Reglas (propuesta, se pueden cambiar)

- Cada jugador tiene 3 vidas; se pueden elegir de 1 a 5.
- Cada risa quita una, con 5 segundos de protección después.
- Salir de cámara 3 segundos también quita una vida.
- Las faltas solo cuentan mientras suena un video.
- Quien sigue con vidas no puede cambiar de cámara a media partida, porque tendría que calibrar de nuevo. El micrófono sí.
- Juega quien pulsó **Estoy listo** y calibró su cara; hacen falta 2. Los demás miran.
- Quien se va de la sala pierde.
- Gana el último con vidas.

### Ruleta (opcional)

- Gira al quedar fuera; se puede cambiar para que gire en cada vida perdida.
- El video se pausa hasta cerrar el reto, así que nadie pierde vidas mientras tanto.
- Gira quien perdió, o el anfitrión en su lugar. El anfitrión sortea el resultado y todos ven el mismo.
- El anfitrión marca el reto como cumplido o lo salta.
- Si dos personas pierden casi a la vez, los giros hacen fila. El ganador se anuncia al terminar los retos.
- Hacen falta 2 retos. Caben 40; la ruleta sortea hasta 12 en cada giro.

## Límites conocidos

- Recomendado para 4 a 6 jugadores.
- Algunas redes necesitan un servidor de relevo (TURN), que puede costar dinero.
- La detección local se puede falsear; es un juego entre amigos.
- Usar audífonos para evitar que el micrófono repita el video.
