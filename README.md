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
    <img alt="Latest Release" src="https://img.shields.io/badge/Download-v1.2.2%20APK-FF6A4A?style=flat-square&labelColor=0B0E16" />
  </a>
  <img alt="Expo" src="https://img.shields.io/badge/Expo-SDK%2058-9EC5FF?style=flat-square&labelColor=0B0E16" />
  <img alt="React Native" src="https://img.shields.io/badge/React%20Native-0.88.2-38BDF8?style=flat-square&labelColor=0B0E16" />
  <img alt="Ads" src="https://img.shields.io/badge/Ads-Zero-34D399?style=flat-square&labelColor=0B0E16" />
  <img alt="License" src="https://img.shields.io/badge/License-MIT-C084FC?style=flat-square&labelColor=0B0E16" />
</p>

<p align="center">
  <a href="#screenshots">Screenshots</a> ·
  <a href="#whats-new-in-v122">What's New</a> ·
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
  <img src="docs/screenshots/radio.png" width="188" alt="Radio Discovery with Spotlight AmpPlayButton & Quick-Dial 1-5" />
  &nbsp;
  <img src="docs/screenshots/vinyl.png" width="188" alt="Vinyl Stage with LP Sleeve Slide-Out, Tonearm & Live ICY Metadata" />
  &nbsp;
  <img src="docs/screenshots/cassette.png" width="188" alt="Retro Cassette Deck with Dual Spinning Reels" />
  &nbsp;
  <img src="docs/screenshots/settings.png" width="188" alt="5 Animated Themes, Day/Night Sky Mood & Rotary Sleep Wheel" />
  &nbsp;
  <img src="docs/screenshots/library.png" width="188" alt="Library with Saved Stations, Playlists & Quick-Add Chips" />
</p>

---

## What's New in v1.2.2
- **Liquid Glass Vinyl-Radio Icon & Specular Glass UI:** Deep obsidian `#0B0E16` adaptive vinyl-radio icon with coral tuning arc, ice-blue glass refraction, Android 13+ monochrome vector silhouette, travelling glass lens tab bar (`BottomTabBar.tsx`), and 15 MIT-credited Liquid Glass motion/control ports (`GlassToast`, `GlassVolumeSlider`, `GlassCounter`, `GlassSweep`, `GlassSlideToConfirm`, `GlassAccordion`, `GlassMarqueeBadge`, `GlassButtonGroup`, `GlassDialog`, `GlassActionButton`, droplet search clear, flick-inertia sleep wheel, snap strip, and drag-stretch tab bar).
- **Now Playing Stage & Tactile Controls:** Square LP album sleeve slide-out in Vinyl mode with brushing tonearm (`Cover → Vinyl` reconciliation fix in `ArtworkStage.tsx`), geometric spring-morphing `MorphPlayPause` button inside a rotating halo ring, horizontal artwork swipe skip with tilt + haptics, Braun Quick-Dial `[1–5]` presets bar, softened Starfield dots, and clean marquee clipping over blurred artwork.
- **Persistent Preset Cache & Smarter Discovery:** Instant cold-start preset loading from AsyncStorage with offline fallback, HTTPS-only `Global Top` query, normalized `streamUrl` deduplication, `name` + `tag` merged search (`radioBrowser.ts`), stream health tracking with warning indicators, and `CUSTOM` pill tags.
- **Live ICY Metadata on Lockscreen & Bluetooth:** Updates `updateLockScreenMetadata` in sync with live `StreamTitle` (apostrophe-safe parsing & leading track-number stripping), plus `Play Next` / `Add to Queue` long-press menu and `End of Track` sleep option.
- **Playback, Library & Backup Polish:** Seamless vinyl/cassette pause-resume rotation, Spotlight `AmpPlayButton` real Play/Pause toggle, dynamic Music format filter chips + total duration, `Library` quick search & playlist rename/shuffle, 1-tap `.json` restore (`expo-document-picker`, 500 KB cap), `Touch Haptics` setting, and `React.memo` optimization.

## Previous Highlights
- **v1.2.1 (`versionCode=6`):** Braun pocket radio icon, specular glass lens tab bar, 6 playback/UI bug fixes, `React.memo` perf optimization, and 5 MIT-credited Uiverse native controls (`SlidingSegment`, `PixelCoinSwitch`, `AmpPlayButton`, `AnimatedFaceIcon`, `RotaryWheelSelector`).
- **v1.2.0:** 5 animated player themes (`Charcoal`, `Aurora`, `Sunset Vinyl`, `Starfield`, `Synth Grid`), Day/Night Sky Mood switch, switchable `Cover | Vinyl | Cassette` stage, HTTPS-only live ICY reader, mixed playlists CRUD, JSON backup/restore, and Android 16 edge-to-edge polish.

*Designed to install cleanly alongside `com.rudra.radio` (archived legacy Java/Compose editions) and pair visually with **[Rudra Retro](https://github.com/rohitdev963/rudra-retro)**.*

---

## Install

1. Download `Rudra-Radio-Music-1.2.2-release.apk` and `Rudra-Radio-Music-1.2.2-release.apk.sha256` from the [Releases](../../releases/latest) page.
2. Verify checksum and install via ADB:
   ```bash
   sha256sum -c Rudra-Radio-Music-1.2.2-release.apk.sha256
   adb install -r Rudra-Radio-Music-1.2.2-release.apk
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
3. Output APK: `output/Rudra-Radio-Music-1.2.2-release.apk` (+ `.sha256`).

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
- Morphing Play/Pause icon (`MorphPlayPause.tsx`): DevSnap-inspired geometric spring transition (native RN Views)
- Motion laws & glass controls adapted under MIT License from [Liquid Glass UI](https://github.com/bilalgursen/liquid-glass) (Bilal Abdullah Gürşen, MIT):
  - `GlassToast.tsx`, `GlassVolumeSlider.tsx`, `GlassCounter.tsx` (upstream Transitions.dev "Spinning counter"), `GlassSweep.tsx` (upstream glimm.dev MIT), `GlassSlideToConfirm.tsx`, `GlassAccordion.tsx`, `GlassMarqueeBadge.tsx`, `GlassButtonGroup.tsx`, `GlassDialog.tsx`, `GlassActionButton.tsx`, `CurvySearchBar.tsx` clear droplet, `RotaryWheelSelector.tsx` flick inertia, `RadioScreen.tsx` snap strip, and `BottomTabBar.tsx` drag-stretch (upstream Glass HQ / unzoid / ktiays MIT).
