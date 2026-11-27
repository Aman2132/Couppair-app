# couppair project context

Standalone React Native couples app at C:\Projects\Perso\couppair. Expo SDK 58, Expo Router, TypeScript, npm. Local demo only; no Firebase or shared Site Tracker data.

Commands: `npm start`, `npm run web`, `npm run typecheck`, `npm run lint`, `npm test`.

Read DOCUMENTATION.md before changing pairing, privacy, persistence or device permissions. Keep sample and connected behavior clear in UI. Never add silent background tracking or claim partner delivery without a service.

## Changelog

| Date       | Change                                                                                                                                                                                                                                                                        |
| ---------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 2026-11-27 | Made floating dragon ~28% smaller with a glossy capture finish and a tap-to-pet hop/wiggle/heart. Notification opens app; close remains accessible. Reduced motion shows a static heart. Requires npm run android to rebuild native service; saved preview APK predates this update. |
| 2026-11-27 | Applied Windows CMake filename limit automatically to normal debug builds using an Expo config plugin and non-clean npm preandroid hook. The earlier preview-only init-script fix did not cover npm run android. |
| 2026-11-27 | Continued floating dragon: fixed stopAsync Kotlin overload, release GL constructor/JNI stripping, Windows CMake paths, and inverted snapshot. Built installable ARM64/x86_64 APK; verified 3D rendering, permissions, Home/Clock overlay, drag/tap/close, notification Stop and screen-off shutdown on API 37 emulator. See DOCUMENTATION.md; physical phone still untested. |
| 2026-11-27 | Added opt-in Android floating companion: local Expo overlay/foreground service, rendered 3D snapshot, permission/status controls, drag/tap/close/notification stop, reduced motion, and shutdown on lock, revocation, disconnect or deletion. Requires a custom native build. |
| 2026-11-27 | Fixed native 3D import crash at Three r187 process.emitWarning by resolving all bare Three imports to ESM in Metro; added a regression test without that Node API and restart guidance.                                                                                       |
| 2026-11-27 | Added actual 3D dragons using Three.js, React Three Fiber and Expo GL, modeled accessories, editor rotation, focus-aware rendering, reduced motion and labeled fallback.                                                                                                      |
| 2026-11-27 | Created five-tab app with consent-gated local onboarding, SVG dragons, mood/support check-ins, reactions, places, memories with local photos, themes, accessibility, privacy controls and local export/deletion.                                                              |
