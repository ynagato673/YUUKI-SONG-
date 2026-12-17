# YUUKI SONG — Music in a New Light

Reproductor musical **Liquid Glass** con refracción óptica en tiempo real, fondos dinámicos en foto o vídeo MP4, motor de audio Web Audio API con 5 visualizadores rítmicos, funciones sociales en vivo por internet (amigos, chat y escucha sincronizada bidireccional) y exportador de proyecto fuente Android 14 (Kotlin / Jetpack Compose).

## Características principales

- **Cristal Líquido (Liquid Glass)**: desenfoque, saturación y distorsión de refracción óptica ajustables en tiempo real, con notificación de pantalla bloqueada y soporte para vídeo MP4.
- **Motor de audio + 5 ecualizadores rítmicos**: análisis FFT en vivo (subgraves, graves, medios y agudos) con modos *Línea*, *Barras*, *Espejo*, *Bajos* y *Orbital*.
- **Biblioteca Sakura y reproducción local**: importa archivos o carpetas locales (MP3, WAV, FLAC, OGG, M4A), crea playlists y administra favoritos.
- **Amigos, chat y escucha juntos en tiempo real (WebSockets)**:
  - Registro/inicio de sesión con código único (`YUUKI-XXXX`) y enlace de invitación.
  - Chat por internet en tiempo real con indicador de escritura y tarjetas de canciones compartidas.
  - Sincronización bidireccional de reproducción: escucha en vivo lo que oyen tus amigos e invítalos a escuchar tu sesión.
- **Perfil personalizable y exportación Android**: nombre, apellido, usuario, bio, foto de perfil, banner y generador de proyecto Android 14 (`.zip`).

## Requisitos

- **Node.js `>= 22.0.0`** (soporta ejecución directa de `server.ts` en producción)
- **npm** o **bun**

## Instalación y uso local

```bash
# 1. Instalar dependencias
npm install

# 2. (Opcional) Configurar variables de entorno
cp .env.example .env

# 3. Iniciar en modo desarrollo (Express + Vite + WebSockets en puerto 3000)
npm run dev
```

Abre `http://localhost:3000` en tu navegador.

## Compilación y producción

```bash
# Verificar tipos TypeScript
npm run lint

# Compilar frontend para producción en dist/
npm run build

# Ejecutar servidor en producción
NODE_ENV=production npm start
```

## Variables de entorno

- `PORT`: puerto HTTP/WebSocket (por defecto `3000`).
- `APP_URL`: URL pública donde se despliega la aplicación.
- `GEMINI_API_KEY`: clave opcional para funciones con Gemini API en servidor.
- `SESSION_SECRET`: clave secreta opcional en producción para firmar cookies de sesión (si se omite, se genera una clave segura en memoria al iniciar).

> Los datos locales de cuentas sociales, amistades y chats del servidor se guardan en `.yuuki-data/` (ignorado automáticamente por Git en `.gitignore`).
