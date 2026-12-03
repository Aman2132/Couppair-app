# couppair documentation

## 1. Architecture and setup

Expo SDK 58 / React Native / TypeScript / Expo Router. Start with `npm start`; browser with `npm run web`. The app name is configured in app.json and `APP_NAME` in src/domain/models.ts. Native bundle IDs are com.couppair.app; change before store publication. No relation to the Site Tracker Firebase project.

### App icon

The approved app image is a single small sage-green dragon with a coral heart above its head on
warm ivory. `app.json` points to `assets/couppair-dragon-icon.png` (1024px PNG). Android adaptive
icons use `assets/couppair-dragon-adaptive.png` over `#FFF6E6`, with
`assets/couppair-dragon-monochrome.png` providing the Android 13+ themed silhouette. The foreground
keeps the dragon and heart within Android's central safe area for different launcher masks.
`assets/couppair-dragon-icon-source.png` preserves the selected original; the transparent source is
`assets/couppair-dragon-foreground-source.png`. All assets live in the repository.

Created with the built-in imagegen tool. Original prompt: one compact seated sage-green cartoon
dragon, cream belly, tiny folded wings/horns, small dark eyes and a relaxed smile, one small coral
heart above, matte 2.5D shading, generous ivory space; no exaggerated eyes, blush, scales or text.
The adaptive edit removes only the ivory background/ground shadow while preserving the selected
dragon, heart and composition; launcher-sized PNGs and the monochrome alpha layer are derived
from that cutout. Changing the icon requires `npm run android -- --device` to rebuild/update the
installed app; Metro refresh cannot update launcher resources. No uninstall is needed.

Verified 2026-11-30: TypeScript, Expo lint and non-clean Android prebuild pass. All three configured
PNG assets are 1024×1024; adaptive foreground transparency and round-mask placement were checked.
Expo generated density-specific launcher images and adaptive XML referencing the new foreground,
monochrome layer and ivory background. No new APK was built or installed for this icon-only change.

Routes live in src/app. Reusable components and original SVG art are in src/components. Typed domain models live in src/domain. State is managed by NestProvider in src/state/store.tsx. StateRepository isolates AsyncStorage behind load/save/clear. Writes are serialized to avoid older state overwriting newer state. Loading and save errors expose retry controls. Persistence errors do not silently claim successful durable saving.

## 2. Features and demo boundaries

Onboarding and code acceptance simulate a two-person pairing on one device. Shared tabs are gated until both local acceptances. Partner identity and mood changes are samples. Codes do not authenticate, verify invitations, or connect devices. Native share opens the system sheet only at a user's request. Reactions remain local and explicitly report no delivery.

Dragon editor supports names, body/accent palettes, eyes, horns, wings, tail, belly, and ten accessory choices (including beanie, headphones, and shades) with live 3D previews, save, undo, and reset. It also hosts the Cozy Growth care loop (Feed Berry / Pet XP, 4 evolution stages from Hatchling to Sky Guardian, daily streak, and care log) and five Cozy Nest room themes (`cozy`, `starlight`, `sakura`, `campfire`, `botanical`). Home surfaces the anniversary/days-together counter, Answer-to-Reveal Daily Spark prompts, the finger-drawn Sticky Doodle board (`/doodle` via `react-native-svg`), and Date Play (Date Roulette + interactive Scratch-Off Surprise cards). Mood check-ins include custom moods, notes, and optional support preferences. Sample mood banners respect notification enablement and quiet hours in the device timezone. Animations respect app and OS reduced motion settings.

### 3D dragon rendering

`src/components/three/DragonModel.tsx` builds an original volumetric dragon from meshes, curved tubes, and extruded shapes. No external models, textures, downloads, or image services are used. Body, belly, eyes, horns, wings, tail, scarf, crown, flower, glasses, bag, stars, beanie, headphones, shades, and Sky Guardian star aura are modeled geometry, lit with a warm key light and cool rim light. The floor uses a translucent contact ellipse. Every existing Dragon component now renders this model; editor turn controls rotate it in 45-degree increments and reset the front view. All existing saved design fields remain compatible.

