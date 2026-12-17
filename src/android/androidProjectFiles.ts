export interface AndroidProjectFile {
  path: string;
  language: string;
  content: string;
}

export const ANDROID_PROJECT_FILES: AndroidProjectFile[] = [
  {
    path: 'settings.gradle.kts',
    language: 'kotlin',
    content: `pluginManagement {
    repositories {
        google {
            content {
                includeGroupByRegex("com\\\\.android.*")
                includeGroupByRegex("com\\\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.FAIL_ON_PROJECT_REPOS)
    repositories {
        google()
        mavenCentral()
    }
}

rootProject.name = "YuukiSong"
include(":app")
`,
  },
  {
    path: 'build.gradle.kts',
    language: 'kotlin',
    content: `plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.kotlin.android) apply false
    alias(libs.plugins.kotlin.compose) apply false
}
`,
  },
  {
    path: 'gradle/libs.versions.toml',
    language: 'toml',
    content: `[versions]
agp = "8.7.3"
kotlin = "2.1.0"
coreKtx = "1.15.0"
lifecycleRuntimeKtx = "2.8.7"
activityCompose = "1.9.3"
composeBom = "2024.12.01"
media3 = "1.5.1"
haze = "1.1.1"
datastore = "1.1.1"
coil = "2.7.0"
coroutines = "1.9.0"

[libraries]
androidx-core-ktx = { group = "androidx.core", name = "core-ktx", version.ref = "coreKtx" }
androidx-lifecycle-runtime-ktx = { group = "androidx.lifecycle", name = "lifecycle-runtime-ktx", version.ref = "lifecycleRuntimeKtx" }
androidx-lifecycle-viewmodel-compose = { group = "androidx.lifecycle", name = "lifecycle-viewmodel-compose", version.ref = "lifecycleRuntimeKtx" }
androidx-activity-compose = { group = "androidx.activity", name = "activity-compose", version.ref = "activityCompose" }
androidx-compose-bom = { group = "androidx.compose", name = "compose-bom", version.ref = "composeBom" }
androidx-ui = { group = "androidx.compose.ui", name = "ui" }
androidx-ui-graphics = { group = "androidx.compose.ui", name = "ui-graphics" }
androidx-ui-tooling-preview = { group = "androidx.compose.ui", name = "ui-tooling-preview" }
androidx-material3 = { group = "androidx.compose.material3", name = "material3" }
androidx-material-icons-extended = { group = "androidx.compose.material", name = "material-icons-extended" }
androidx-media3-exoplayer = { group = "androidx.media3", name = "media3-exoplayer", version.ref = "media3" }
androidx-media3-session = { group = "androidx.media3", name = "media3-session", version.ref = "media3" }
androidx-media3-ui = { group = "androidx.media3", name = "media3-ui", version.ref = "media3" }
haze = { group = "dev.chrisbanes.haze", name = "haze", version.ref = "haze" }
haze-materials = { group = "dev.chrisbanes.haze", name = "haze-materials", version.ref = "haze" }
androidx-datastore-preferences = { group = "androidx.datastore", name = "datastore-preferences", version.ref = "datastore" }
coil-compose = { group = "io.coil-kt", name = "coil-compose", version.ref = "coil" }
kotlinx-coroutines-android = { group = "org.jetbrains.kotlinx", name = "kotlinx-coroutines-android", version.ref = "coroutines" }

[plugins]
android-application = { id = "com.android.application", version.ref = "agp" }
kotlin-android = { id = "org.jetbrains.kotlin.android", version.ref = "kotlin" }
kotlin-compose = { id = "org.jetbrains.kotlin.plugin.compose", version.ref = "kotlin" }
`,
  },
  {
    path: 'app/build.gradle.kts',
    language: 'kotlin',
    content: `plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.compose)
}

android {
    namespace = "com.yuukisong.player"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.yuukisong.player"
        minSdk = 34
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"
        vectorDrawables.useSupportLibrary = true
    }

    buildTypes {
        release {
            isMinifyEnabled = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildFeatures {
        compose = true
    }
}

dependencies {
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.lifecycle.runtime.ktx)
    implementation(libs.androidx.lifecycle.viewmodel.compose)
    implementation(libs.androidx.activity.compose)
    implementation(platform(libs.androidx.compose.bom))
    implementation(libs.androidx.ui)
    implementation(libs.androidx.ui.graphics)
    implementation(libs.androidx.ui.tooling.preview)
    implementation(libs.androidx.material3)
    implementation(libs.androidx.material.icons.extended)
    implementation(libs.androidx.media3.exoplayer)
    implementation(libs.androidx.media3.session)
    implementation(libs.androidx.media3.ui)
    implementation(libs.haze)
    implementation(libs.haze.materials)
    implementation(libs.androidx.datastore.preferences)
    implementation(libs.coil.compose)
    implementation(libs.kotlinx.coroutines.android)
}
`,
  },
  {
    path: 'app/src/main/AndroidManifest.xml',
    language: 'xml',
    content: `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android">

    <uses-permission android:name="android.permission.READ_MEDIA_AUDIO" />
    <uses-permission android:name="android.permission.READ_MEDIA_IMAGES" />
    <uses-permission android:name="android.permission.READ_MEDIA_VIDEO" />
    <uses-permission android:name="android.permission.READ_MEDIA_VISUAL_USER_SELECTED" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE" />
    <uses-permission android:name="android.permission.FOREGROUND_SERVICE_MEDIA_PLAYBACK" />
    <uses-permission android:name="android.permission.POST_NOTIFICATIONS" />

    <application
        android:allowBackup="true"
        android:icon="@mipmap/ic_launcher"
        android:label="@string/app_name"
        android:roundIcon="@mipmap/ic_launcher"
        android:supportsRtl="true"
        android:theme="@style/Theme.YuukiSong">

        <activity
            android:name=".MainActivity"
            android:exported="true"
            android:launchMode="singleTop"
            android:theme="@style/Theme.YuukiSong">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>

        <service
            android:name=".player.YuukiPlaybackService"
            android:exported="true"
            android:foregroundServiceType="mediaPlayback">
            <intent-filter>
                <action android:name="androidx.media3.session.MediaSessionService" />
            </intent-filter>
        </service>
    </application>
</manifest>
`,
  },
  {
    path: 'app/src/main/res/values/strings.xml',
    language: 'xml',
    content: `<resources>
    <string name="app_name">YUUKI SONG</string>
    <string name="app_slogan">MUSIC IN A NEW LIGHT</string>
</resources>
`,
  },
  {
    path: 'app/src/main/res/values/themes.xml',
    language: 'xml',
    content: `<resources>
    <style name="Theme.YuukiSong" parent="android:Theme.Material.NoActionBar">
        <item name="android:windowBackground">#050711</item>
        <item name="android:statusBarColor">@android:color/transparent</item>
        <item name="android:navigationBarColor">@android:color/transparent</item>
    </style>
</resources>
`,
  },
  {
    path: 'app/src/main/res/drawable/ic_yuuki_logo.xml',
    language: 'xml',
    content: `<vector xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:aapt="http://schemas.android.com/aapt"
    android:width="108dp"
    android:height="108dp"
    android:viewportWidth="64"
    android:viewportHeight="64">
    <path
        android:pathData="M17.5,15.5 L32,34.5 L46.5,15.5"
        android:strokeWidth="5.4"
        android:strokeLineCap="round"
        android:strokeLineJoin="round">
        <aapt:attr name="android:strokeColor">
            <gradient
                android:startX="14"
                android:startY="12"
                android:endX="50"
                android:endY="52"
                android:type="linear">
                <item android:offset="0" android:color="#A855F7" />
                <item android:offset="0.5" android:color="#2563EB" />
                <item android:offset="1" android:color="#22D3EE" />
            </gradient>
        </aapt:attr>
    </path>
    <path
        android:pathData="M32,34.5 L32,50"
        android:strokeWidth="5.4"
        android:strokeLineCap="round">
        <aapt:attr name="android:strokeColor">
            <gradient
                android:startX="32"
                android:startY="34"
                android:endX="32"
                android:endY="52"
                android:type="linear">
                <item android:offset="0" android:color="#2563EB" />
                <item android:offset="1" android:color="#22D3EE" />
            </gradient>
        </aapt:attr>
    </path>
</vector>
`,
  },
  {
    path: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
    language: 'xml',
    content: `<?xml version="1.0" encoding="utf-8"?>
<adaptive-icon xmlns:android="http://schemas.android.com/apk/res/android">
    <background android:drawable="@color/ic_launcher_bg" />
    <foreground android:drawable="@drawable/ic_yuuki_logo" />
</adaptive-icon>
`,
  },
  {
    path: 'app/src/main/res/values/colors.xml',
    language: 'xml',
    content: `<resources>
    <color name="ic_launcher_bg">#070A17</color>
</resources>
`,
  },
  {
    path: 'app/src/main/java/com/yuukisong/player/ui/theme/Theme.kt',
    language: 'kotlin',
    content: `package com.yuukisong.player.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color

val YuukiViolet = Color(0xFFA855F7)
val YuukiDeepBlue = Color(0xFF2563EB)
val YuukiTurquoise = Color(0xFF22D3EE)
val YuukiObsidian = Color(0xFF050711)
val YuukiSoftWhite = Color(0xFFF4F7FF)

private val YuukiColorScheme = darkColorScheme(
    primary = YuukiTurquoise,
    secondary = YuukiViolet,
    tertiary = YuukiDeepBlue,
    background = YuukiObsidian,
    surface = Color(0xFF0D1326),
    onBackground = YuukiSoftWhite,
    onSurface = YuukiSoftWhite
)

@Composable
fun YuukiSongTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = YuukiColorScheme,
        content = content
    )
}
`,
  },
  {
    path: 'app/src/main/java/com/yuukisong/player/data/PreferencesRepository.kt',
    language: 'kotlin',
    content: `package com.yuukisong.player.data

import android.content.Context
import androidx.datastore.preferences.core.*
import androidx.datastore.preferences.preferencesDataStore
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map

private val Context.dataStore by preferencesDataStore(name = "yuuki_song_prefs")

enum class BackgroundKind { PRESET, IMAGE, VIDEO }
enum class LightingPreset { AURORA, VIOLET, COBALT, TURQUOISE }
enum class PlayerGlassStyle { PRISM, FROSTED, CRYSTAL }

data class YuukiSettings(
    val backgroundUri: String? = null,
    val backgroundKind: BackgroundKind = BackgroundKind.PRESET,
    val blurRadiusDp: Float = 14f,
    val refractionIntensity: Float = 46f,
    val darknessAlpha: Float = 0.24f,
    val brightness: Float = 1.05f,
    val saturation: Float = 1.25f,
    val lightingPreset: LightingPreset = LightingPreset.AURORA,
    val playerStyle: PlayerGlassStyle = PlayerGlassStyle.PRISM,
    val animationsEnabled: Boolean = true
)

class PreferencesRepository(private val context: Context) {
    private object Keys {
        val BG_URI = stringPreferencesKey("bg_uri")
        val BG_KIND = stringPreferencesKey("bg_kind")
        val BLUR = floatPreferencesKey("blur_dp")
        val REFRACTION = floatPreferencesKey("refraction_intensity")
        val DARKNESS = floatPreferencesKey("darkness_alpha")
        val BRIGHTNESS = floatPreferencesKey("brightness")
        val SATURATION = floatPreferencesKey("saturation")
        val LIGHTING = stringPreferencesKey("lighting")
        val PLAYER_STYLE = stringPreferencesKey("player_style")
        val ANIMATIONS = booleanPreferencesKey("animations_enabled")
    }

    val settingsFlow: Flow<YuukiSettings> = context.dataStore.data.map { prefs ->
        YuukiSettings(
            backgroundUri = prefs[Keys.BG_URI],
            backgroundKind = runCatching {
                BackgroundKind.valueOf(prefs[Keys.BG_KIND] ?: "PRESET")
            }.getOrDefault(BackgroundKind.PRESET),
            blurRadiusDp = prefs[Keys.BLUR] ?: 14f,
            refractionIntensity = prefs[Keys.REFRACTION] ?: 46f,
            darknessAlpha = prefs[Keys.DARKNESS] ?: 0.24f,
            brightness = prefs[Keys.BRIGHTNESS] ?: 1.05f,
            saturation = prefs[Keys.SATURATION] ?: 1.25f,
            lightingPreset = runCatching {
                LightingPreset.valueOf(prefs[Keys.LIGHTING] ?: "AURORA")
            }.getOrDefault(LightingPreset.AURORA),
            playerStyle = runCatching {
                PlayerGlassStyle.valueOf(prefs[Keys.PLAYER_STYLE] ?: "PRISM")
            }.getOrDefault(PlayerGlassStyle.PRISM),
            animationsEnabled = prefs[Keys.ANIMATIONS] ?: true
        )
    }

    suspend fun updateBackground(uri: String?, kind: BackgroundKind) {
        context.dataStore.edit { prefs ->
            if (uri == null) prefs.remove(Keys.BG_URI) else prefs[Keys.BG_URI] = uri
            prefs[Keys.BG_KIND] = kind.name
        }
    }

    suspend fun updateOpticalCalibration(
        blur: Float,
        refraction: Float,
        darkness: Float,
        brightness: Float,
        saturation: Float
    ) {
        context.dataStore.edit { prefs ->
            prefs[Keys.BLUR] = blur
            prefs[Keys.REFRACTION] = refraction
            prefs[Keys.DARKNESS] = darkness
            prefs[Keys.BRIGHTNESS] = brightness
            prefs[Keys.SATURATION] = saturation
        }
    }

    suspend fun updateAppearance(
        lighting: LightingPreset,
        style: PlayerGlassStyle,
        animationsEnabled: Boolean
    ) {
        context.dataStore.edit { prefs ->
            prefs[Keys.LIGHTING] = lighting.name
            prefs[Keys.PLAYER_STYLE] = style.name
            prefs[Keys.ANIMATIONS] = animationsEnabled
        }
    }

    suspend fun resetDefaults() {
        context.dataStore.edit { it.clear() }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yuukisong/player/data/MediaStoreScanner.kt',
    language: 'kotlin',
    content: `package com.yuukisong.player.data

import android.content.ContentUris
import android.content.Context
import android.net.Uri
import android.provider.MediaStore
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

data class AudioTrack(
    val id: Long,
    val title: String,
    val artist: String,
    val album: String,
    val folder: String,
    val durationMs: Long,
    val contentUri: Uri,
    val albumArtUri: Uri
)

object MediaStoreScanner {
    suspend fun scanDeviceMusic(context: Context): List<AudioTrack> = withContext(Dispatchers.IO) {
        val tracks = mutableListOf<AudioTrack>()
        val collection = MediaStore.Audio.Media.EXTERNAL_CONTENT_URI
        val projection = arrayOf(
            MediaStore.Audio.Media._ID,
            MediaStore.Audio.Media.TITLE,
            MediaStore.Audio.Media.ARTIST,
            MediaStore.Audio.Media.ALBUM,
            MediaStore.Audio.Media.ALBUM_ID,
            MediaStore.Audio.Media.DURATION,
            MediaStore.Audio.Media.RELATIVE_PATH
        )

        val selection = "\${MediaStore.Audio.Media.IS_MUSIC} != 0"
        val sortOrder = "\${MediaStore.Audio.Media.DATE_ADDED} DESC"

        context.contentResolver.query(
            collection,
            projection,
            selection,
            null,
            sortOrder
        )?.use { cursor ->
            val idCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media._ID)
            val titleCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.TITLE)
            val artistCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ARTIST)
            val albumCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM)
            val albumIdCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.ALBUM_ID)
            val durCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.DURATION)
            val pathCol = cursor.getColumnIndexOrThrow(MediaStore.Audio.Media.RELATIVE_PATH)

            while (cursor.moveToNext()) {
                val id = cursor.getLong(idCol)
                val duration = cursor.getLong(durCol)
                if (duration < 3000L) continue

                val albumId = cursor.getLong(albumIdCol)
                val contentUri = ContentUris.withAppendedId(collection, id)
                val artUri = ContentUris.withAppendedId(
                    Uri.parse("content://media/external/audio/albumart"),
                    albumId
                )

                tracks += AudioTrack(
                    id = id,
                    title = cursor.getString(titleCol) ?: "Sin título",
                    artist = cursor.getString(artistCol) ?: "Artista desconocido",
                    album = cursor.getString(albumCol) ?: "Álbum desconocido",
                    folder = cursor.getString(pathCol)?.trimEnd('/') ?: "Music",
                    durationMs = duration,
                    contentUri = contentUri,
                    albumArtUri = artUri
                )
            }
        }
        tracks
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yuukisong/player/ui/components/LiquidGlass.kt',
    language: 'kotlin',
    content: `package com.yuukisong.player.ui.components

import android.graphics.RenderEffect
import android.graphics.RuntimeShader
import android.os.Build
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.asComposeRenderEffect
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.HazeStyle
import dev.chrisbanes.haze.HazeTint
import dev.chrisbanes.haze.hazeEffect

private const val LIQUID_MENISCUS_AGSL = """
uniform shader contents;
uniform float2 resolution;
uniform float refraction;

half4 main(float2 fragCoord) {
    float2 uv = fragCoord / max(resolution, float2(1.0));
    float2 centered = abs(uv - 0.5) * 2.0;
    float edge = smoothstep(0.62, 1.0, max(centered.x, centered.y));
    float2 dir = normalize(uv - 0.5 + float2(0.0001));
    float scale = refraction / 46.0;
    float wave = sin(uv.x * 9.0 + uv.y * 7.0) * (6.0 * scale);
    float disp = (edge * 34.0 * scale) + wave;
    half r = contents.eval(fragCoord - dir * (disp + 2.5 * scale)).r;
    half g = contents.eval(fragCoord - dir * disp).g;
    half b = contents.eval(fragCoord - dir * (disp - 2.5 * scale)).b;
    half a = contents.eval(fragCoord).a;
    return half4(r, g, b, a);
}
"""

/**
 * Superficie Liquid Glass autentica impulsada por Haze + AGSL RuntimeShader (Android 14)
 * para desenfoque esmerilado y distorsion de refraccion del fondo detras del cristal.
 */
@Composable
fun LiquidGlassSurface(
    hazeState: HazeState,
    modifier: Modifier = Modifier,
    blurRadius: Dp = 14.dp,
    refractionIntensity: Float = 46f,
    shape: Shape = RoundedCornerShape(44.dp),
    tintColor: Color = Color(0xFF0C1C3C).copy(alpha = 0.18f),
    content: @Composable BoxScope.() -> Unit
) {
    val shader = remember {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            RuntimeShader(LIQUID_MENISCUS_AGSL)
        } else null
    }

    val subtleRim = Brush.linearGradient(
        colors = listOf(
            Color.White.copy(alpha = 0.22f),
            Color.White.copy(alpha = 0.08f),
            Color(0xFF7DD3FC).copy(alpha = 0.14f),
            Color.White.copy(alpha = 0.16f)
        )
    )

    Box(
        modifier = modifier
            .shadow(
                elevation = 24.dp,
                shape = shape,
                ambientColor = Color(0xFF020617),
                spotColor = Color(0xFF22D3EE).copy(alpha = 0.22f)
            )
            .clip(shape)
            .border(BorderStroke(0.8.dp, subtleRim), shape)
    ) {
        // Capa trasera refractada (distorsiona la imagen/video detras sin deformar el texto)
        Box(
            modifier = Modifier
                .matchParentSize()
                .onSizeChanged { size ->
                    shader?.setFloatUniform("resolution", size.width.toFloat(), size.height.toFloat())
                }
                .graphicsLayer {
                    if (shader != null && Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU && refractionIntensity > 0f) {
                        shader.setFloatUniform("refraction", refractionIntensity)
                        renderEffect = RenderEffect
                            .createRuntimeShaderEffect(shader, "contents")
                            .asComposeRenderEffect()
                    }
                }
                .hazeEffect(
                    state = hazeState,
                    style = HazeStyle(
                        backgroundColor = Color(0xFF08142C),
                        tint = HazeTint(tintColor),
                        blurRadius = blurRadius,
                        noiseFactor = 0.045f
                    )
                )
                .background(
                    Brush.linearGradient(
                        colors = listOf(
                            Color.White.copy(alpha = 0.10f),
                            Color.Transparent,
                            Color(0xFF081838).copy(alpha = 0.18f)
                        )
                    )
                )
        )
        content()
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yuukisong/player/ui/components/BackgroundLayer.kt',
    language: 'kotlin',
    content: `package com.yuukisong.player.ui.components

