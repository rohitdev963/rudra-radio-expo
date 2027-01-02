# Rudra Radio & Music Expo (v1.2.2)

Neutral charcoal Hi-Fi mobile live radio & local music player built with **React Native**, **Expo SDK 58**, **TypeScript**, and **`expo-audio`** (`com.rudra.radio.expo`, `versionCode=7`).

Designed to install cleanly alongside `com.rudra.radio` (Rudra Radio Compose / Java TV editions) and pair visually with **Rudra Retro Mobile**.

## What's New in v1.2.2
- **Liquid Glass Vinyl-Radio Icon (Concept A) & Specular Glass UI:** Deep obsidian `#0B0E16` adaptive vinyl-radio icon with coral tuning arc, ice-blue glass refraction, Android 13+ monochrome vector silhouette, travelling glass lens tab bar (`BottomTabBar.tsx`), and 15 MIT-credited Liquid Glass motion/control ports (`GlassToast`, `GlassVolumeSlider`, `GlassCounter`, `GlassSweep`, `GlassSlideToConfirm`, `GlassAccordion`, `GlassMarqueeBadge`, `GlassButtonGroup`, `GlassDialog`, `GlassActionButton`, droplet search clear, flick-inertia sleep wheel, snap strip, and drag-stretch tab bar).
- **Now Playing Stage & Tactile Controls:** Square LP album sleeve slide-out in Vinyl mode, geometric spring-morphing `MorphPlayPause` button inside a rotating halo ring, horizontal artwork swipe skip with tilt + haptics, Braun Quick-Dial `[1–5]` presets bar, softened Starfield dots, and clean marquee clipping over blurred artwork.
- **Persistent Preset Cache & Smarter Discovery:** Instant cold-start preset loading from AsyncStorage with offline fallback, HTTPS-only `Global Top` query, normalized `streamUrl` deduplication, `name` + `tag` merged search (`radioBrowser.ts`), stream health tracking with warning indicators, and `CUSTOM` pill tags.
- **Live ICY Metadata on Lockscreen & Bluetooth:** Updates `updateLockScreenMetadata` in sync with live `StreamTitle` (apostrophe-safe parsing & leading track-number stripping), plus `Play Next` / `Add to Queue` long-press menu and `End of Track` sleep option.
- **Playback, Library & Backup Polish:** Seamless vinyl/cassette pause-resume rotation and `Cover → Vinyl` reconciliation fix (`ArtworkStage.tsx`), Spotlight `AmpPlayButton` real Play/Pause toggle, dynamic Music format filter chips + total duration, `Library` quick search & playlist rename/shuffle, 1-tap `.json` restore (`expo-document-picker`, 500 KB cap), `Touch Haptics` setting, and `React.memo` optimization.

## Previous Highlights
- **v1.2.1 (`versionCode=6`):** Braun pocket radio icon, specular glass lens tab bar, 6 playback/UI bug fixes, `React.memo` perf optimization, and 5 MIT-credited Uiverse native controls (`SlidingSegment`, `PixelCoinSwitch`, `AmpPlayButton`, `AnimatedFaceIcon`, `RotaryWheelSelector`).

### v1.2.0
- **Flagship 3D Adaptive App Icon & Matching Splash:** New full-bleed `1024×1024` **Cream Cassette-Radio** icon (`assets/images/icon.png`) with safe-zone-padded Android adaptive layers (`adaptive-icon-foreground.png` + `adaptive-icon-background.png`) designed as the matching sibling to Rudra Retro's icon.
- **5 Animated Player Themes & Day/Night Sky Mood:** `Charcoal`, `Aurora`, `Sunset Vinyl`, `Starfield`, and `Synth Grid` with smooth feathered `expo-linear-gradient` ambient washes (`PlayerBackdrop.tsx`) and animated **Day/Night Sky Mood** switch (`DayNightSwitch.tsx`).
- **Switchable Now Playing Stage (`Cover` | `Vinyl` | `Cassette`):** Interactive spinning vinyl turntable with animated brushed-metal **tonearm** & gimbal, retro twin-reel cassette deck, or clean cover art (`ArtworkStage.tsx`), plus swipe-down dismiss and pulsing live hairline.
- **Live ICY Stream Metadata:** Experimental HTTPS-only capped `StreamTitle` reader (`src/services/icyMeta.ts`) shows live song titles inside the Mini-Player and Now Playing sheet when foregrounded on live radio.
- **Upgraded Radio Discovery:** Rotating-border search bar (`CurvySearchBar.tsx`), custom HTTPS stream creator (`+`), **Surprise Me** (`🎲`), **Jump Back In** recents strip, regional presets (`India`, `Lo-Fi`, `Hindi`, `90s`, `Punjabi`, `Tamil`, `Telugu`, `Marathi`, `Bhakti`), `lastcheckok` filtering, smart monograms (`BF`/`BR`), and bitrate/codec subtitles.
- **Upgraded Local Music & Playlists:** `A–Z` / `Longest` / `Format` sorting, `Hide <30s (N)` clip filter, filename title cleanup, **Saved | Lists | Recent** tabs in **Library** with mixed radio/local playlists CRUD, quick-add popular chips, 4-step volume/mute bar, and local playback speed selector (`0.75×`–`2×`).
- **JSON Backup & Restore:** Share/export favorites, custom streams, playlists, and settings via Android Share Sheet (`Share.share`) and restore from pasted JSON.
- **Android 16 Polish Fixes:** Dynamic `StatusBar.currentHeight` top insets across all screens and in-window `NowPlayingModal` (eliminating edge-to-edge status bar overlap), smooth non-banded ambient backdrop gradients, cleaned `+ List` action label, removed duplicate live bitrate footer, and live `‖ Playing` hero pill state.

