# Scribble Space for Android

A small native app (plain Java, no extra libraries) that shows the web app from files packed inside the APK. It has no INTERNET permission, so it works the same with or without a connection.

- The web files in the repo root are copied in at build time, so the web version and the app never drift apart.
- Drawings and undo history live in the app's own storage. They are included in Android's device backup and in phone-to-phone transfer. Uninstalling the app deletes them, so use **Save to Pictures** for keepers.
- **Save to Pictures** puts the PNG in `Pictures/Scribble Space` (it shows up in the gallery). **Share** opens Android's share sheet.
- Back closes an open sheet; otherwise it sends the app to the background, and the picture stays as it was.
- Needs Android 10 or newer.

## Build

Needs JDK 17+ and the Android SDK (`~/Android/Sdk`, set in `local.properties` or `ANDROID_HOME`).

```sh
cd android
./gradlew assembleRelease   # app/build/outputs/apk/release/app-release.apk
./gradlew assembleDebug     # debug build; Chrome's chrome://inspect can attach to it
```

## Install on a phone

With USB debugging on: `adb install -r app/build/outputs/apk/release/app-release.apk`.
Or copy the APK to the phone and open it (allow "install unknown apps" for the file manager when asked).

## Release signing

Release builds are signed with a key that is not in the repo. Gradle reads its location and passwords from `~/.gradle/gradle.properties`:

```
SPACEDOODLES_STORE_FILE=/home/you/.android/space-doodles-release.jks
SPACEDOODLES_STORE_PASSWORD=...
SPACEDOODLES_KEY_ALIAS=spacedoodles
SPACEDOODLES_KEY_PASSWORD=...
```

Keep a backup of the `.jks` file and those passwords. An update installs over the old app (keeping the drawings) only if it is signed with the same key. Without these settings, `assembleRelease` makes an unsigned APK.

## Updating

Change the web files in the repo root, raise `versionCode` (and `versionName`) in `app/build.gradle.kts`, build, and install over the old app.
