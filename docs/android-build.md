# Veritra Android Build

Veritra is packaged for Android with Capacitor. The Android wrapper lives in `android/` and uses the existing Vite React frontend build from `apps/frontend/dist`.

## Capacitor Configuration

- Config file: `capacitor.config.ts`
- App ID: `com.veritra.app`
- App name: `Veritra`
- Web output directory: `apps/frontend/dist`

## API Base URL

The frontend API helper uses:

- `VITE_API_BASE_URL` when provided.
- `http://10.0.2.2:4000/api/v1` when running inside a Capacitor Android WebView.
- `http://localhost:4000/api/v1` in a normal desktop browser.

For a real Android device, set `VITE_API_BASE_URL` to an address reachable from the device before building, for example:

```powershell
$env:VITE_API_BASE_URL="http://192.168.1.10:4000/api/v1"
npm run android:sync
```

## Prerequisites

- Node.js 20+
- Android Studio
- Android SDK installed
- Java/Gradle support from Android Studio

This workspace uses `android/local.properties` to point Gradle to the local Android SDK:

```properties
sdk.dir=C\:\\Users\\mukul\\AppData\\Local\\Android\\Sdk
```

## Build Commands

Install dependencies:

```powershell
npm install
```

Build the frontend and sync Capacitor:

```powershell
npm run android:sync
```

Generate debug APK:

```powershell
npm run android:debug
```

Equivalent direct Gradle command:

```powershell
cd android
.\gradlew.bat assembleDebug
```

Generate release APK:

```powershell
npm run android:release
```

Equivalent direct Gradle command:

```powershell
cd android
.\gradlew.bat assembleRelease
```

Open in Android Studio:

```powershell
npm run android:open
```

## APK Output Locations

Debug APK:

```text
android/app/build/outputs/apk/debug/app-debug.apk
```

Release APK:

```text
android/app/build/outputs/apk/release/app-release-unsigned.apk
```

The generated release APK is unsigned. To distribute outside local testing, configure an Android signing key in Android Studio or Gradle and create a signed release build.

## Android Studio Steps

1. Run `npm run android:sync`.
2. Run `npm run android:open`, or open the `android/` folder in Android Studio.
3. Wait for Gradle sync to finish.
4. Select an emulator or connected Android device.
5. Use `Run` to install and launch the debug build.
6. For release packaging, use `Build > Generate Signed App Bundle / APK`.
7. Choose `APK`.
8. Select or create a keystore.
9. Build the signed release APK.

## Verified Local Build

The following commands completed successfully:

```powershell
npm run build -w apps/frontend
npx cap add android
npx cap sync android
cd android
.\gradlew.bat assembleDebug
.\gradlew.bat assembleRelease
```