The renderer adapter selects React Three Fiber for web and its native renderer with Expo GL on iOS/Android. It renders on demand, limits pixel ratio to 1.5, stops the brief idle animation after roughly six seconds, and unmounts canvases when the route loses focus or the app enters the background. Each preview declares its owning route and compares it with Expo Router's pathname, so canvases on mounted but inactive tabs are unmounted too. Standalone React Navigation hooks are not used because SDK 58 has different navigation contexts. A loading indicator covers initialization; a render error boundary shows the original SVG with an explicit 2D fallback label. Native OpenGL performance, app background/resume, and error handling still require physical-phone verification; production bundle generation cannot verify GPU drivers.

`metro.config.js` resolves all bare `three` imports/requires to the installed `build/three.module.js`. Three r187's CommonJS entry calls Node-only `process.emitWarning`, which crashes at module initialization on React Native before the render error boundary mounts. Fiber internally uses CommonJS, so changing only application imports would not fix it. The resolver keeps Fiber and application geometry on one ESM implementation, retains Expo's default resolution for other modules and Three subpaths, and does not patch dependencies or shim global process APIs. After changing this config, stop Metro and restart with `npx expo start --clear`; this resolver fix alone does not require a new native build.

Places support create/edit/delete, idea/planned/visited/favorite states, optional coordinates/category for 3D map pins, and optional date/time. Date fields use YYYY-MM-DD and optional HH:mm; no scheduling service is connected. Visited places can lead into memory creation. Memories support local photos, place association, text, date, sticker labels, optional future `unlockDate` Time-Capsule sealing, edit and confirmed delete. Starter records are visibly marked sample. On the 3D Snap Map, saved places render as heart pins, unlocked memories with coordinates render as Polaroid pins above 3D buildings, and an opt-in Partner toggle enables distance display and **Meet Halfway** midpoint search.

Floating companion & Home Widget (`modules/floating-dragon`): `/floating` lets users choose to float either their own dragon or their partner's dragon, while `sendMoment` triggers a live expression hop + floating speech bubble (`ACTION_REACT`) over other Android apps. `CoupleWidgetProvider` provides a native Android home-screen widget displaying days together, dragon evolution stage, both partner moods, and the latest love note/doodle caption. Native Kotlin/XML additions take effect after rebuilding with `npm run android -- --device`.

The Map tab supports an opt-in native 3D Mapbox view styled after Snapchat's Snap Map alongside the saved-place list. `src/config/mapbox.ts`
reads `EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN` directly for Expo's environment inlining, accepts a public
`pk.` token and rejects missing/secret credentials. The installed `@rnmapbox/maps` package and its
Expo config plugin add the native SDK/Maven repository through prebuild; no generated project files
or secret download token are needed. `src/components/maps/ExploreMap.native.tsx` initializes the SDK
after the initial location/privacy choice, disables telemetry before creating the map, and uses Mapbox Standard
(`snapMapStyleConfig`) on a globe-to-street projection with extruded 3D buildings (`show3dObjects`,
`show3dBuildings`, `show3dFacades`, `show3dLandmarks`, `show3dTrees`), vibrant Snap Map pastel day/night
cartography, and point-of-interest labels. Locating the user flies into a tilted 3D street perspective
(`zoomLevel: 16.3`, `pitch: 58°`, `heading: -16°`), while selecting a spot flies to `zoomLevel: 16.8`,
`pitch: 60°`. A right-side floating vertical capsule provides a `3D`/`2D` tilt toggle, `+`/`-` zoom,
compass north reset, and location recentering, paired with a compact top `Our World` 3D header pill,
category-colored filter capsules, a glowing dragon avatar pin, pointer hotspot markers, and a collapsible
floating `DateSpotSheet` tray. Mapbox attribution/logo stay enabled above the floating tray. The renderer
unmounts when leaving the Map route or backgrounding the app. Missing credentials and older builds
show a fallback; style-loading failures offer retry. Web uses a separate saved-place fallback without
importing the native SDK. With saved consent, each map visit requests one foreground GPS reading
and centers on it, with a dragon marker. Browsing without GPS begins at a world view with a one-tap
`Zoom to 3D buildings` action. The map never
reads the saved location preview, displays a partner location or geocodes free-text saved ideas.

