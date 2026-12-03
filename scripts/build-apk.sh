#!/usr/bin/env bash
set -e

echo "=========================================================="
echo "🌴 Resort360: Automated Android APK Builder (Phase 7)"
echo "=========================================================="

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CLIENT_DIR="$PROJECT_ROOT/client"
MOBILE_ANDROID="$PROJECT_ROOT/mobile/android"
ASSETS_DIR="$MOBILE_ANDROID/app/src/main/assets/dist"

echo "1. Building frontend production bundle..."
cd "$CLIENT_DIR"
npm run build

echo "2. Syncing web distribution bundle to Android assets..."
mkdir -p "$ASSETS_DIR"
rm -rf "$ASSETS_DIR"/*
cp -r "$CLIENT_DIR/dist/"* "$ASSETS_DIR/"

echo "3. Checking Android Build Environment..."
if command -v ./gradlew &> /dev/null || command -v gradle &> /dev/null; then
    echo "Running Gradle build..."
    cd "$MOBILE_ANDROID"
    if [ -f "./gradlew" ]; then
        ./gradlew assembleDebug
    else
        gradle assembleDebug
    fi
    echo "✅ APK compilation successful!"
    echo "Output: $MOBILE_ANDROID/app/build/outputs/apk/debug/app-debug.apk"
else
    echo "ℹ️  Gradle / Android SDK not found in CLI path."
    echo "✅ Assets synced successfully to Android project!"
    echo ""
    echo "To produce the final APK binary:"
    echo "  Option A: Open '$MOBILE_ANDROID' in Android Studio and click 'Build' -> 'Build APK(s)'"
    echo "  Option B: Install Gradle ('sudo apt install gradle') and run './gradlew assembleDebug'"
    echo "  Option C: Use GitHub Actions CI/CD to build the APK automatically on push."
fi

echo "=========================================================="
echo "Resort360 Android APK preparation complete."
echo "=========================================================="
