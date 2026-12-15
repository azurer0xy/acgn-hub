# 次元发现 · ACGN Hub

> 一个用于浏览和下载 GitHub 上热门二次元开源项目的应用，提供 **iOS** 与 **Windows** 两个版本。

内置 34 个精选二次元项目，覆盖追番、漫画、轻小说、B站生态等 9 大分类，支持实时搜索、浏览 GitHub 主页、下载源码 ZIP。

## 📥 下载

| 平台 | 获取方式 | 说明 |
|------|----------|------|
| 🪟 **Windows** | [Releases 页面下载 exe](../../releases) | 单文件，双击即用（64 位） |
| 🍎 **iOS** | 源码编译 / Actions 导出 IPA | 需 macOS + Xcode |

## 功能特性

| 功能 | 说明 |
|------|------|
| 🏠 精选发现 | 内置 34 个热门二次元项目，9 大分类横向筛选，按 Star 排序 |
| 🔍 实时搜索 | 接入 GitHub Search API，按关键词搜索更多二次元项目 |
| 🌐 一键浏览 | 应用内 Safari 打开项目 GitHub 主页，查看源码与文档 |
| ⬇️ 下载源码 | 下载项目源码 ZIP，可保存到 iPhone「文件」App |
| ❤️ 中文界面 | 全中文界面，SwiftUI 原生适配 iOS 17+ |

## 内置项目分类

追番看番 · 漫画阅读 · 轻小说 · B站生态 · 实用工具 · 二次元AI · Galgame · 游戏 · 综合

精选项目包括 Kazumi、animeko、Bilibili-Evolved、Kavita、SakuraLLM、waifu2x、Anime4K、Grasscutter 等社区热门仓库。完整列表见 [`ACGNHub/Resources/featured_repos.json`](ACGNHub/Resources/featured_repos.json)。

## 项目结构

```
ACGNHub/
├── ACGNHub/
│   ├── ACGNHubApp.swift          # 应用入口
│   ├── ContentView.swift         # Tab 主结构
│   ├── Models/                   # Repo / Category 数据模型
│   ├── Services/GitHubService.swift  # 网络层：加载/搜索/下载
│   ├── ViewModels/               # 列表视图模型
│   ├── Views/                    # 首页/搜索/详情/关于等视图
│   ├── Resources/featured_repos.json # 内置精选数据
│   └── Assets.xcassets           # 图标与主题色
├── ACGNHubTests/                 # XCTest 单元测试
├── .github/workflows/build.yml   # CI：测试 + 自动导出 IPA
└── exportOptions.plist           # IPA 导出配置
```

## 构建与运行

### 本地开发

需要 macOS 14+ 与 Xcode 15+：

```bash
git clone https://github.com/azurer0xy/acgn-hub.git
cd acgn-hub
open ACGNHub.xcodeproj
```

在 Xcode 中选择 `ACGNHub` scheme，选择 iOS 模拟器或真机，按 `⌘R` 运行。

### 运行测试

```bash
xcodebuild test \
  -project ACGNHub.xcodeproj \
  -scheme ACGNHub \
  -destination 'platform=iOS Simulator,name=iPhone 15,OS=latest'
```

## 获取 IPA（无需 Mac）

本项目配置了 GitHub Actions，**每次推送代码会自动在 macOS 云端编译并导出 Ad-Hoc IPA**：

1. 进入仓库的 **Actions** 标签页；
2. 点击最新一次 **Build & Test ACGNHub** 工作流运行；
3. 在页面底部的 **Artifacts** 区域下载 `ACGNHub-adhoc-ipa`；
4. 解压得到 `ACGNHub.ipa`。

> **关于安装**：IPA 采用 Ad-Hoc 方式签名，需要用你自己的 Apple ID 重新签名后才能安装到 iPhone（例如用爱思助手、Sideloadly、AltStore 或 Xcode 签名后安装）。本项目仅提供应用本体，不负责分发与侧载流程。

> **关于 CI 的 macOS Runner**：GitHub Actions 的 macOS runner 对免费试用账户有配额与风控限制，新账户首次运行常被自动取消。若自动构建被取消，可改用以下任一方式自行编译：
> 1. **本地编译**：在 Mac 上用 Xcode 打开工程，选择 `Any iOS Device`，菜单 `Product → Archive`，再 `Distribute App → Ad Hoc` 导出 IPA；
> 2. **自托管 Runner**：在有 Mac 的机器上配置 self-hosted runner，把 workflow 中 `runs-on: macos-14` 改为 `runs-on: self-hosted`；
> 3. **等待配额恢复**：账户通过 GitHub 验证或升级套餐后，重新运行 Actions 即可。

## 数据来源与声明

- 内置精选数据来源于 GitHub 公开 API 与仓库公开信息，采集时间为 2026 年 12 月。
- 实时搜索调用 GitHub Search API，遵守其公开接口使用规范（未认证请求有频率限制）。
- 本应用仅提供浏览与下载入口，不托管任何项目源码，所列项目版权归各自作者所有。

## License

[MIT](LICENSE)
