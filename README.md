<p align="center">
  <img src="assets/images/icon.png" alt="Rudra Radio & Music Icon" width="112" />
</p>

<h1 align="center">Rudra Radio &amp; Music</h1>

<p align="center">
  <strong>Zero-ads, neutral-charcoal Hi-Fi live world radio &amp; local music player for Android.</strong><br />
  React Native · Expo SDK 58 · TypeScript · <code>expo-audio</code> · Liquid Glass UI · Vinyl Sleeve &amp; Retro Cassette Stages.
</p>

<p align="center">
  <a href="https://github.com/rohitdev963/rudra-radio-expo/releases/latest">
    <img alt="Latest Release" src="https://img.shields.io/badge/Download-v1.3.1%20APK-FF6A4A?style=flat-square&labelColor=0B0E16" />
  </a>
  <img alt="Expo" src="https://img.shields.io/badge/Expo-SDK%2058-9EC5FF?style=flat-square&labelColor=0B0E16" />
  <img alt="React Native" src="https://img.shields.io/badge/React%20Native-0.88.2-38BDF8?style=flat-square&labelColor=0B0E16" />
  <img alt="Ads" src="https://img.shields.io/badge/Ads-Zero-34D399?style=flat-square&labelColor=0B0E16" />
  <img alt="License" src="https://img.shields.io/badge/License-MIT-C084FC?style=flat-square&labelColor=0B0E16" />
</p>

<p align="center">
  <a href="#screenshots">Screenshots</a> ·
  <a href="#whats-new-in-v131">What's New</a> ·
  <a href="#install">Install</a> ·
  <a href="#security-hardening">Security</a> ·
  <a href="#build-from-source">Build</a> ·
  <a href="#credits--licenses">Credits</a>
</p>

---

## Screenshots

<p align="center">
  <img src="docs/screenshots/demo.gif" width="240" alt="Rudra Radio & Music v1.2.2 Demo — Liquid Glass Icon, Live FM, Vinyl Sleeve, Cassette & Themes" />
</p>

<p align="center">
  <img src="docs/screenshots/radio.png" width="188" alt="Radio Discovery with Spotlight AmpPlayButton" />
  &nbsp;
  <img src="docs/screenshots/vinyl.png" width="188" alt="Vinyl Stage with LP Sleeve Slide-Out, Tonearm & Live ICY Metadata" />
  &nbsp;
  <img src="docs/screenshots/cassette.png" width="188" alt="Retro Cassette Deck with Dual Spinning Reels" />
  &nbsp;
  <img src="docs/screenshots/settings.png" width="188" alt="5 Animated Themes, Day/Night Sky Mood & Rotary Sleep Wheel" />
  &nbsp;
  <img src="docs/screenshots/library.png" width="188" alt="Library with Saved Stations, Playlists & Quick-Add Chips" />
</p>

<p align="center">
  <img src="docs/screenshots/theme-ring.png" width="188" alt="Radial Theme Ring — 6-Node Live Hexagon Theme Orb" />
  &nbsp;
  <img src="docs/screenshots/matrix.png" width="188" alt="Matrix Animated Theme with Native Digital Rain" />
  &nbsp;
  <img src="docs/screenshots/glass-menu.png" width="188" alt="Liquid Glass Long-Press Context Menu with Playlist Submenu" />
  &nbsp;
  <img src="docs/screenshots/equalizer.png" width="188" alt="5-Band Hardware Equalizer & Bass Boost" />
</p>

---

## What's New in v1.3.1
- **Live Matrix Digital Rain Fix (`App.tsx`, `PlayerBackdrop.tsx`, `MatrixRain.tsx`):** Fixed hardcoded `animate={false}` on the root `<PlayerBackdrop>` so Matrix rain now animates continuously across Radio, Music, Library, and Settings (auto-pausing cleanly while `NowPlayingModal` or `QueueDrawerModal` is open), added a cold-start `AppState` guard, and tracked initial column animations for clean teardown.
- **Cleaner Radio Home (`RadioScreen.tsx`):** Removed the `[1–5]` Quick-Dial Presets dock and its `quickDial` state/storage wiring for a calmer discovery layout *(genre chips and EQ presets remain intact)*.

## What's New in v1.3.0
- **Native Android Suite (`modules/rudra-native/`, auto-linked Expo module):**
  - **`4×2` Vinyl Player Home-Screen Widget** *(visually inspired by `pretty-panther-5`, MIT)*: HTTPS-only SSRF-guarded circular vinyl disc artwork with concentric grooves & spindle hole, Title/Live ICY subtitle, accent progress bar, and 1-tap `Prev | Play/Pause | Next`.
  - **`4×1` Compact Bar Widget:** Floating MiniPlayer-style bar with circular disc thumbnail, `Play/Pause | Next`, and progress hairline.
  - **Quick Settings Tile (`TileService`, API 24+):** Notification-shade `Rudra Radio` tile with live active state, station subtitle, and 1-tap Play/Pause.
  - **Real 5-Band Hardware Equalizer & Bass Boost (`EqualizerPanel.tsx`):** Attaches Android `Equalizer` + `BassBoost` to `expo-audio`'s live `ExoPlayer.audioSessionId`, with 6 Hi-Fi presets (`Flat`, `Bass`, `Vocal`, `Night`, `Rock`, `Lo-Fi`), zero-detent bi-polar vertical sliders, and `0–100%` Bass Boost.