Discovery uses a 5 km OSM Overpass query with coordinates rounded to three decimal places, a
25-second client timeout, cancellation on leaving, 10-second request throttling and a bounded
five-minute memory cache. Categories cover cafés, food, outdoors, sights and movies. Wikipedia/
Wikidata-linked OSM landmarks sort first; no popularity ratings are inferred. Three source-linked
curated Kathmandu Valley landmarks in `src/domain/dateLandmarks.ts` appear immediately within the
radius and merge with live results without duplicate pins. This small directory is not global
coverage. Provider errors leave curated results visible and offer retry. Pins/cards offer selection,
directions and prefilled `/place` entries; `/saved-places` preserves the original saved-list features.
Location fixes are ephemeral; only `preferences.mapLocationConsent` persists. The shield opens the
choice again. No dependency or Android native changes are required for this UI update.

Discovery verification (2026-12-01): typecheck, Expo lint and all 18 Node tests pass. Android JS
export succeeds; web export and both existing browser flows also pass. On the connected Xiaomi,
the map centered on a foreground location fix, displayed the dragon marker and nearby curated
landmarks, and opened landmark details and a prefilled title/source note in the date editor.
Category selection was checked. No test idea was saved. Camera targeting uses declarative props
with a stable initial world view, so a delayed GPS fix also centers correctly after returning from
saved places; this return path was checked on-device. The live public Overpass service returned
timeouts/server errors during verification, so live café/restaurant results could not be verified;
curated landmark cards remain usable. Evidence: `artifacts/date-map-final.png`,
`artifacts/date-map-selected.png` and `artifacts/date-map-android-export.log`. No APK was reinstalled.
The iOS permission-description wording is updated in config and applies on the next iOS build.

Setup: copy the Default public token from https://console.mapbox.com/account/access-tokens/ into
`.env.local` as `EXPO_PUBLIC_MAPBOX_ACCESS_TOKEN=pk.<actual token>`, stop Metro, and run
`npm run android -- --device`. `.env.example` is the checked-in blank template. `.env.local` is
ignored and existing contents are preserved. Do not put any `sk.` credential in `EXPO_PUBLIC_*` or
the app config. Public tokens are intentionally bundled into the app. For cloud builds, set the
variable in the matching EAS environment; local ignored env files are not uploaded. After the
initial native rebuild, token changes only require Metro restart/full reload.

Foreground one-time location preview independently requests real device permission, records
coordinates on this device only, and offers removal and permission guidance. Opening Mapbox loads
viewed map areas from Mapbox over the internet; nearby discovery also sends the rounded search
area to Overpass. The screen explains both before enabling location-based discovery.
Live sharing remains off. Future duration selection is UI only; it starts no session. Start/pause/stop
live controls need an actual sharing backend. No background location, watchers, partner location,
or tracking is implemented.

Mapbox verification (2026-12-01): TypeScript, Expo lint (no warnings), all 11 Node tests, non-clean
Android prebuild, Android JavaScript export and web export pass. `:rnmapbox_maps:compileDebugKotlin`
completed successfully against Expo 58 / RN 0.88 and the package's Mapbox Android SDK 11.33.0;
the generated autolinking config includes `RNMBXPackage`. Maven dependencies resolved without a
secret download token. `.env.local` is ignored by Git; only the blank `.env.example` is tracked.
Logs are `artifacts/mapbox-*.log`, with bundles under `artifacts/mapbox-android/` and
`artifacts/mapbox-web/`. A live map/account token and physical device were not tested, and no APK
was installed. The owner must add the public token and rebuild/install for on-device verification.