import android.net.Uri
import android.view.TextureView
import android.view.ViewGroup
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.ColorMatrix
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.viewinterop.AndroidView
import androidx.media3.common.MediaItem
import androidx.media3.common.Player
import androidx.media3.exoplayer.ExoPlayer
import coil.compose.AsyncImage
import com.yuukisong.player.data.BackgroundKind
import com.yuukisong.player.data.LightingPreset
import com.yuukisong.player.data.YuukiSettings
import dev.chrisbanes.haze.HazeState
import dev.chrisbanes.haze.hazeSource

/**
 * Fondo persistente detras de toda la app.
 * IMPORTANTE: Para video MP4 utiliza TextureView con ExoPlayer (silencioso y en bucle)
 * en lugar de SurfaceView, permitiendo que Haze capture y desenfoque el video en vivo.
 */
@Composable
fun BackgroundStage(
    settings: YuukiSettings,
    hazeState: HazeState,
    modifier: Modifier = Modifier
) {
    val context = LocalContext.current

    val colorMatrix = remember(settings.brightness, settings.saturation) {
        ColorMatrix().apply {
            setToSaturation(settings.saturation)
            val b = settings.brightness
            val scale = floatArrayOf(
                b, 0f, 0f, 0f, 0f,
                0f, b, 0f, 0f, 0f,
                0f, 0f, b, 0f, 0f,
                0f, 0f, 0f, 1f, 0f
            )
            timesAssign(ColorMatrix(scale))
        }
    }

    Box(modifier = modifier.fillMaxSize().hazeSource(state = hazeState)) {
        when (settings.backgroundKind) {
            BackgroundKind.VIDEO -> {
                val uri = settings.backgroundUri?.let(Uri::parse)
                if (uri != null) {
                    val videoPlayer = remember(uri) {
                        ExoPlayer.Builder(context).build().apply {
                            setMediaItem(MediaItem.fromUri(uri))
                            repeatMode = Player.REPEAT_MODE_ALL
                            volume = 0f // Video completamente silencioso
                            playWhenReady = true
                            prepare()
                        }
                    }
                    DisposableEffect(videoPlayer) {
                        onDispose { videoPlayer.release() }
                    }
                    AndroidView(
                        modifier = Modifier.fillMaxSize(),
                        factory = { ctx ->
                            TextureView(ctx).apply {
                                layoutParams = ViewGroup.LayoutParams(
                                    ViewGroup.LayoutParams.MATCH_PARENT,
                                    ViewGroup.LayoutParams.MATCH_PARENT
                                )
                                videoPlayer.setVideoTextureView(this)
                            }
                        }
                    )
                }
            }
            BackgroundKind.IMAGE -> {
                AsyncImage(
                    model = settings.backgroundUri,
                    contentDescription = null,
                    contentScale = ContentScale.Crop,
                    colorFilter = ColorFilter.colorMatrix(colorMatrix),
                    modifier = Modifier.fillMaxSize()
                )
            }
            BackgroundKind.PRESET -> {
                val gradientColors = when (settings.lightingPreset) {
                    LightingPreset.AURORA -> listOf(Color(0xFF1E1044), Color(0xFF0B1F4A), Color(0xFF072D3E))
                    LightingPreset.VIOLET -> listOf(Color(0xFF2B1055), Color(0xFF170B3B), Color(0xFF090B1A))
                    LightingPreset.COBALT -> listOf(Color(0xFF0B1E54), Color(0xFF091233), Color(0xFF050711))
                    LightingPreset.TURQUOISE -> listOf(Color(0xFF063644), Color(0xFF081F3D), Color(0xFF050711))
                }
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(Brush.radialGradient(colors = gradientColors))
                )
            }
        }

        // Scrim de oscuridad configurable para contraste optimo
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(Color(0xFF04060F).copy(alpha = settings.darknessAlpha))
        )
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yuukisong/player/player/YuukiPlaybackService.kt',
    language: 'kotlin',
    content: `package com.yuukisong.player.player

import androidx.media3.common.AudioAttributes
import androidx.media3.common.C
import androidx.media3.exoplayer.ExoPlayer
import androidx.media3.session.MediaSession
import androidx.media3.session.MediaSessionService

class YuukiPlaybackService : MediaSessionService() {
    private var mediaSession: MediaSession? = null

    override fun onCreate() {
        super.onCreate()
        val player = ExoPlayer.Builder(this)
            .setAudioAttributes(
                AudioAttributes.Builder()
                    .setContentType(C.AUDIO_CONTENT_TYPE_MUSIC)
                    .setUsage(C.USAGE_MEDIA)
                    .build(),
                true
            )
            .setHandleAudioBecomingNoisy(true)
            .build()

        mediaSession = MediaSession.Builder(this, player).build()
    }

    override fun onGetSession(controllerInfo: MediaSession.ControllerInfo): MediaSession? {
        return mediaSession
    }

    override fun onDestroy() {
        mediaSession?.run {
            player.release()
            release()
            mediaSession = null
        }
        super.onDestroy()
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yuukisong/player/MainActivity.kt',
    language: 'kotlin',
    content: `package com.yuukisong.player

