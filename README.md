# Rudra Radio & Music Expo (v1.1.2)

Neutral charcoal Hi-Fi mobile live radio & local music player built with **React Native**, **Expo SDK 58**, **TypeScript**, and **`expo-audio`** (`com.rudra.radio.expo`, `versionCode=4`).

Designed to install cleanly alongside `com.rudra.radio` (Rudra Radio Compose / Java TV editions).

## Features
- **Live World Radio (`Radio-Browser`):** HTTPS mirror discovery via `all.api.radio-browser.info/json/servers` restricted strictly to `.radio-browser.info`, LRU response caching, category presets (India, Lo-Fi, Hindi, Chill, Synthwave, Jazz, News, Global Top), debounced station search, pull-to-refresh, and single auto-reconnect on stream drop.
- **Security Hardening:**
  - Android manifest enforces `android:allowBackup="false"` and `android:usesCleartextTraffic="false"`.
  - Strict JS-level HTTPS-only & SSRF guards (`src/services/security.ts`) blocking loopback, RFC1918, link-local, CGNAT, multicast, reserved IPv4/IPv6 literals, obfuscated hex/octal/decimal hosts, userinfo credentials, and control characters.
  - Minimal Android permissions (`READ_MEDIA_AUDIO` / `READ_EXTERNAL_STORAGE` `maxSdkVersion=32`, `FOREGROUND_SERVICE_MEDIA_PLAYBACK`, `POST_NOTIFICATIONS`; no microphone, camera, photo/video, or overlay permissions).
- **Local Phone Music:** Device audio scan via `expo-media-library/legacy` (granular `audio` permission only) + manual multi-file import via `expo-document-picker` (MP3, M4A, AAC, FLAC, OGG, Opus, WAV).
- **Background Playback & Lock-Screen Controls:** `expo-audio` foreground media playback service (`AudioControlsService`) with lock-screen / notification metadata and transport controls.
- **Editorial Charcoal Hi-Fi UI (v1.1.0):** Apple Music / Tidal inspired neutral charcoal palette (`#0B0B0D` canvas, `#151518` surface, `#F5F5F7` warm white primary, restrained `#FF5A3C` coral live/heart cue), native Android 16 `WindowInsetsCompat` system-bar/cutout/IME protection in `MainActivity.kt`, in-window full-screen **Now Playing** and **Queue** overlays (no separate Dialog inset collision), clean borderless hairline rows, smart station title formatting, watermarked-favicon filtering with studio monogram tiles, 4 tabs (**Radio**, **Music**, **Library**, **Settings**), persistent detached **Mini-Player**, **Sleep Timer** (`Off / 15m / 30m / 45m / 60m`), composite-only micro-EQ animation honoring Reduced Motion, subtle haptics, and Android hardware `BackHandler` stack.
- **Local Persistence:** `AsyncStorage` stores favorites, recently played history, imported tracks, and playback settings.

## Toolchain & Build
- **Node.js:** v26+ (always use `npm.cmd` / `npx.cmd` on Windows PowerShell)
- **JDK:** 17
- **Android SDK:** Platform `android-37.0`, Build-Tools `37.0.0`, NDK `27.1.12297006`, CMake `3.22.1`

### Verify TypeScript & Security Guards
```powershell
npx.cmd tsc --noEmit
node -e "import('./src/services/security.ts').then(m => console.log(m.isSafePublicHttpsUrl('https://de1.api.radio-browser.info')))"
```

### Build Signed Release APK
1. Create a local gitignored `signing/keystore.properties` (or set `RUDRA_EXPO_STORE_FILE`, `RUDRA_EXPO_STORE_PASSWORD`, `RUDRA_EXPO_KEY_ALIAS`, `RUDRA_EXPO_KEY_PASSWORD` env vars).
2. Run:
   ```powershell
   npx.cmd expo prebuild --platform android --no-install --clean
   cd android
   .\gradlew.bat assembleRelease --no-daemon
   ```
3. Output APK: `output/Rudra-Radio-Expo-1.1.2-release.apk` (+ `.sha256`).

## Credits & Licenses
- Directory: [Radio-Browser](https://www.radio-browser.info/)
- Fonts: Plus Jakarta Sans, Outfit, JetBrains Mono (SIL OFL 1.1) — see `assets/licenses/`
- 3D Artwork: [3dicons](https://github.com/realvjy/3dicons) by Vijay Verma (CC0 1.0 Universal) — see `assets/licenses/3dicons/`