Map startup fix (2026-12-01): the installed debug APK was confirmed to contain/register
`RNMBXPackage`. The actual failure was `Requiring unknown module "1925"` (then `1926` after a cache
reset). Clearing Metro alone did not resolve the native development client's deferred import.
Mapbox is now loaded through a guarded static `require` inside initialization, keeping its modules
in the main native bundle while retaining the old-build fallback. The single lint exemption is
limited to that import and documents the reason. After a clean Metro restart and full app restart,
the actual Mapbox world map rendered on the connected Xiaomi phone with the configured token,
cream/sage styling, attribution/logo and no startup fallback. Evidence:
`artifacts/map-startup-screen.png` and `artifacts/mapbox-metro-restart.log`.

`src/services/mapStartup.ts` distinguishes Metro module-loading failures, missing-native-code
failures and other initialization failures. Only missing native code asks for an APK update. Other
cases show a reload/retry path; logged development diagnostics redact `pk.`/`sk.` token values.
Typecheck, Expo lint and all 13 Node tests pass, including regressions for misleading update messages
and credential redaction. No APK was built or installed during this fix. Metro remains running on
localhost:8081 for the USB-connected phone (ADB reverse); restart normally for LAN use if needed.

## 3. Privacy, local data, and media

### Android floating companion

The `/floating` route is reachable through Settings. `src/services/floatingDragon.ts` uses an optional native module so Expo Go, iOS and web continue working with an explicit unavailable state. No operating system permission is requested until the user presses its labeled control. Starting requires Android 8+, the app in the foreground, overlay permission and enabled companion notifications. State is queried from the running native service; an AsyncStorage preference is not treated as proof that a bubble is active.

The Expo local Android module `modules/floating-dragon` declares its own merged permissions and foreground service in its library manifest. It does not modify generated application files. `FloatingDragonModule` bridges status, permission settings, explicit single-frame or four-expression start (`startExpressionsAsync`), and stop. `FloatingDragonService` uses a Messenger-sized draggable `TYPE_APPLICATION_OVERLAY` window without an on-bubble close button, a tap-for-expression reaction, and an ongoing low-importance notification with a **Stop dragon** action. Tapping the notification opens the app. Foreground service type is `specialUse`, with its use case declared in the manifest for eventual distribution review. No accessibility service, screen reading, screen capture of other apps, location access, boot receiver or silent restart is used. It returns `START_NOT_STICKY`, stops with the app task, and stops on screen off/lock, revoked overlay permission or disabled notifications. App disconnect and data deletion also stop it.

The no-argument `stopAsync` coroutine explicitly declares an empty parameter list to resolve Expo SDK 58's overloaded `SuspendBody` API. The local module also exports targeted consumer ProGuard rules for the reflected `GLView(Context, AppContext)` constructor and the `GLContext.flush()` callback looked up by Expo GL's JNI code. Both are required for the optimized release APK to render the dragon safely; disabling optimization or changing installed dependencies is unnecessary.

`CaptureDragon` and `captureCompanionFrames` render the app's own saved model across four named expression groups (`neutral`, `happy`, `wink`, `surprised`) while in the foreground and use Expo GL's PNG snapshot API on Android. The service only accepts images within this app's cache, validates image size and dimensions, downsamples to at most 256px, and copies them into owned cache files (`floating-dragon*.png`) before displaying them in an ImageView. Temporary captures are removed after startup; the service recycles bitmaps and deletes its copies when stopped. The floating character is a set of rendered 3D snapshots with native animation, not an interactive live 3D model outside the app. Motion respects the app and Android animation settings when started/updated; turn off motion and update the companion to apply a changed app setting. Design edits require an explicit update. GPU rendering is confined to the in-app preview, limiting background cost. A native rebuild is required; Expo Go cannot host this custom service.

