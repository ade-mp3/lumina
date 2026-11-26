# ✨ LUMINA — Atmósfera Musical Viva para Windows

**LUMINA** transforma cada canción que escuchas en Spotify (o cualquier reproductor de Windows) en una experiencia visual a **60 FPS**, con colores extraídos en tiempo real de la portada, audio reactivo WASAPI, letras sincronizadas, pronunciación fonética automática, portadas animadas HD y tu biblioteca de Spotify integrada.

---

## ⬇ Descargar e Instalar (Windows 10 / 11)

1. Ve a la sección [**Releases**](https://github.com/ade-mp3/lumina/releases/latest).
2. Descarga **`LUMINA-Setup.exe`** y ábrelo.
3. Haz clic en **Instalar LUMINA** (instalador nativo Negro Cristal, sin permisos de administrador).
4. **Actualizaciones automáticas en 1 clic:** cada vez que salga una nueva versión aquí en GitHub Releases, LUMINA te avisará arriba con un botón verde **`⬆ Actualizar`** que descarga e instala la nueva versión automáticamente.

---

## ✨ Características principales

- **Audio en vivo sin configuración:** captura nativa WASAPI Loopback en Windows con FFT de 48 bandas, detección de beats y BPM en vivo (cambia automáticamente al conectar audífonos Bluetooth).
- **4 Mundos Visuales en GPU (WebGL):** `Fluido`, `Nebulosa 3D`, `Clásico` y **`✨ Génesis`** (Director de Arte VFX con Gemini Vision).
- **Portadas Animadas HD:** carga automáticamente portadas animadas oficiales de Apple Music y permite arrastrar tus propios `.mp4` para vincularlos a cualquier álbum.
- **Letras Sincronizadas + Pronunciación Fonética + Traducción:** detecta automáticamente letras en japonés (Romaji), coreano, chino, ruso, árabe, etc. para cantarlas en tiempo real, más traducción opcional al español.
- **Biblioteca de Spotify integrada (`B`):** navega tus Playlists, Favoritas, Recientes, busca cualquier canción/álbum, añade a la cola y controla la línea de tiempo con 1 clic.
- **Compañero automático de Spotify:** se abre al instante junto con Spotify y se cierra automáticamente cuando cierras Spotify.
- **Modos de ventana y extras:** Horizontal, Vertical, Cuadrado, Mini Barra, Póster artístico descargable (`S`), Modo Vinilo (`V`), Modo Galería (`C`), Fijar siempre encima (`P`) y vista en Smart TV / Celular por red local.

---

## ⌨ Atajos rápidos

| Tecla | Acción |
|---|---|
| `Espacio` / `←` / `→` | Reproducir / Pausar / Anterior / Siguiente |
| `B` | Abrir / Cerrar Biblioteca y Buscador de Spotify |
| `G` | Abrir / Cerrar Ajustes |
| `W` | Cambiar Mundo Visual |
| `L` / `R` / `T` | Letras / Pronunciación (Romaji) / Traducir al español |
| `A` / `3` / `V` / `C` | Portada Animada HD / Relieve 3D / Vinilo / Galería |
| `S` / `H` / `I` | Descargar Póster / Historial de Sesión / Info del Tema |
| `P` / `F` | Fijar siempre encima / Pantalla completa |

---

## 🛠 Compilar desde código fuente

```powershell
npm install
npm run build:exe
```
Genera el instalador único `dist\LUMINA-Setup.exe`.
