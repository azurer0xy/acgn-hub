#!/usr/bin/env bash
# 次元发现 · ACGN Hub — Android APK 构建脚本
# 纯原生工具链（aapt2 + javac + d8 + zipalign + apksigner），无需 Gradle/AGP 依赖
set -e

SDK=/opt/android-sdk
BT=$SDK/build-tools/34.0.0
ANDROID_JAR=$SDK/platforms/android-34/android.jar
BASE="$(cd "$(dirname "$0")" && pwd)"
OUT="$BASE/build"
APK_NAME="ACGNHub-Android-v1.0.apk"

cd "$BASE"
rm -rf "$OUT"
mkdir -p "$OUT/compiled" "$OUT/gen" "$OUT/classes" "$OUT/dex"

echo "[1/7] 编译资源 (aapt2 compile)"
"$BT/aapt2" compile --dir res -o "$OUT/compiled/res.zip"

echo "[2/7] 链接 APK (aapt2 link)"
"$BT/aapt2" link \
  -o "$OUT/base.apk" \
  -I "$ANDROID_JAR" \
  --manifest AndroidManifest.xml \
  -R "$OUT/compiled/res.zip" \
  -A assets \
  --java "$OUT/gen" \
  --min-sdk-version 24 --target-sdk-version 34 \
  --version-code 1 --version-name 1.0.0 \
  --auto-add-overlay

echo "[3/7] 编译 Java 源码 (javac)"
javac --release 17 -encoding UTF-8 -classpath "$ANDROID_JAR" \
  -d "$OUT/classes" $(find src -name "*.java")

echo "[4/7] 转换为 dex (d8)"
"$BT/d8" --lib "$ANDROID_JAR" --min-api 24 \
  --output "$OUT/dex" $(find "$OUT/classes" -name "*.class")

echo "[5/7] 打包 dex 进 APK"
(cd "$OUT/dex" && zip -q "$OUT/base.apk" classes.dex)

echo "[6/7] 对齐 (zipalign)"
"$BT/zipalign" -f 4 "$OUT/base.apk" "$OUT/aligned.apk"

echo "[7/7] 签名 (apksigner)"
if [ ! -f "$BASE/release.jks" ]; then
  keytool -genkeypair -v -keystore "$BASE/release.jks" \
    -alias acgnhub -keyalg RSA -keysize 2048 -validity 10000 \
    -storepass acgnhub2026 -keypass acgnhub2026 \
    -dname "CN=ACGN Hub, OU=OpenSource, O=azurer0xy, L=CN, ST=CN, C=CN" >/dev/null 2>&1
  echo "    已生成签名密钥 release.jks"
fi
"$BT/apksigner" sign \
  --ks "$BASE/release.jks" \
  --ks-pass pass:acgnhub2026 --key-pass pass:acgnhub2026 \
  --v1-signing-enabled true --v2-signing-enabled true --v3-signing-enabled true \
  --out "$BASE/$APK_NAME" "$OUT/aligned.apk"

echo ""
echo "=== 验证签名 ==="
"$BT/apksigner" verify --verbose "$BASE/$APK_NAME"
echo ""
echo "=== 产物 ==="
ls -lh "$BASE/$APK_NAME"
sha256sum "$BASE/$APK_NAME" | tee "$BASE/SHA256-apk.txt"