The Messenger-sized companion uses a 74dp character view in a 78×88dp window (previously 96dp in 112×144dp, and originally 134dp in 144×184dp) with no permanent close X on the bubble; stopping is handled by drag-to-remove, in-app controls or the notification **Stop dragon** action. Each tap cycles through `happy`, `wink`, and `surprised` facial snapshots during a bounded 750ms native hop, squash, wiggle and floating heart (`♥`) or sparkle (`✦`), holding the expression for 1.8s before restoring `neutral`; rapid taps during the hop do not stack animators. Idle bobbing resumes when the hop ends. Reduced motion switches to the tapped expression and static symbol for 1.8s with a polite accessibility live region. Service removal or update cancels reaction animators and pending face resets. The `/floating` preview enables high-gloss `meshPhysicalMaterial` clearcoat (`clearcoat = 1`, low roughness, `ior = 1.65`) across body spheres, tubes, wings, horns, spikes, hearts, stars and scarf, paired with dual white specular studio lights and a **Try another face** preview button. Other previews retain their matte/standard finish.

Messenger-style drag behavior: startup docks against a physical screen edge. A drag beyond Android's
touch slop shows a separate 72dp circular × overlay at bottom center, 12dp above the usable screen's
bottom. It is non-focusable/non-touchable so the original bubble retains the drag gesture. The target
uses screen coordinates with a 54dp hit radius; its color/scale and the bubble's opacity indicate a
valid drop. Only releasing inside the target stops the service. Cancelled/multi-touch gestures hide
the target and dock the bubble without dismissal. Release anywhere else snaps horizontally to the
nearest edge over 220ms, keeping the released vertical position within the usable screen. Taps still
trigger expressions. Reduced motion disables the docking animation. Insets account for system bars
and display cutouts on Android 11+; older devices use display dimensions. Rotation hides any target,
cancels the gesture, clamps the position, and keeps the docked side. A new drag cancels an in-progress
snap. Service teardown cancels snapping and removes both overlay windows. TalkBack has a native
Dismiss action, and notification/app Stop controls remain available. A native rebuild is required.

Drag update verification (2026-11-30): `:floating-dragon:compileDebugKotlin` and
`:floating-dragon:testDebugUnitTest` pass, with three JVM tests covering physical-edge selection,
small/rotated window bounds and circular screen-coordinate hit detection. TypeScript, Expo lint and
all 10 JavaScript tests pass. Logs are `artifacts/companion-drag-*.log`; native test results are under
`modules/floating-dragon/android/build/test-results/testDebugUnitTest/`. The additional full APK
assembly was cancelled during native dependency compilation to avoid competing with another active
Site Tracker build; no new APK is claimed for this update. No phone installation or gesture test was
performed. Run `npm run android -- --device` to rebuild/install, then check tap expressions, left/right
docking, bottom-target highlighting, drop-to-remove, cancel without removal and rotation on the phone.

Expressive Messenger-sized companion verification: native debug and release Kotlin compilation for `:floating-dragon`, typecheck, Expo lint, nine unit tests (including four-expression capture order, visibility restoration, and mid-capture cleanup), web export, and both browser flows pass. The 3D browser flow verifies that no close-button copy remains, cycles through `happy`, `wink`, and `surprised` via **Try another face** confirming rendered canvas pixel changes on each expression, and saves `artifacts/floating-glossy-preview.png`.

Android can suppress overlay windows on protected surfaces and manufacturers may impose additional background-service restrictions. This feature is for a user-visible companion on ordinary app screens; it makes no promise to cover system dialogs or the lock screen. iOS and web offer the preview only.

Android's PNG snapshot encoder already corrects the framebuffer orientation with `flip: false`. Passing `true` produced an upside-down companion and has been corrected. The Windows build command in README uses `tools/windows-native.gradle` to keep CMake object paths below 260 characters and limit native compiler jobs; this avoids Ninja failures while leaving generated projects and dependencies intact.

