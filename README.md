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

## Compilar APK de Android automáticamente en GitHub

Este repositorio incluye el proyecto nativo Android en `android/` y el workflow `.github/workflows/ci.yml`, que compila toda la aplicación web dentro de un APK instalable cada vez que subes cambios a `main` o `master` (o al ejecutarlo manualmente):

1. Sube este proyecto a tu repositorio en GitHub.
2. En GitHub, entra a la pestaña **Actions**.
3. Abre la ejecución más reciente de **Build Yuuki Song APK** (o pulsa **Run workflow**).
4. Al terminar, baja hasta la sección **Artifacts** y descarga **`YuukiSong-APK`** (contiene `YuukiSong-Android.apk`).

### Conectar Amigos y Chat en tiempo real dentro de la APK (opcional)

- El reproductor, Liquid Glass, ecualizadores, biblioteca Sakura, vídeos de fondo y música local funcionan 100% sin servidor.
- Si además quieres usar **Amigos, Chat y Escucha Juntos** desde el APK instalado en tu teléfono, despliega el servidor (`npm start`) y agrega una variable de repositorio en GitHub (**Settings → Secrets and variables → Actions → Variables**):
  - Nombre: `YUUKI_SERVER_URL`
  - Valor: la URL HTTPS de tu servidor (por ejemplo `https://tu-yuuki-song.onrender.com`)

## Variables de entorno

- `PORT`: puerto HTTP/WebSocket (por defecto `3000`).
- `APP_URL`: URL pública donde se despliega la aplicación.
- `VITE_SERVER_ORIGIN`: URL opcional del servidor para compilaciones APK independientes.
- `GEMINI_API_KEY`: clave opcional para funciones con Gemini API en servidor.
- `SESSION_SECRET`: clave secreta opcional en producción para firmar cookies de sesión (si se omite, se genera una clave segura en memoria al iniciar).

> Los datos locales de cuentas sociales, amistades y chats del servidor se guardan en `.yuuki-data/` (ignorado automáticamente por Git en `.gitignore`).