## Security Hardening
- Android manifest enforces `android:allowBackup="false"` and `android:usesCleartextTraffic="false"`.
- Strict JS-level HTTPS-only & SSRF guards (`src/services/security.ts`) blocking loopback, RFC1918, link-local, CGNAT, multicast, reserved IPv4/IPv6 literals, obfuscated hex/octal/decimal hosts, userinfo credentials, and control characters.
- Minimal Android permissions (`READ_MEDIA_AUDIO` / `READ_EXTERNAL_STORAGE` `maxSdkVersion=32`, `FOREGROUND_SERVICE_MEDIA_PLAYBACK`, `POST_NOTIFICATIONS`; no microphone, camera, photo/video, or overlay permissions).
- ICY metadata reader is strictly HTTPS-only, capped, and only polls active foreground live streams.

## Install Release APK
1. Download `Rudra-Radio-Music-1.2.2-release.apk` and `Rudra-Radio-Music-1.2.2-release.apk.sha256` from the [Releases](../../releases) page.
2. Verify checksum and install via ADB:
   ```bash
   sha256sum -c Rudra-Radio-Music-1.2.2-release.apk.sha256
   adb install -r Rudra-Radio-Music-1.2.2-release.apk
   ```

## Toolchain & Build
- **Node.js:** v26+ (always use `npm.cmd` / `npx.cmd` on Windows PowerShell)
- **JDK:** 17
- **Android SDK:** Platform `android-37.0`, Build-Tools `37.0.0`, NDK `27.1.12297006`, CMake `3.22.1`
- **Target:** `minSdk=24`, `targetSdk=36`, ABIs `armeabi-v7a` + `arm64-v8a`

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
3. Output APK: `output/Rudra-Radio-Music-1.2.2-release.apk` (+ `.sha256`).

## Credits & Licenses
- Project License: [MIT License](LICENSE) — third-party assets and adapted components retain their respective licenses below.
- Directory: [Radio-Browser](https://www.radio-browser.info/)
- Fonts: Plus Jakarta Sans, Outfit, JetBrains Mono (SIL OFL 1.1) — see `assets/licenses/`
- 3D Artwork: [3dicons](https://github.com/realvjy/3dicons) by Vijay Verma (CC0 1.0 Universal) — see `assets/licenses/3dicons/`
- UI Elements adapted under MIT License from [Uiverse.io](https://uiverse.io/):
  - Search bar (`CurvySearchBar.tsx`): `curvy-earwig-22` by Lakshay-art (MIT)
  - Day/Night sky switch (`DayNightSwitch.tsx`): `strong-squid-82` by Galahhad (MIT)
  - Metallic glass segment glider (`SlidingSegment.tsx`): `slimy-chipmunk-97` by chase2k25 (MIT)
  - Pixel-coin rolling switch (`PixelCoinSwitch.tsx`): `foolish-elephant-3` by santhosh_2608 (MIT)
  - Amplifier play button (`AmpPlayButton.tsx`): `red-crab-98` by dexter-st (MIT)
  - Animated empty-state face (`AnimatedFaceIcon.tsx`): `new-cougar-63` by preet_7613 (MIT)
  - Rotary sleep timer wheel (`RotaryWheelSelector.tsx`): `little-wombat-0` by byllzz (MIT)
- Morphing Play/Pause icon (`MorphPlayPause.tsx`): DevSnap-inspired geometric spring transition (native RN Views)
- Motion laws & glass controls adapted under MIT License from [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass) (Bilal Abdullah Gürşen, MIT):
  - `GlassToast.tsx` (`glass-toast.tsx`), `GlassVolumeSlider.tsx` (`controls/glass/physics.ts`), `GlassCounter.tsx` (`glass-counter.tsx`, upstream Transitions.dev "Spinning counter"), `GlassSweep.tsx` (`glass-sweep.ts`, upstream glimm.dev MIT), `GlassSlideToConfirm.tsx` (`glass-slide-to-confirm.tsx`), `GlassAccordion.tsx` (`glass-accordion.tsx`), `GlassMarqueeBadge.tsx` (`glass-badge.tsx`), `GlassButtonGroup.tsx` (`glass-button-group.tsx`), `GlassDialog.tsx` (`glass-dialog.tsx`), `GlassActionButton.tsx` (`glass-action-button.tsx`), `CurvySearchBar.tsx` clear droplet (`glass-input.tsx`), `RotaryWheelSelector.tsx` flick inertia (`glass-date-reel.tsx`), `RadioScreen.tsx` snap strip (`glass-carousel.tsx`), and `BottomTabBar.tsx` drag-stretch (`glass-tab-bar-motion.ts`, upstream Glass HQ / unzoid / ktiays MIT).
