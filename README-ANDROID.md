# Alpenplow — Android build

The game is wrapped with Capacitor (appId `com.maauditing.alpenplow`), landscape, full-screen, fully offline (fonts and assets bundled).

## Build the APK
- Local (needs Node 20+, JDK 17/21, Android SDK): double-click `build-android.bat` (stays open, writes `build-log.txt`) or run `./build-android.sh`
  → `android/app/build/outputs/apk/debug/app-debug.apk`
- Or open the `android/` folder in Android Studio and press Run.
- No SDK? Push this folder to GitHub and run the "Build Android APK" workflow; download the APK from its artifacts.

After editing the web code: `npm run build && npx cap sync android`.
For Play Store: Build > Generate Signed Bundle (AAB) in Android Studio.

## Auto build with no software (GitHub)
1. Create a free GitHub repo, upload ALL the files of this folder (including the hidden `.github` folder) via "Add file > Upload files".
2. Open the Actions tab > "Build Android APK" > Run workflow.
3. After ~5-8 minutes download `Alpenplow-debug-apk` from the run page, unzip, install `app-debug.apk` on the phone.
