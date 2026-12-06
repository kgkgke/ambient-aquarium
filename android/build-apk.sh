#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SDK_ROOT=""
for candidate in "${ANDROID_HOME:-}" "${ANDROID_SDK_ROOT:-}" "/opt/android-sdk" "/usr/local/lib/android/sdk"; do
  if [[ -n "${candidate}" && -d "${candidate}/platforms" && -d "${candidate}/build-tools" ]]; then
    SDK_ROOT="${candidate}"
    break
  fi
done

if [[ -z "${SDK_ROOT}" ]]; then
  echo "Android SDK 경로를 찾을 수 없습니다." >&2
  exit 1
fi

PLATFORM_JAR="${SDK_ROOT}/platforms/android-35/android.jar"
if [[ ! -f "${PLATFORM_JAR}" ]]; then
  PLATFORM_JAR="$(find "${SDK_ROOT}/platforms" -maxdepth 2 -name android.jar | sort -V | tail -n 1)"
fi
if [[ -z "${PLATFORM_JAR}" || ! -f "${PLATFORM_JAR}" ]]; then
  echo "android.jar를 찾을 수 없습니다: ${SDK_ROOT}/platforms" >&2
  exit 1
fi

BUILD_TOOLS="${SDK_ROOT}/build-tools/35.0.0"
if [[ ! -d "${BUILD_TOOLS}" ]]; then
  BUILD_TOOLS="$(find "${SDK_ROOT}/build-tools" -mindepth 1 -maxdepth 1 -type d | sort -V | tail -n 1)"
fi
if [[ -z "${BUILD_TOOLS}" || ! -d "${BUILD_TOOLS}" ]]; then
  echo "Android build-tools를 찾을 수 없습니다: ${SDK_ROOT}/build-tools" >&2
  exit 1
fi

echo "Using Android SDK: ${SDK_ROOT}"
echo "Using Platform:    ${PLATFORM_JAR}"
echo "Using Build Tools: ${BUILD_TOOLS}"

cd "${ROOT_DIR}"
BUILD_TARGET=android npm run build

BUILD_DIR="${ROOT_DIR}/android/build"
rm -rf "${BUILD_DIR}"
mkdir -p \
  "${BUILD_DIR}/gen" \
  "${BUILD_DIR}/classes" \
  "${BUILD_DIR}/dex" \
  "${BUILD_DIR}/assets/www" \
  "${BUILD_DIR}/res"

cp -r "${ROOT_DIR}/dist-android/." "${BUILD_DIR}/assets/www/"
cp -r "${ROOT_DIR}/android/app/src/main/res/." "${BUILD_DIR}/res/"
mkdir -p "${BUILD_DIR}/res/mipmap-xxhdpi" "${BUILD_DIR}/res/mipmap-xxxhdpi"
cp "${ROOT_DIR}/public/icons/icon-192.png" "${BUILD_DIR}/res/mipmap-xxhdpi/ic_launcher.png"
cp "${ROOT_DIR}/public/icons/icon-512.png" "${BUILD_DIR}/res/mipmap-xxxhdpi/ic_launcher.png"

"${BUILD_TOOLS}/aapt2" compile \
  --dir "${BUILD_DIR}/res" \
  -o "${BUILD_DIR}/compiled_res.zip"

"${BUILD_TOOLS}/aapt2" link \
  -I "${PLATFORM_JAR}" \
  --manifest "${ROOT_DIR}/android/app/src/main/AndroidManifest.xml" \
  -A "${BUILD_DIR}/assets" \
  -0 mp3 \
  --min-sdk-version 26 \
  --target-sdk-version 35 \
  --version-code "${APK_VERSION_CODE:-1}" \
  --version-name "${APK_VERSION_NAME:-1.0.0}" \
  --java "${BUILD_DIR}/gen" \
  -o "${BUILD_DIR}/app-unsigned.apk" \
  "${BUILD_DIR}/compiled_res.zip"

mapfile -t JAVA_SOURCES < <(find "${ROOT_DIR}/android/app/src/main/java" "${BUILD_DIR}/gen" -name "*.java" | sort)
javac \
  -source 11 \
  -target 11 \
  -Xlint:-options \
  -encoding UTF-8 \
  -classpath "${PLATFORM_JAR}" \
  -d "${BUILD_DIR}/classes" \
  "${JAVA_SOURCES[@]}"

mapfile -t CLASS_FILES < <(find "${BUILD_DIR}/classes" -name "*.class" | sort)
"${BUILD_TOOLS}/d8" \
  --min-api 26 \
  --lib "${PLATFORM_JAR}" \
  --output "${BUILD_DIR}/dex" \
  "${CLASS_FILES[@]}"

cp "${BUILD_DIR}/app-unsigned.apk" "${BUILD_DIR}/app-with-dex.apk"
zip -q -j "${BUILD_DIR}/app-with-dex.apk" "${BUILD_DIR}/dex/classes.dex"

"${BUILD_TOOLS}/zipalign" -f -p 4 \
  "${BUILD_DIR}/app-with-dex.apk" \
  "${BUILD_DIR}/app-aligned.apk"

KEYSTORE_PATH="${KEYSTORE_PATH:-${HOME}/.android/ambient-aquarium-debug.keystore}"
KEY_ALIAS="${KEY_ALIAS:-aquarium}"
KEY_PASS="${KEY_PASS:-android1234}"

if [[ ! -f "${KEYSTORE_PATH}" ]]; then
  mkdir -p "$(dirname "${KEYSTORE_PATH}")"
  keytool -genkeypair -v \
    -keystore "${KEYSTORE_PATH}" \
    -alias "${KEY_ALIAS}" \
    -keyalg RSA \
    -keysize 2048 \
    -validity 10000 \
    -storepass "${KEY_PASS}" \
    -keypass "${KEY_PASS}" \
    -dname "CN=Ambient Aquarium, O=kgkgke, C=KR"
fi

FINAL_APK="${BUILD_DIR}/ambient-aquarium-wallpaper.apk"
"${BUILD_TOOLS}/apksigner" sign \
  --ks "${KEYSTORE_PATH}" \
  --ks-key-alias "${KEY_ALIAS}" \
  --ks-pass "pass:${KEY_PASS}" \
  --key-pass "pass:${KEY_PASS}" \
  --out "${FINAL_APK}" \
  "${BUILD_DIR}/app-aligned.apk"

"${BUILD_TOOLS}/apksigner" verify --verbose "${FINAL_APK}"
BADGING_OUTPUT="$("${BUILD_TOOLS}/aapt2" dump badging "${FINAL_APK}")"
printf '%s\n' "${BADGING_OUTPUT}" | head -n 15
ls -lh "${FINAL_APK}"
