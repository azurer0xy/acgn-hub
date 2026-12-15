#!/bin/bash
# 一键发布脚本：创建 GitHub 仓库并推送代码
# 用法：在已授权 GitHub 令牌的环境中运行 bash publish.sh

set -e

REPO_OWNER="azurer0xy"
REPO_NAME="acgn-hub"
SKILL_DIR="/root/.codebuddy/skills/github-connector"

GREEN='\033[0;32m'; RED='\033[0;31m'; NC='\033[0m'

# 获取令牌
if [ -z "$GITHUB_TOKEN" ]; then
  source "$SKILL_DIR/scripts/get_token.sh" github >/dev/null 2>&1 || true
fi
if [ -z "$GITHUB_TOKEN" ]; then
  echo -e "${RED}未获取到 GitHub 令牌${NC}"
  exit 1
fi

echo "步骤 1/3：创建远程仓库（如已存在则跳过）..."
HTTP=$(curl -s -o /tmp/create_resp.json -w "%{http_code}" -X POST \
  -H "Authorization: Bearer ${GITHUB_TOKEN}" \
  -H "Accept: application/vnd.github+json" \
  "https://api.github.com/user/repos" \
  -d "{\"name\":\"${REPO_NAME}\",\"description\":\"次元发现 · ACGN Hub —— 浏览与下载 GitHub 热门二次元开源项目的 iOS 应用\",\"private\":false,\"has_issues\":true,\"auto_init\":false}")
if [ "$HTTP" = "201" ]; then
  echo -e "${GREEN}  ✓ 仓库创建成功${NC}"
elif [ "$HTTP" = "422" ] && grep -q "already exists" /tmp/create_resp.json; then
  echo -e "${GREEN}  ✓ 仓库已存在，跳过创建${NC}"
else
  echo -e "${RED}  ✗ 创建失败（HTTP $HTTP）${NC}"
  cat /tmp/create_resp.json
  echo ""
  echo "请确认令牌具备 repo 创建权限，或手动创建仓库后重试。"
  exit 1
fi

echo "步骤 2/3：配置远程地址..."
git remote remove origin 2>/dev/null || true
git remote add origin "https://oauth2:${GITHUB_TOKEN}@github.com/${REPO_OWNER}/${REPO_NAME}.git"

echo "步骤 3/3：推送代码..."
git branch -M main
git push -u origin main

echo -e "${GREEN}✅ 发布完成！${NC}"
echo "仓库地址：https://github.com/${REPO_OWNER}/${REPO_NAME}"
echo "IPA 构建：进入仓库 Actions 页面下载 ACGNHub-adhoc-ipa"
