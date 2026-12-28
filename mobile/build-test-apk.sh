#!/bin/sh
# Builds a test APK that talks to a backend on your local network.
# Usage: ./build-test-apk.sh [backend-address]
# Signed with the Android debug key, so it is for testing only, not for the Play Store.
set -e
cd "$(dirname "$0")"
ip=$(ip route get 1.1.1.1 | sed -n 's/.* src \([0-9.]*\).*/\1/p')
export EXPO_PUBLIC_API_URL="${1:-http://$ip:8095}"
export KUPA_ALLOW_HTTP=1
# The C++ compiler runs one job per processor core and each can use a lot of memory.
# Limiting the build to 2 cores keeps it from being killed on a busy machine.
# On a machine with plenty of free memory, run with KUPA_CORES=0-7 to go faster.
LIMIT=""
command -v taskset >/dev/null && LIMIT="taskset -c ${KUPA_CORES:-0,1}"
export ANDROID_HOME="${ANDROID_HOME:-$HOME/Android/Sdk}"
echo "Backend address built into the APK: $EXPO_PUBLIC_API_URL"
npx expo prebuild --platform android --clean --no-install
cd android
# Phones use ARM. For an emulator, run with KUPA_ABIS=x86_64
$LIMIT ./gradlew assembleRelease "-PreactNativeArchitectures=${KUPA_ABIS:-arm64-v8a,armeabi-v7a}" \
  "-Dorg.gradle.jvmargs=-Xmx2g -XX:MaxMetaspaceSize=768m" -Pkotlin.compiler.execution.strategy=in-process \
  --no-daemon --max-workers=2
mkdir -p ../dist
cp app/build/outputs/apk/release/app-release.apk ../dist/kupa-test.apk
echo "APK: $(pwd)/../dist/kupa-test.apk"