Normal `npm run android` builds now receive the Windows filename limit through `plugins/withWindowsNativeBuild.js`, which sets SDK 58's built-in `expo.android.cmakeObjectPathMax=259` Gradle property on Windows. Expo otherwise defaults to 1024, exceeding the bundled Ninja's Windows limit. The npm `preandroid` hook runs `expo prebuild --platform android --no-install --no-clean` so existing native projects receive the plugin without wiping build caches. The plugin replaces its property idempotently and leaves other operating systems on their defaults. This fixes the reported `:app:buildCMakeDebug[arm64-v8a]` failure for `RNGestureHandlerDetectorShadowNode.cpp.o`; the deprecation warnings earlier in that output are unrelated to the failure.

Debug path-fix validation: repeated non-clean prebuilds leave exactly one property entry. `:app:configureCMakeDebug[arm64-v8a]` succeeds without the preview init script; its generated Ninja object paths have a maximum length of 257 characters, with none at or above 260. Typecheck and Expo lint pass. This validation configured the debug build; it did not install an app on the connected phone.

### Android build workflow (Site Tracker reference)

The build setup follows `C:\Projects\Perso\Site-tracker`, adapted to SDK 58. `expo-dev-client` supplies
the custom development launcher, and `npm start` runs `expo start --dev-client`. Use
`npm run android -- --device` to build/install on a selected USB phone. The existing non-clean
`preandroid` hook refreshes generated native configuration without deleting build caches. A rebuild
is needed for this native dependency change; subsequent JS-only edits use Metro/Fast Refresh.

`app.config.js` preserves `app.json` metadata and adds `expo-build-properties` with `arm64-v8a` and
`x86_64` for local/development/preview builds. `EAS_BUILD_PROFILE=production` keeps Expo's default
architectures. The Windows config plugin sets `org.gradle.workers.max=2` and applies
`tools/windows-native.gradle` automatically, including its compiler/linker pools. SDK 58's built-in
CMake path property remains in use. Generated native files and dependencies are not edited by hand.

Metro's block list excludes Android/iOS native build output, dependency `.cxx` folders, local native
module build output, and artifacts, while leaving runtime JS and native module entry points visible.
The lockfile hash keys the Metro transform cache so dependency changes invalidate old transforms.
The existing Three.js ESM resolver remains unchanged.

`eas.json` mirrors Site Tracker's development APK, standalone preview APK, and production AAB
profiles. Use `npx eas-cli@latest build --platform android --profile <profile>` after linking your
own Expo account/project. No credentials, project IDs, app data or backend settings are copied
from Site Tracker. Local release APKs still use the generated debug key for testing.

Verified 2026-11-30: typecheck, Expo lint and all 10 unit tests pass, including Metro native-output
exclusions and Three.js resolution. Full `:app:assembleDebug` completed successfully for ARM64 and
x86_64 (516 tasks; 22m 25s). The development APK is
`android/app/build/outputs/apk/debug/app-debug.apk`; both ABI libraries were checked inside the APK.
Actual app CMake caches contain the 259-character path limit and compile/link pools. The Windows
script is registered before Expo/React root plugins, because React evaluates `:app` immediately.
Repeated non-clean prebuilds leave identical root Gradle contents and one entry per managed property.
Local and production config evaluation preserves the app ID and selects the intended architectures.
This verification compiled the APK without launching an emulator or installing on a phone; the
development APK needs Metro. Build log: `artifacts/android-build-setup-debug-final.log`.

No pairing server, app analytics, push provider, or media upload. Opt-in Mapbox maps fetch viewed areas from Mapbox; SDK telemetry is disabled before displaying a map. AsyncStorage is unencrypted device storage, not a production private vault. Device backup policies may include it. Native selected photos are copied into the app document directory; browser photos are stored as data URLs, subject to browser storage quota. Deleting a saved memory or the nest deletes its referenced app-owned photo. A system back dismissal of an unfinished photo editor may leave an unattached file; production media management should garbage-collect unused files. Deleting app/browser storage removes the local demo; exports are user-controlled copies and cannot be revoked.

