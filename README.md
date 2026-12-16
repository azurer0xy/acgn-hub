# ACGNHub

> 浏览与下载 GitHub 热门二次元开源项目的桌面 / 移动应用，内置 **4971 个项目** 与 **二次元新闻板块**。

应用图标采用资料库中的 2B（NieR）白色头部线稿。提供 **Windows exe / Android APK / PWA 网页版** 三种形态，均**开箱即用、无需安装依赖**。

## 📥 下载

| 平台 | 获取方式 | 说明 |
|------|----------|------|
| 🌐 **在线版 / iOS / iPad** | [立即体验](https://afc9fab481251c16d.app.workbuddy.host/?sharecode=NK2FCGWV2A) | PWA，浏览器打开即用，可添加到主屏幕（详见 [`pwa/README.md`](pwa/README.md)） |
| 🪟 **Windows** | [Releases](../../releases) 下载 `ACGNHub-Windows-v3.0.exe` | 单文件，双击即用（64 位，无浏览器 UI 的独立应用窗口） |
| 🤖 **Android** | [Releases](../../releases) 下载 `ACGNHub-Android-v3.0.apk` | 原生 APK，Android 7.0+，已签名 |

> 发布包均附带 `SHA256` 校验文件。Android 安装时若提示"未知来源"，允许本次安装即可。iPhone / iPad 无需安装，用 Safari 打开在线版并「添加到主屏幕」即可。

## 功能特性

| 功能 | 说明 |
|------|------|
| 🏠 精选发现 | 内置 **4971 个**二次元项目，**9 大分类**横向筛选，按 Star 排序、分批加载 |
| 📰 新闻板块 | **20 条**近期热门二次元资讯，5 大分类，一键跳转原文 |
| 🔍 实时搜索 | 接入 GitHub Search API，按关键词搜索更多二次元项目 |
| 🌐 一键浏览 | 调用系统浏览器打开项目 GitHub 主页 |
| ⬇️ 下载源码 | 下载项目源码 ZIP（Windows 到浏览器下载目录，Android 到系统「下载」目录） |
| ⬆️ 检查更新 | 一键检查程序新版本（GitHub Releases）与内置数据更新（拉最新 JSON 并缓存），三端均支持 |
| ⭐ 收藏 / 历史 | 收藏项目、浏览历史、搜索历史，本地持久化保存 |
| 🔄 排序 / 筛选 | 按热度 / 最近更新 / 名称排序，按编程语言筛选 |
| 🎲 随机 / 复制 | 随机发现项目、一键复制 git clone 命令 |
| 🌙 深色模式 | 浅色 / 深色主题一键切换并记忆 |
| 🪟 纯净窗口 | Windows 版以应用窗口运行，无地址栏 / 标签栏，关窗即退出 |
| ❤️ 中文界面 | 全中文界面，粉色二次元主题（支持深色），2B 图标 |

## 内置分类

全部 4971 · 追番看番 2423 · 漫画阅读 762 · 综合 506 · Galgame 327 · 游戏 279 · 轻小说 266 · 实用工具 224 · 成人向 96 · 二次元AI 88

精选项目包括 Kazumi、animeko、Bilibili-Evolved、waifu2x、Anime4K、mihon、osu、SakuraLLM 等社区热门仓库。完整列表见 [`windows-app/data/featured_repos.json`](windows-app/data/featured_repos.json)，新闻数据见 [`windows-app/data/news.json`](windows-app/data/news.json)。

> 数据按二次元相关性筛选：保留成人向内容，过滤与二次元无关的通用技术项目。

## 项目结构

```
acgn-hub/
├── windows-app/                       # Windows 版本（Go）
│   ├── main.go                        # 本地 HTTP 服务 + 自动打开浏览器
│   ├── data/                          # 内置数据（项目 + 新闻）
│   ├── web/                           # 前端页面 HTML/CSS/JS（双平台共用）
│   ├── rsrc_windows_amd64.syso        # exe 图标/版本资源（go-winres 生成）
│   ├── build.sh / BUILD.md            # 交叉编译脚本与说明
│   └── 次元发现-ACGNHub-v2.1.exe
├── android-app/                       # Android 版本（Java，原生 WebView）
│   ├── src/com/azurer0xy/acgnhub/
│   │   ├── MainActivity.java          # WebView + 下载/外链处理
│   │   └── LocalServer.java           # 内置轻量 HTTP 服务（复用同一套前端与数据）
│   ├── assets/                        # 内嵌前端与数据
│   ├── res/mipmap-*/ic_launcher.png   # 各密度启动图标
│   ├── AndroidManifest.xml
│   ├── build.sh                       # 纯原生工具链构建脚本
│   └── ACGNHub-Android-v1.0.apk
├── pwa/                               # PWA 网页版（供 iOS/iPad 及任意浏览器使用）
│   ├── index.html                     # 含 PWA / iOS 全屏 meta 标签
│   ├── app.js                         # 数据读静态 JSON，搜索直连 GitHub
│   ├── manifest.json / sw.js          # PWA 安装配置 + Service Worker（离线）
│   ├── data/                          # 内置数据（复用 windows-app/data）
│   ├── icons/                         # 各尺寸 2B 图标
│   └── README.md                      # 在线地址与「添加到主屏幕」说明
├── releases/                          # 发布包（exe / apk + SHA256）
├── app-icon.png                       # 应用图标（2B 白色头部线稿）
└── LICENSE
```

## 使用方法

**Windows**：下载 exe → 双击运行 → 自动打开默认浏览器显示界面；关闭浏览器窗口即退出。首次运行 Windows Defender 可能提示"未知发布者"，选「仍要运行」即可（程序仅访问本机回环地址与 GitHub 公开 API）。

**Android**：下载 APK → 安装（允许未知来源）→ 打开「ACGNHub」→ 应用内置服务自动启动并加载界面。外链由系统浏览器打开，源码 ZIP 由系统下载管理器下载。

**iPhone / iPad / 任意浏览器（PWA）**：用 Safari 打开[在线版](https://afc9fab481251c16d.app.workbuddy.host/?sharecode=NK2FCGWV2A) → 点「分享」→「添加到主屏幕」→ 从桌面图标打开即全屏运行。无需安装、无需签名、无需上架。详见 [`pwa/README.md`](pwa/README.md)。

## 从源码编译

**Windows**（需 Go 1.21+，任意平台交叉编译）：

```bash
cd windows-app
bash build.sh
# 核心命令：CGO_ENABLED=0 GOOS=windows GOARCH=amd64 \
#   go build -ldflags="-s -w -H windowsgui" -o "次元发现-ACGNHub-v2.1.exe" .
```

**Android**（需 Android SDK 34 + build-tools 34.0.0 + JDK 17+）：

```bash
cd android-app
bash build.sh
# aapt2 compile/link → javac → d8 → zipalign → apksigner（自动生成签名密钥）
```

详细说明见 [`windows-app/BUILD.md`](windows-app/BUILD.md)。

## 数据来源与声明

- 内置项目数据采集自 GitHub 公开 API，采集时间为 2026 年 12 月；新闻数据整理自同期公开报道。
- 实时搜索调用 GitHub Search API，遵守其公开接口使用规范（未认证请求有频率限制）。
- 本应用仅提供浏览与下载入口，不托管任何项目源码，所列项目版权归各自作者所有。应用图标为 2B（NieR）同人线稿，版权归原权利方所有。

## License

[MIT](LICENSE)
