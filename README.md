# couppair

A cozy React Native app for couples, built with Expo SDK 58, TypeScript, and Expo Router. Original interactive 3D dragons, cream/sage light theme and dusk dark theme. The local demo needs no backend. Optional interactive maps use your Mapbox public token and internet access.

The launcher icon is the selected small sage dragon with a coral heart. Android includes adaptive
and themed icon assets. Rebuild/update with `npm run android -- --device` to see icon changes;
Metro reload does not update the installed launcher icon.

The Dragons tab has **Turn left**, **Front**, and **Turn right** controls. Colors, anatomy, and accessories update the real 3D mesh preview. Rendering uses Three.js and React Three Fiber, with Expo GL on native devices and WebGL in the browser. A clearly labeled 2D fallback appears if the renderer fails. Existing saved designs are preserved.

If using a native development build created before the 3D update, rebuild it to include Expo GL (`npx expo run:android`, `npx expo run:ios`, or an EAS development build). A JavaScript reload alone cannot add a native module. Compatible Expo Go versions already bundle Expo GL.

## Run

```powershell
cd C:\Projects\Perso\couppair
npm install
npm run android -- --device
```

In later sessions, `npm start` starts Metro for the custom development client, matching Site Tracker's workflow.
For the first Android install or native changes, connect a USB phone with USB debugging enabled and
run `npm run android -- --device`. Later JavaScript edits use Fast Refresh without reinstalling.
The floating dragon needs this custom app; Expo Go cannot load its native overlay service.
`npm run web` opens the browser version. Local Android builds need the Android SDK and a compatible
JDK; iOS native builds need macOS/Xcode or EAS. Physical-device behavior still needs verification.

## Mapbox setup

1. Open https://console.mapbox.com/account/access-tokens/ and copy your **Default public token** (`pk.`).
2. In `.env.local` in this project, set `EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN=pk.your_actual_public_token`.
   `.env.example` is a blank template; `.env.local` is ignored by Git. Never use a secret `sk.` token.
3. Stop any running Metro server, then run `npm run android -- --device` to rebuild/install the
   native Mapbox module. The plugin and SDK are already configured. No secret download token is needed.
4. Open **Map** and choose **Use my location & find date spots** (or browse without GPS).
   After consent, each visit centers on a fresh foreground location reading. The map has a dragon
   marker, category filters, tappable place pins/cards, recenter and **Search this area** controls.
   Later sessions use `npm start`. A changed token needs a Metro restart/full reload; it does not
   require another native rebuild once Mapbox is installed.

Mapbox requests the areas you view; nearby discovery sends rounded coordinates to OpenStreetMap's
public Overpass service. No background tracking or partner sharing runs. The map's location is held
in memory; only your consent choice is saved. Telemetry is disabled and attribution remains visible.
Nearby places cover a 5 km radius; public-service availability and OSM coverage vary. Three curated
Kathmandu Valley landmarks also load immediately when nearby, with source links; these are not
ratings or a worldwide popularity directory. If live search fails, available landmarks remain visible.
Tap a place for directions or a prefilled saved date idea. The bookmark opens **Saved date ideas**;
existing free-text saved ideas are not automatically geocoded/pinned. Web keeps the saved-place list.
This map UI update needs only a reload on a development build that already includes Mapbox.

For EAS builds, set the same `EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN` in the matching Expo/EAS environment;
the ignored `.env.local` file is not uploaded. Public variables are embedded in the application bundle.

If the map reports a fresh reload is needed, or Metro logs `Requiring unknown module`, stop the old
Metro server and run `npm start -- --clear`, then reload the existing app. A stale JavaScript module
graph does not require another APK install. Only a missing native Mapbox module requires rebuilding.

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

The npm command first runs a non-clean Android prebuild to apply the project's config plugins while preserving native caches. On Windows, `withWindowsNativeBuild` automatically configures CMake to keep generated filenames below the 260-character limit, limits Gradle to two workers, and limits C++ compile/link jobs. This applies to debug builds as well as preview APKs. Like Site Tracker, local/development/preview builds target `arm64-v8a` phones and `x86_64` emulators; the EAS production profile keeps Expo's default architectures.

Metro excludes native build output from its watchers and invalidates its transform cache when
`package-lock.json` changes, following Site Tracker's setup while preserving the Three.js resolver.
`eas.json` has matching development (dev-client APK), preview (standalone APK), and production (AAB)
profiles. After connecting your own Expo account/project, use `npx eas-cli@latest build --platform android --profile development`
(or `preview` / `production`). No cloud build or account linking runs automatically.

Android Studio/SDK and a connected phone or emulator are needed for local builds. Open **Settings → Floating dragon over other apps**. Allow **Display over other apps**, return to couppair, allow companion notifications, then tap **Start floating dragon**. Press Home to see it above other apps. Drag to move; releasing snaps it to the nearest left/right edge. A bottom **×** target appears while dragging: drop the dragon there to remove it. The target highlights when ready to remove. Tap the dragon to cycle through happy, winking, and surprised facial expressions with a hop and floating heart/sparkle. You can also use **Stop dragon** in its notification or the app to stop it (there is no permanent X on the bubble). Tap the notification itself to reopen couppair. Android 8 or later is required.

The Messenger-sized floating bubble (`74dp` character in a `78×88dp` window) uses high-gloss clearcoat snapshots of your saved 3D dragon and its four expressions (`neutral`, `happy`, `wink`, `surprised`), with gentle idle movement. Use **Try another face** on the companion screen to preview expressions before starting. It is not a live interactive 3D scene outside the app. Reduced motion shows each tapped expression and symbol without hop or idle bobbing. Reopen the companion screen and use **Update floating dragon** after changing your design. Reduced motion is respected when starting/updating. It stops on lock/screen off, permission revocation, removal of the app task, disconnect, or data deletion; it never auto-starts after a reboot or kill. Some protected screens and device manufacturers may suppress overlays.

Rebuild with `npm run android -- --device` (or rebuild the preview APK below) to pick up edge snapping and drag-to-remove along with the Messenger-sized bubble, high-gloss finish and tap expressions; these include native module and service changes. Install over the existing app to preserve local data.

For a standalone preview APK with embedded JavaScript:

```powershell
npx expo prebuild --platform android --no-install --no-clean
cd android
.\gradlew.bat :app:assembleRelease --max-workers=2
```

The generated template signs this local preview with the Android debug key. It is not a store release. The APK is generated under `android/app/build/outputs/apk/release/`. Production distribution requires your own signing setup and review of the foreground service declaration.

The config plugin applies `tools/windows-native.gradle` automatically after prebuild, so direct
Gradle builds also receive the Windows limits. These limits have no effect on other operating systems.

## Troubleshooting native 3D startup

If a previous session shows `TypeError: undefined is not a function` at `three.cjs -> process.emitWarning`, stop the Expo server with Ctrl+C and restart from this folder with `npx expo start --clear`. The Metro config routes Three.js (including Fiber's internal imports) to its ESM build, avoiding the Node-only CommonJS entry. No data reset or dependency edits are needed.
