# couppair

A cozy React Native app for couples, built with Expo SDK 58, TypeScript, and Expo Router. Original interactive 3D dragons, cream/sage light theme and dusk dark theme. No backend, API keys, or paid services required.

The Dragons tab has **Turn left**, **Front**, and **Turn right** controls. Colors, anatomy, and accessories update the real 3D mesh preview. Rendering uses Three.js and React Three Fiber, with Expo GL on native devices and WebGL in the browser. A clearly labeled 2D fallback appears if the renderer fails. Existing saved designs are preserved.

If using a native development build created before the 3D update, rebuild it to include Expo GL (`npx expo run:android`, `npx expo run:ios`, or an EAS development build). A JavaScript reload alone cannot add a native module. Compatible Expo Go versions already bundle Expo GL.

## Run

```powershell
cd C:\Projects\Perso\couppair
npm install
npm start
```

Use a compatible Expo Go version or a development build on Android/iOS. `npm run web` opens the browser version. Android native development needs Android Studio; iOS native builds need macOS/Xcode or EAS. A physical device was not used during development.

## Try the main flow

Enter your name, create a nest, then tap **Simulate partner accepting**. Both local acceptances are required before shared screens appear. Alternatively enter a demo code in the `CP-ABC123` format and accept, then simulate partner acceptance. No code is verified by a server and no invitation is delivered automatically.

Explore Home, Map, Dragons, Memories, and Settings. Save a dragon design; check in with a mood and support preference; preview a sample partner mood update; add a place and mark it visited to create a memory. Attach a local photo. Restart to verify persistence. Settings includes dark theme, reduced motion, notification quiet hours, JSON export, confirmed unpairing and confirmed local deletion.

## Checks

```powershell
npm run typecheck
npm run lint
npm test
npx expo export --platform web
npm run test:browser
```

Browser checks use Microsoft Edge and save screenshots under artifacts/. Android bundle verification: `npx expo export --platform android --output-dir dist-android`. This exports the JavaScript bundle; it does not create an APK.

See DOCUMENTATION.md for architecture, privacy boundaries, and integration work.

## Floating dragon over other Android apps

This requires the **custom Android app**, not Expo Go. The Android-only module lives in `modules/floating-dragon`; Expo autolinks it during prebuild. No manual edits to generated Android files are needed.

A locally built preview is available at `artifacts/couppair-preview.apk` (ARM64 phones and x86_64 emulators). Install it on your Android device, complete the local demo setup, then follow the permission steps below. It runs without Metro. This preview has been tested on the Android API 37 emulator; physical-phone testing is still needed.

```powershell
cd C:\Projects\Perso\couppair
npm run android
```

The npm command first runs a non-clean Android prebuild to apply the project's config plugins while preserving native caches. On Windows, `withWindowsNativeBuild` automatically configures CMake to keep generated filenames below the 260-character limit. This applies to debug builds as well as preview APKs.

Android Studio/SDK and a connected phone or emulator are needed for local builds. Open **Settings → Floating dragon over other apps**. Allow **Display over other apps**, return to couppair, allow companion notifications, then tap **Start floating dragon**. Press Home to see it above other apps. Drag to move, tap the dragon for a happy hop, wiggle and floating heart, close with the bubble's X, or tap **Stop dragon** in its notification. Tap the notification itself to reopen couppair. Android 8 or later is required.

The compact floating view uses a glossy transparent snapshot of your saved 3D dragon, with gentle movement. The character is about 28% smaller than the initial version, with a smaller visible close icon and its 44dp touch target preserved. It is not a live interactive 3D scene outside the app. Reduced motion replaces the tap animation with a brief still heart. Reopen the companion screen and use **Update floating dragon** after changing your design. Reduced motion is respected when starting/updating. It stops on lock/screen off, permission revocation, removal of the app task, disconnect, or data deletion; it never auto-starts after a reboot or kill. Some protected screens and device manufacturers may suppress overlays.

Rebuild with `npm run android` to get the smaller companion and tap reaction; these include native service changes. The saved `artifacts/couppair-preview.apk` predates this interaction update.

For a standalone preview APK with embedded JavaScript:

```powershell
npx expo prebuild --platform android --no-install --no-clean
cd android
.\gradlew.bat :app:assembleRelease "-PreactNativeArchitectures=arm64-v8a,x86_64" --init-script ..\tools\windows-native.gradle --max-workers=2
```

The generated template signs this local preview with the Android debug key. It is not a store release. The APK is generated under `android/app/build/outputs/apk/release/`. Production distribution requires your own signing setup and review of the foreground service declaration.

The Windows init script also supplies the filename limit and limits C++ compilation to two jobs per native build. It remains useful for direct preview builds. These settings have no effect on other operating systems. Limiting Gradle workers reduces memory use further while building alongside an emulator.

## Troubleshooting native 3D startup

If a previous session shows `TypeError: undefined is not a function` at `three.cjs -> process.emitWarning`, stop the Expo server with Ctrl+C and restart from this folder with `npx expo start --clear`. The Metro config routes Three.js (including Fiber's internal imports) to its ESM build, avoiding the Node-only CommonJS entry. No data reset or dependency edits are needed.
