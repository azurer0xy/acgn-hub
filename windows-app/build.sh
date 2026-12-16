#!/bin/bash
# Windows exe 交叉编译脚本
set -e
cd "$(dirname "$0")"

OUT="ACGNHub-Windows-v3.0.exe"
echo "编译 $OUT ..."
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 \
  go build -ldflags="-s -w -H windowsgui" -o "$OUT" .
sha256sum "$OUT" | tee SHA256.txt
echo "完成: $OUT"
file "$OUT"
