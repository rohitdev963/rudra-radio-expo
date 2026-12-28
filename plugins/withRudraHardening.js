const {
  withAndroidManifest,
  withAppBuildGradle,
  withGradleProperties,
} = require('expo/config-plugins');

/**
 * Local Android hardening & release signing plugin:
 * - Disables backups and cleartext HTTP traffic.
 * - Marks touchscreen/microphone/leanback optional for broad compatibility.
 * - Strips unneeded permissions (microphone, image/video media, external write, overlay).
 * - Scopes READ_EXTERNAL_STORAGE to API <= 32.
 * - Configures release signing from gitignored signing/keystore.properties (or env vars).
 * - Targets real phone ABIs (armeabi-v7a, arm64-v8a) and sizes Gradle JVM for R8.
 */
const BLOCKED_PERMISSIONS = new Set([
  'android.permission.RECORD_AUDIO',
  'android.permission.READ_MEDIA_IMAGES',
  'android.permission.READ_MEDIA_VIDEO',
  'android.permission.READ_MEDIA_VISUAL_USER_SELECTED',
  'android.permission.WRITE_EXTERNAL_STORAGE',
  'android.permission.SYSTEM_ALERT_WINDOW',
]);

function applyManifestHardening(config) {
  return withAndroidManifest(config, (mod) => {
    const manifest = mod.modResults.manifest;
    const app = manifest.application && manifest.application[0];
    if (app && app.$) {
      app.$['android:allowBackup'] = 'false';
      app.$['android:usesCleartextTraffic'] = 'false';
      app.$['android:supportsRtl'] = 'true';
    }

    if (!Array.isArray(manifest['uses-feature'])) {
      manifest['uses-feature'] = [];
    }
    const ensureFeature = (name, required) => {
      const existing = manifest['uses-feature'].find(
        (f) => f && f.$ && f.$['android:name'] === name
      );
      if (existing) {
        existing.$['android:required'] = String(required);
      } else {
        manifest['uses-feature'].push({
          $: {
            'android:name': name,
            'android:required': String(required),
          },
        });
      }
    };
    ensureFeature('android.hardware.touchscreen', false);
    ensureFeature('android.hardware.microphone', false);
    ensureFeature('android.software.leanback', false);

    if (Array.isArray(manifest['uses-permission'])) {
      manifest['uses-permission'] = manifest['uses-permission']
        .filter((p) => {
          const name = p && p.$ && p.$['android:name'];
          return name && !BLOCKED_PERMISSIONS.has(name);
        })
        .map((p) => {
          if (p.$['android:name'] === 'android.permission.READ_EXTERNAL_STORAGE') {
            p.$['android:maxSdkVersion'] = '32';
          }
          return p;
        });
    }

    return mod;
  });
}

function applyReleaseSigning(config) {
  return withAppBuildGradle(config, (mod) => {
    let contents = mod.modResults.contents;
    if (!contents.includes('rudraKeystoreProps')) {
      const loaderBlock = `
def rudraKeystoreProps = new Properties()
def rudraKeystorePropsFile = new File(rootDir, "../signing/keystore.properties")
if (rudraKeystorePropsFile.exists()) {
    rudraKeystorePropsFile.withInputStream { rudraKeystoreProps.load(it) }
}
`;
      contents = contents.replace(
        'android {',
        `${loaderBlock}\nandroid {`
      );
      const releaseSigningConfig = `        release {
            def sf = System.getenv("RUDRA_EXPO_STORE_FILE") ?: rudraKeystoreProps["storeFile"]
            def sp = System.getenv("RUDRA_EXPO_STORE_PASSWORD") ?: rudraKeystoreProps["storePassword"]
            def ka = System.getenv("RUDRA_EXPO_KEY_ALIAS") ?: rudraKeystoreProps["keyAlias"]
            def kp = System.getenv("RUDRA_EXPO_KEY_PASSWORD") ?: rudraKeystoreProps["keyPassword"]
            if (sf && sp && ka && kp) {
                def sfFile = new File(sf)
                storeFile sfFile.isAbsolute() ? sfFile : new File(rootDir, sf)
                storePassword sp
                keyAlias ka
                keyPassword kp
            }
        }`;
      contents = contents.replace(
        /signingConfigs\s*\{\s*debug\s*\{[\s\S]*?\}\s*\}/,
        (match) => match.slice(0, -1) + releaseSigningConfig + '\n    }'
      );
      contents = contents.replace(
        /(buildTypes\s*\{[\s\S]*?release\s*\{[\s\S]*?)signingConfig\s+signingConfigs\.debug/,
        `$1signingConfig (signingConfigs.release.storeFile != null ? signingConfigs.release : signingConfigs.debug)`
      );
      contents = contents.replace(
        /namespace\s+['"]com\.rudra\.radio\.expo['"]/,
        `namespace 'com.rudra.radio.expo'\n    if (System.getenv("RUDRA_CXX_DIR")) {\n        externalNativeBuild {\n            cmake {\n                buildStagingDirectory file(System.getenv("RUDRA_CXX_DIR"))\n            }\n        }\n    }`
      );
      contents = contents.replace(
        /(versionName\s+["'][^"']+["'])/,
        `$1\n        externalNativeBuild {\n            cmake {\n                arguments "-DCMAKE_OBJECT_PATH_MAX=128"\n            }\n        }`
      );
    }
    mod.modResults.contents = contents;
    return mod;
  });
}

function applyGradleTuning(config) {
  return withGradleProperties(config, (mod) => {
    const setProp = (key, value) => {
      const existing = mod.modResults.find((item) => item.type === 'property' && item.key === key);
      if (existing) {
        existing.value = value;
      } else {
        mod.modResults.push({ type: 'property', key, value });
      }
    };
    setProp('reactNativeArchitectures', 'armeabi-v7a,arm64-v8a');
    setProp('org.gradle.jvmargs', '-Xmx4096m -XX:MaxMetaspaceSize=1024m');
    setProp('edgeToEdgeEnabled', 'false');
    return mod;
  });
}

module.exports = function withRudraHardening(config) {
  let c = applyManifestHardening(config);
  c = applyReleaseSigning(c);
  c = applyGradleTuning(c);
  return c;
};