import android.Manifest
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.*
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.yuukisong.player.data.*
import com.yuukisong.player.ui.components.BackgroundStage
import com.yuukisong.player.ui.components.LiquidGlassSurface
import com.yuukisong.player.ui.theme.YuukiSongTheme
import dev.chrisbanes.haze.HazeState
import kotlinx.coroutines.launch

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        val prefsRepo = PreferencesRepository(applicationContext)

        setContent {
            YuukiSongTheme {
                YuukiRootApp(prefsRepo = prefsRepo)
            }
        }
    }
}

@Composable
fun YuukiRootApp(prefsRepo: PreferencesRepository) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    val hazeState = remember { HazeState() }
    val settings by prefsRepo.settingsFlow.collectAsState(initial = YuukiSettings())

    var tracks by remember { mutableStateOf<List<AudioTrack>>(emptyList()) }
    var activeTrack by remember { mutableStateOf<AudioTrack?>(null) }
    var showFullPlayer by remember { mutableStateOf(false) }
    var showSettings by remember { mutableStateOf(false) }

    val audioPermissionLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.RequestPermission()
    ) { granted ->
        if (granted) {
            scope.launch {
                tracks = MediaStoreScanner.scanDeviceMusic(context)
                if (activeTrack == null && tracks.isNotEmpty()) activeTrack = tracks.first()
            }
        }
    }

    val photoPickerLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.PickVisualMedia()
    ) { uri: Uri? ->
        uri?.let {
            runCatching {
                context.contentResolver.takePersistableUriPermission(
                    it,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                )
            }
            scope.launch { prefsRepo.updateBackground(it.toString(), BackgroundKind.IMAGE) }
        }
    }

    val videoPickerLauncher = rememberLauncherForActivityResult(
        ActivityResultContracts.PickVisualMedia()
    ) { uri: Uri? ->
        uri?.let {
            runCatching {
                context.contentResolver.takePersistableUriPermission(
                    it,
                    Intent.FLAG_GRANT_READ_URI_PERMISSION
                )
            }
            scope.launch { prefsRepo.updateBackground(it.toString(), BackgroundKind.VIDEO) }
        }
    }

    LaunchedEffect(Unit) {
        audioPermissionLauncher.launch(Manifest.permission.READ_MEDIA_AUDIO)
    }

    Box(modifier = Modifier.fillMaxSize()) {
        // Fondo persistente (Foto o Video MP4 en bucle silencioso)
        BackgroundStage(settings = settings, hazeState = hazeState)

        Column(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding()
                .padding(horizontal = 16.dp)
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(vertical = 14.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Column {
                    Text(
                        text = "YUUKI SONG",
                        style = MaterialTheme.typography.titleLarge,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                    Text(
                        text = "MUSIC IN A NEW LIGHT",
                        style = MaterialTheme.typography.labelSmall,
                        color = Color(0xFF22D3EE)
                    )
                }

                IconButton(onClick = { showSettings = !showSettings }) {
                    Icon(
                        imageVector = Icons.Rounded.Tune,
                        contentDescription = "Ajustes Liquid Glass",
                        tint = Color.White
                    )
                }
            }

            if (showSettings) {
                LiquidGlassSurface(
                    hazeState = hazeState,
                    blurRadius = settings.blurRadiusDp.dp,
                    refractionIntensity = settings.refractionIntensity,
                    modifier = Modifier.fillMaxWidth().padding(bottom = 12.dp)
                ) {
                    Column(
                        modifier = Modifier.padding(16.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Text("Personalizacion Liquid Glass", color = Color.White, fontWeight = FontWeight.SemiBold)
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(onClick = {
                                photoPickerLauncher.launch(
                                    PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                )
                            }) { Text("Foto") }
                            Button(onClick = {
                                videoPickerLauncher.launch(
                                    PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.VideoOnly)
                                )
                            }) { Text("Video MP4") }
                            TextButton(onClick = {
                                scope.launch { prefsRepo.resetDefaults() }
                            }) { Text("Restaurar") }
                        }
                        Text("Desenfoque: \${settings.blurRadiusDp.toInt()} dp", color = Color.White.copy(alpha = 0.8f))
                        Slider(
                            value = settings.blurRadiusDp,
                            onValueChange = { blur ->
                                scope.launch {
                                    prefsRepo.updateOpticalCalibration(
                                        blur,
                                        settings.refractionIntensity,
                                        settings.darknessAlpha,
                                        settings.brightness,
                                        settings.saturation
                                    )
                                }
                            },
                            valueRange = 0f..40f
                        )
                        Text("Refraccion del cristal: \${settings.refractionIntensity.toInt()}%", color = Color.White.copy(alpha = 0.8f))
                        Slider(
                            value = settings.refractionIntensity,
                            onValueChange = { refraction ->
                                scope.launch {
                                    prefsRepo.updateOpticalCalibration(
                                        settings.blurRadiusDp,
                                        refraction,
                                        settings.darknessAlpha,
                                        settings.brightness,
                                        settings.saturation
                                    )
                                }
                            },
                            valueRange = 0f..100f
                        )
                    }
                }
            }

            LazyColumn(
                modifier = Modifier.weight(1f),
                verticalArrangement = Arrangement.spacedBy(10.dp),
                contentPadding = PaddingValues(bottom = 96.dp)
            ) {
                items(tracks, key = { it.id }) { track ->
                    LiquidGlassSurface(
                        hazeState = hazeState,
                        blurRadius = settings.blurRadiusDp.dp,
                        shape = RoundedCornerShape(20.dp),
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { activeTrack = track }
                    ) {
                        Row(
                            modifier = Modifier.padding(14.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.MusicNote,
                                contentDescription = null,
                                tint = Color(0xFF22D3EE)
                            )
                            Spacer(modifier = Modifier.width(12.dp))
                            Column(modifier = Modifier.weight(1f)) {
                                Text(
                                    text = track.title,
                                    color = Color.White,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis,
                                    fontWeight = FontWeight.Medium
                                )
                                Text(
                                    text = "\${track.artist} · \${track.album}",
                                    color = Color.White.copy(alpha = 0.7f),
                                    style = MaterialTheme.typography.bodySmall,
                                    maxLines = 1,
                                    overflow = TextOverflow.Ellipsis
                                )
                            }
                        }
                    }
                }
            }
        }

        // Mini reproductor flotante inferior con Haze real
        activeTrack?.let { current ->
            LiquidGlassSurface(
                hazeState = hazeState,
                blurRadius = settings.blurRadiusDp.dp,
                shape = RoundedCornerShape(24.dp),
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .navigationBarsPadding()
                    .padding(horizontal = 14.dp, vertical = 12.dp)
                    .fillMaxWidth()
                    .clickable { showFullPlayer = true }
            ) {
                Row(
                    modifier = Modifier.padding(12.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Box(
                        modifier = Modifier.size(44.dp).clip(CircleShape),
                        contentAlignment = Alignment.Center
                    ) {
                        Icon(Icons.Rounded.Album, contentDescription = null, tint = Color(0xFF22D3EE))
                    }
                    Spacer(Modifier.width(12.dp))
                    Column(Modifier.weight(1f)) {
                        Text(current.title, color = Color.White, maxLines = 1, overflow = TextOverflow.Ellipsis)
                        Text(current.artist, color = Color.White.copy(alpha = 0.75f), style = MaterialTheme.typography.bodySmall)
                    }
                    IconButton(onClick = { showFullPlayer = true }) {
                        Icon(Icons.Rounded.PlayArrow, contentDescription = "Reproducir", tint = Color.White)
                    }
                }
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yuukisong/player/ui/screens/YuukiPlayerWidget.kt',
    language: 'kotlin',
    content: `package com.yuukisong.player.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.yuukisong.player.data.AudioTrack
import com.yuukisong.player.ui.components.LiquidGlassSurface
import dev.chrisbanes.haze.HazeState

@Composable
fun YuukiPlayerWidget(
    track: AudioTrack,
    isPlaying: Boolean,
    progressFraction: Float,
    elapsedLabel: String,
    durationLabel: String,
    hazeState: HazeState,
    onBack: () -> Unit,
    onTogglePlay: () -> Unit,
    onPrev: () -> Unit,
    onNext: () -> Unit,
    onSeek: (Float) -> Unit
) {
    LiquidGlassSurface(
        hazeState = hazeState,
        shape = RoundedCornerShape(46.dp),
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 18.dp)
    ) {
        Column(
            modifier = Modifier.padding(horizontal = 24.dp, vertical = 22.dp),
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = onBack) {
                    Icon(Icons.Rounded.ChevronLeft, contentDescription = "Volver", tint = Color.White)
                }
                Text("Playing Now", color = Color.White, fontWeight = FontWeight.SemiBold)
                IconButton(onClick = { }) {
                    Icon(Icons.Rounded.MoreHoriz, contentDescription = "Opciones", tint = Color.White)
                }
            }

            Spacer(Modifier.height(18.dp))

            AsyncImage(
                model = track.albumArtUri,
                contentDescription = track.title,
                contentScale = ContentScale.Crop,
                modifier = Modifier
                    .size(210.dp)
                    .clip(RoundedCornerShape(28.dp))
            )

            Spacer(Modifier.height(22.dp))

            Text(
                text = track.title,
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.SemiBold,
                color = Color.White,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )
            Text(
                text = track.artist,
                style = MaterialTheme.typography.bodyLarge,
                color = Color.White.copy(alpha = 0.8f),
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )

            Spacer(Modifier.height(18.dp))

            Slider(
                value = progressFraction,
                onValueChange = onSeek,
                colors = SliderDefaults.colors(
                    thumbColor = Color.White,
                    activeTrackColor = Color.White,
                    inactiveTrackColor = Color.White.copy(alpha = 0.30f)
                )
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(elapsedLabel, color = Color.White.copy(alpha = 0.9f), style = MaterialTheme.typography.bodySmall)
                Text(durationLabel, color = Color.White.copy(alpha = 0.9f), style = MaterialTheme.typography.bodySmall)
            }

            Spacer(Modifier.height(12.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = { }) {
                    Icon(Icons.Rounded.Shuffle, contentDescription = "Aleatorio", tint = Color.White)
                }
                IconButton(onClick = onPrev) {
                    Icon(Icons.Rounded.FastRewind, contentDescription = "Anterior", tint = Color.White, modifier = Modifier.size(30.dp))
                }
                IconButton(onClick = onTogglePlay, modifier = Modifier.size(56.dp)) {
                    Icon(
                        imageVector = if (isPlaying) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                        contentDescription = "Reproducir o Pausar",
                        tint = Color.White,
                        modifier = Modifier.size(38.dp)
                    )
                }
                IconButton(onClick = onNext) {
                    Icon(Icons.Rounded.FastForward, contentDescription = "Siguiente", tint = Color.White, modifier = Modifier.size(30.dp))
                }
                IconButton(onClick = { }) {
                    Icon(Icons.Rounded.RepeatOne, contentDescription = "Repetir", tint = Color.White)
                }
            }
        }
    }
}
`,
  },
  {
    path: 'app/src/main/java/com/yuukisong/player/ui/screens/YuukiGlassNotification.kt',
    language: 'kotlin',
    content: `package com.yuukisong.player.ui.screens

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.*
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.yuukisong.player.data.AudioTrack
import com.yuukisong.player.ui.components.LiquidGlassSurface
import dev.chrisbanes.haze.HazeState

/**
 * Notificacion Liquid Glass para pantalla de bloqueo / panel flotante de YUUKI SONG.
 * Desenfoca y refracta en tiempo real el video MP4 de TextureView subyacente mediante Haze + AGSL.
 */
@Composable
fun YuukiGlassNotificationCard(
    track: AudioTrack,
    isPlaying: Boolean,
    progressFraction: Float,
    hazeState: HazeState,
    onTogglePlay: () -> Unit,
    onPrev: () -> Unit,
    onNext: () -> Unit
) {
    LiquidGlassSurface(
        hazeState = hazeState,
        shape = RoundedCornerShape(36.dp),
        modifier = Modifier
            .fillMaxWidth()
            .padding(horizontal = 16.dp)
    ) {
        Column(modifier = Modifier.padding(18.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                AsyncImage(
                    model = track.albumArtUri,
                    contentDescription = track.title,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier
                        .size(56.dp)
                        .clip(RoundedCornerShape(18.dp))
                )
                Spacer(Modifier.width(14.dp))
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = track.title,
                        color = Color.White,
                        fontWeight = FontWeight.SemiBold,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Text(
                        text = track.artist,
                        color = Color.White.copy(alpha = 0.8f),
                        style = MaterialTheme.typography.bodySmall,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                }
            }

            Spacer(Modifier.height(10.dp))

            LinearProgressIndicator(
                progress = { progressFraction },
                color = Color.White,
                trackColor = Color.White.copy(alpha = 0.28f),
                modifier = Modifier.fillMaxWidth().height(4.dp).clip(RoundedCornerShape(99.dp))
            )

            Spacer(Modifier.height(8.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceEvenly,
                verticalAlignment = Alignment.CenterVertically
            ) {
                IconButton(onClick = onPrev) {
                    Icon(Icons.Rounded.FastRewind, contentDescription = "Anterior", tint = Color.White)
                }
                IconButton(onClick = onTogglePlay) {
                    Icon(
                        imageVector = if (isPlaying) Icons.Rounded.Pause else Icons.Rounded.PlayArrow,
                        contentDescription = "Reproducir o Pausar",
                        tint = Color.White,
                        modifier = Modifier.size(30.dp)
                    )
                }
                IconButton(onClick = onNext) {
                    Icon(Icons.Rounded.FastForward, contentDescription = "Siguiente", tint = Color.White)
                }
            }
        }
    }
}
`,
  },
];
