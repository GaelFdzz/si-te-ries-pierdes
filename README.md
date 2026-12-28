<p align="center">
  <img src="public/icon.svg" width="96" alt="Una cara seria" />
</p>

# Si te ríes, pierdes

**[Jugar ahora](https://gaelfdzz.github.io/si-te-ries-pierdes/)**

Juego web para ver videos de YouTube con tus amigos, con las cámaras encendidas. El juego detecta quién se ríe y le quita una vida. Gana la última persona que siga seria.

Se juega desde el navegador, en PC o celular, sin instalar nada ni crear una cuenta.

## Cómo se juega

1. El anfitrión crea una sala y comparte el código o el enlace.
2. Los demás entran y pulsan **Estoy listo**.
3. Cada quien activa su cámara y calibra su cara seria durante 3 segundos.
4. Agreguen videos de YouTube a la cola.
5. El anfitrión empieza la partida.

Hacen falta al menos 2 jugadores; se recomiendan de 4 a 6. Usen audífonos para que el micrófono no repita el video.

## Reglas

- Cada jugador empieza con 3 vidas. El anfitrión puede elegir de 1 a 5.
- Reírse cerca de 1 segundo quita una vida. Salir de cámara 3 segundos también.
- Después de perder una vida hay 5 segundos de protección.
- Las faltas solo cuentan mientras se reproduce un video.
- Quien se va de la sala pierde.

**Ruleta de retos (opcional):** gira cuando alguien queda fuera o cada vez que se pierde una vida. Los retos los escriben todos o solo el anfitrión.

## Qué incluye

- Video sincronizado para toda la sala
- Cámaras y voz entre los jugadores
- Volumen propio para cada persona
- Pantalla completa con el video y las caras
- Selección y prueba de cámara y micrófono

## Privacidad

La risa se analiza en el dispositivo de cada jugador, y el juego no graba la cámara ni el micrófono. La imagen y la voz se envían cifradas a las personas de la sala. Los detalles están en [`legal.html`](legal.html).

## Tecnologías

| Tecnología | Función |
|---|---|
| [React](https://react.dev) y [Vite](https://vite.dev) | Interfaz y compilación |
| [PeerJS](https://peerjs.com) (WebRTC) | Conexión entre jugadores |
| [YouTube IFrame Player API](https://developers.google.com/youtube/iframe_api_reference) | Reproducción de los videos |
| [MediaPipe](https://ai.google.dev/edge/mediapipe/solutions/guide) | Detección de la risa |
| [GSAP](https://gsap.com) | Animaciones |
| [Vitest](https://vitest.dev) | Pruebas automáticas |

No hay servidor propio ni base de datos: el navegador del anfitrión lleva la partida. Si cierra la pestaña, la sala termina.

## Ejecutarlo en tu PC

Necesitas [Node.js](https://nodejs.org) 22.12 o posterior.

```bash
git clone https://github.com/GaelFdzz/si-te-ries-pierdes.git
cd si-te-ries-pierdes
npm install
npm run dev
```

Abre la dirección que aparece en la terminal. Para usar la cámara desde otro dispositivo, la página debe tener HTTPS.

| Comando | Qué hace |
|---|---|
| `npm run dev` | Abre el juego para desarrollarlo |
| `npm test` | Ejecuta las pruebas |
| `npm run build` | Genera en `dist` los archivos para publicar |

Las decisiones, la estructura y los mensajes entre jugadores están en [`PROYECTO.md`](PROYECTO.md).

## Límites conocidos

- Algunas redes pueden impedir la conexión entre jugadores.
- El detector puede equivocarse. Falta probarlo y ajustarlo con personas reales.
- YouTube puede mostrar anuncios, y algunos videos no permiten verse fuera de su sitio.

## Derechos

© 2026 GaelFdzz. Los videos pertenecen a sus creadores. Este proyecto no está afiliado a YouTube ni a Google.
