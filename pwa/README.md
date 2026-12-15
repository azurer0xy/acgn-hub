# 次元发现 · ACGN Hub — PWA 网页版

> 无需安装、无需编译，iPhone / iPad / 电脑浏览器打开即用，可「添加到主屏幕」像原生 App 一样全屏运行。

这是 ACGN Hub 的 **PWA（Progressive Web App）版本**。它把原本需要本地后端提供数据的桌面/安卓应用，改造成了纯静态网页：

- 内置项目与新闻数据直接以静态 JSON 提供（共 **4971 个项目 + 20 条新闻**）；
- 实时搜索改为浏览器直连 GitHub Search API；
- 源码下载、外链浏览改为直连 GitHub；
- 配齐 `manifest.json`、iOS `apple-touch-icon`、Service Worker，支持离线打开与主屏幕安装。

## 🌐 在线体验

**https://afc9fab481251c16d.app.workbuddy.host/?sharecode=NK2FCGWV2A**

## 📲 在 iPhone / iPad 上添加到主屏幕

1. 用 **Safari** 打开上面的在线地址（微信、Chrome 内打开无法添加）；
2. 点击底部中间的「分享」按钮；
3. 下滑选择「**添加到主屏幕**」；
4. 确认后桌面出现「次元发现」图标（2B 白色头部线稿）；
5. 从桌面图标打开即为全屏模式，无地址栏，体验与原生 App 一致。

> 首次打开需联网加载数据；之后 Service Worker 会缓存资源，可离线浏览已加载内容。实时搜索仍需联网。

## ✨ 功能

| 功能 | 说明 |
|------|------|
| 🏠 精选发现 | 4971 个项目，10 大分类筛选，按 Star 排序、分批加载 |
| 📰 新闻板块 | 20 条近期热门二次元资讯，分类筛选，一键跳转原文 |
| 🔍 实时搜索 | 直连 GitHub Search API |
| 🌐 / ⬇️ | 在 GitHub 浏览、下载源码 ZIP |
| 📴 离线可用 | Service Worker 缓存静态资源与数据 |

## 🛠️ 本地运行

纯静态站点，任意静态服务器即可：

```bash
cd pwa
python3 -m http.server 8080
# 浏览器打开 http://localhost:8080
```

## 📁 结构

```
pwa/
├── index.html                 # 含 PWA / iOS 全屏 meta 标签
├── app.js                     # 前端逻辑（数据读静态 JSON，搜索直连 GitHub）
├── style.css                  # 样式（含 iOS 安全区适配）
├── manifest.json              # PWA 安装配置
├── sw.js                      # Service Worker（缓存 + 离线）
├── data/
│   ├── featured_repos.json    # 4971 个项目
│   └── news.json              # 20 条新闻
└── icons/                     # 180/192/512/1024 各尺寸 2B 图标
```

## 说明

PWA 版与 Windows / Android 版共用同一套界面与数据。之所以提供网页版，是因为 iOS 应用打包为 IPA 必须有 macOS + Xcode，而网页版可在任意设备的现代浏览器中直接运行，无需上架或签名。
