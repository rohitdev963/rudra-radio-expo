# Security Policy

## Reporting a Vulnerability
Please do **not** open public issues for security vulnerabilities.
Use GitHub's private vulnerability reporting tab (if enabled) or contact the repository owner (`@rohitdev963`) privately with reproduction steps, affected version, and expected vs actual behavior.

## Security Design Summary
- **HTTPS-Only & SSRF Guards (`src/services/security.ts`):** Blocks cleartext URLs, loopback, RFC1918, link-local, CGNAT, multicast, reserved IPv4/IPv6 literals, obfuscated hex/octal/decimal IP encodings, userinfo credentials, and control characters.
- **Minimal Android Permissions:** Only network, foreground media playback, notifications, and scoped audio read permissions (`READ_MEDIA_AUDIO` / `READ_EXTERNAL_STORAGE` `maxSdkVersion=32`). No microphone, camera, photo/video, or overlay permissions.
- **Hardened Manifest:** `android:allowBackup="false"` and `android:usesCleartextTraffic="false"`.
- **Backup Restore Guard:** `.json` restore (`expo-document-picker`) enforces a 500 KB cap, safe URI verification, and strict schema sanitization before touching storage.
- **Capped ICY Metadata:** HTTPS-only, bounded reads active only while foregrounded on live radio streams.
