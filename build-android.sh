#!/usr/bin/env bash
# Build Alpenplow debug APK. Requires: Node 20+, JDK 17/21, Android SDK (ANDROID_HOME set).
set -e
npm install
npm run build
npx cap sync android
cd android && chmod +x gradlew && ./gradlew assembleDebug
echo "APK: android/app/build/outputs/apk/debug/app-debug.apk"
