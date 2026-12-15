#!/bin/bash
# 次元发现 ACGN Hub — iOS IPA 一键编译脚本（在 Mac 上运行）
# 用法：把整个工程文件夹拷到 Mac，终端 cd 到该目录，执行 bash build-ios-local.sh
# 产出：ACGNHub-v1.0.0-adhoc.ipa（Ad-Hoc 临时签名，可用 AltStore / Sideloadly / 爱思助手侧载）

set -e

cd "$(dirname "$0")"

PROJECT="ACGNHub.xcodeproj"
SCHEME="ACGNHub"
IPA_NAME="ACGNHub-v1.0.0-adhoc.ipa"

GREEN='\033[0;32m'; RED='\033[0;31m'; NC='\033[0m'

echo -e "${GREEN}[1/4] 检查 Xcode 环境...${NC}"
if ! command -v xcodebuild >/dev/null 2>&1; then
  echo -e "${RED}未找到 xcodebuild，请先安装 Xcode 并执行：sudo xcode-select -s /Applications/Xcode.app${NC}"
  exit 1
fi
xcodebuild -version

echo -e "${GREEN}[2/4] 归档 (Archive, Ad-Hoc 临时签名)...${NC}"
rm -rf build
xcodebuild archive \
  -project "$PROJECT" \
  -scheme "$SCHEME" \
  -configuration Release \
  -destination 'generic/platform=iOS' \
  -archivePath "$PWD/build/ACGNHub.xcarchive" \
  CODE_SIGN_IDENTITY="-" \
  CODE_SIGNING_REQUIRED=YES \
  CODE_SIGNING_ALLOWED=YES

echo -e "${GREEN}[3/4] 导出 IPA...${NC}"
xcodebuild -exportArchive \
  -archivePath "$PWD/build/ACGNHub.xcarchive" \
  -exportPath "$PWD/build/export" \
  -exportOptionsPlist exportOptions.plist

echo -e "${GREEN}[4/4] 整理产物...${NC}"
IPA=$(find build/export -name "*.ipa" | head -n 1)
if [ -z "$IPA" ]; then
  echo -e "${RED}导出失败，未找到 .ipa 文件${NC}"
  exit 1
fi
cp "$IPA" "$IPA_NAME"
ls -lh "$IPA_NAME"
shasum -a 256 "$IPA_NAME"

echo ""
echo -e "${GREEN}✅ 完成！IPA 已生成：$PWD/$IPA_NAME${NC}"
echo "安装方式：用 AltStore / Sideloadly / 爱思助手，以你自己的 Apple ID 重新签名后侧载到 iPhone。"