- **Tactile UI & Theme Upgrades:**
  - **`RadialThemeRing` (`NowPlayingModal.tsx`):** In-player 6-node hexagon live Theme Orb + `Day/Night` toggle + live `<GlassSweep>` wave painted over Now Playing.
  - **`Matrix` 6th Animated Theme (`MatrixRain.tsx`):** 12 subtle battery-safe native-driver katakana/hex columns with luminance trails and background auto-pause.
  - **`GlassMenu` (`App.tsx`):** Unified Liquid Glass long-press context menu replacing stock `Alert.alert` across Radio, Music, and Library (inline `Add to Playlist ▸` submenu, Save/Remove, Share, destructive `Delete Custom Stream`).

## Previous Highlights
- **v1.2.2 (`versionCode=7`):** Liquid Glass Vinyl-Radio icon, 15 MIT-credited Liquid Glass ports, LP vinyl sleeve slide-out + `Cover → Vinyl` reconciliation fix, `MorphPlayPause` halo ring, persistent preset cache, lockscreen ICY sync, dynamic Music formats, Library quick search & playlist CRUD, and 1-tap `.json` restore.
- **v1.2.1 (`versionCode=6`):** Braun pocket radio icon, specular glass lens tab bar, 6 playback/UI bug fixes, `React.memo` perf optimization, and 5 MIT-credited Uiverse native controls (`SlidingSegment`, `PixelCoinSwitch`, `AmpPlayButton`, `AnimatedFaceIcon`, `RotaryWheelSelector`).
- **v1.2.0:** 5 animated player themes (`Charcoal`, `Aurora`, `Sunset Vinyl`, `Starfield`, `Synth Grid`), Day/Night Sky Mood switch, switchable `Cover | Vinyl | Cassette` stage, HTTPS-only live ICY reader, mixed playlists CRUD, JSON backup/restore, and Android 16 edge-to-edge polish.

*Designed to install cleanly alongside `com.rudra.radio` (archived legacy Java/Compose editions) and pair visually with **[Rudra Retro](https://github.com/rohitdev963/rudra-retro)**.*

---

## Install

1. Download `Rudra-Radio-Music-1.3.1-release.apk` and `Rudra-Radio-Music-1.3.1-release.apk.sha256` from the [Releases](../../releases/latest) page.
2. Verify checksum and install via ADB:
   ```bash
   sha256sum -c Rudra-Radio-Music-1.3.1-release.apk.sha256
   adb install -r Rudra-Radio-Music-1.3.1-release.apk
   ```

---

## Security Hardening
- Android manifest enforces `android:allowBackup="false"` and `android:usesCleartextTraffic="false"`.
- Strict JS-level HTTPS-only & SSRF guards (`src/services/security.ts`) blocking loopback, RFC1918, link-local, CGNAT, multicast, reserved IPv4/IPv6 literals, obfuscated hex/octal/decimal hosts, userinfo credentials, and control characters.
- Minimal Android permissions (`READ_MEDIA_AUDIO` / `READ_EXTERNAL_STORAGE` `maxSdkVersion=32`, `FOREGROUND_SERVICE_MEDIA_PLAYBACK`, `POST_NOTIFICATIONS`; no microphone, camera, photo/video, or overlay permissions).
- ICY metadata reader is strictly HTTPS-only, capped, and only polls active foreground live streams.
- See [SECURITY.md](SECURITY.md) for reporting guidelines.

---

## Build From Source
- **Node.js:** v22+ (use `npm.cmd` / `npx.cmd` on Windows PowerShell)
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
3. Output APK: `output/Rudra-Radio-Music-1.3.1-release.apk` (+ `.sha256`).

---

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
  - Radial theme ring menu (`RadialThemeRing.tsx`): `pretty-dolphin-68` by dexter-st (MIT)
  - Matrix digital rain theme (`MatrixRain.tsx`): `foolish-rabbit-13` by whoisyourdeadie (MIT)
  - 4×2 Vinyl Player widget layout (`modules/rudra-native/`): visually inspired by `pretty-panther-5` by hoshikawamaki (MIT)
- **Native Android Suite (`modules/rudra-native/`):** Home-screen widgets (`4×2` Vinyl Player + `4×1` Compact Bar), Quick Settings Tile (`TileService`), and real 5-band hardware `Equalizer` + `BassBoost` attached to `expo-audio`'s live `ExoPlayer` session.
- Morphing Play/Pause icon (`MorphPlayPause.tsx`): DevSnap-inspired geometric spring transition (native RN Views)
- Motion laws & glass controls adapted under MIT License from [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass) (Bilal Abdullah Gürşen, MIT):
  - `GlassToast.tsx`, `GlassVolumeSlider.tsx`, `GlassCounter.tsx` (upstream Transitions.dev "Spinning counter"), `GlassSweep.tsx` (upstream glimm.dev MIT), `GlassSlideToConfirm.tsx`, `GlassAccordion.tsx`, `GlassMarqueeBadge.tsx`, `GlassButtonGroup.tsx`, `GlassDialog.tsx`, `GlassMenu.tsx`, `GlassActionButton.tsx`, `CurvySearchBar.tsx` clear droplet, `RotaryWheelSelector.tsx` flick inertia, `RadioScreen.tsx` snap strip, and `BottomTabBar.tsx` drag-stretch (upstream Glass HQ / unzoid / ktiays MIT).