JSON export includes profiles, moods, plans, saved coordinates, preferences, and memory metadata. Native photo file paths are included, not binary attachments. Browser exports may include photo data URLs. Unpairing clears places, memories and location, keeps the user's profile/dragon, and returns to onboarding. Delete local data resets the whole nest. Neither changes another device.

## 4. Production integration work

Implement authenticated two-party consent and server-verified invitations; enforce two-person membership and access control on a backend. Replace sample partner updates with subscriptions; implement push permission/delivery separately. Add place geocoding and saved-place coordinates/pins to the optional Mapbox map. Implement optional, time-limited real sharing and visible start/pause/stop controls only after independent permissions, expiry, revocation, and server policies exist. Add secure media storage/access controls, encryption policy, export with actual attachments, migrations, and cross-device deletion rules. Partner services are not represented as connected today.

## 5. Validation

TypeScript and Expo ESLint check application code. Node tests cover quiet-hour boundaries. Web and Android production bundle exports check route and module resolution. Device permissions, native share sheets, and photo persistence still require physical-device testing before release.

Verified on 2026-11-27: TypeScript, ESLint, five unit tests (quiet hours and calendar validation), browser end-to-end flow with local photo attachment, persistence after reload, theme switching and disconnect, web export, Android Hermes bundle export, and all 20 Expo Doctor checks passed. Browser testing uses locally installed Microsoft Edge via Playwright. Run `npx expo export --platform web` before `npm run test:browser`; screenshots are saved in artifacts/. Android export is a JavaScript/Hermes bundle, not an installable APK. No physical Android/iOS test or store build was performed.

Dependency audit currently reports three moderate findings in the Expo development toolchain chain `expo -> @expo/fingerprint -> minimatch` (GHSA-g3hv-75wg-m249). The proposed automated fix would downgrade Expo across major versions, so it was not applied. Recheck this advisory with Expo updates before release.

3D update verification: TypeScript, lint, and five unit tests pass. Both browser tests pass: the original app flow and a 3D-specific flow checking one active canvas in the editor, changed rendered pixels when rotated, every anatomy/accessory option, and color persistence after reload. The mobile editor screenshot is `artifacts/dragon-3d-editor.png`. The web export, Android bundle export, and Expo Doctor checks also pass; the 3D renderer still needs a physical-phone test.

Native import fix verification: all seven tests, TypeScript, lint, both browser flows, and the web export pass. An Android **development** bundle was exported with `--dev --no-bytecode --source-maps --clear`; its indexed source map includes the native Fiber renderer and `three.module.js` / `three.core.js`, with no `three.cjs`. The new regression test imports the resolved real Three module in a child process where `process.emitWarning` is undefined and constructs a mesh successfully. This verifies the reported import failure; on-device GPU rendering still needs a phone retest after restarting Metro with `--clear`.

Floating companion continuation verified on 2026-11-27: a full optimized, debug-signed preview APK was built for `arm64-v8a` and `x86_64` and installed on the Android API 37 Pixel 6a emulator. Actual native 3D rendering, Settings access to the companion, overlay and notification permission dialogs, disabled Start before permissions, upright transparent capture, visibility over Home and the Clock app, dragging, tap-to-reopen, close-button stop, notification Stop, and screen-off shutdown were exercised. Service/window inspection confirmed shutdown and no restart after unlocking. The final APK's crash buffer remained empty. Android Settings itself hid the overlay as a protected surface. Typecheck, Expo lint, and all seven unit tests passed; typecheck and lint were rerun after the snapshot change. Browser flows were not rerun in this continuation. Physical-phone GPU and manufacturer-specific behavior still require testing.

The installable preview is `artifacts/couppair-preview.apk`; screenshots are `artifacts/floating-dragon-home.png`, `artifacts/floating-dragon-over-clock.png`, and `artifacts/floating-dragon-notification.png`. The notification screenshot predates the orientation-only fix; its Stop behavior uses the same native service. This is a local preview signed with the template debug key, not a store release.
