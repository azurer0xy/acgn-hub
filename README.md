# 次元发现 · ACGN Hub

> 一个用于浏览和下载 GitHub 上热门二次元开源项目的 **Windows 桌面应用**，单文件 exe，双击即用。

内置 34 个精选二次元项目，覆盖追番、漫画、轻小说、B站生态等 9 大分类，支持实时搜索、浏览 GitHub 主页、下载源码 ZIP。

## 📥 下载

| 平台 | 获取方式 | 说明 |
|------|----------|------|
| 🪟 **Windows** | [Releases 页面下载 exe](../../releases) | 单文件，双击即用（64 位） |

>  exe 文件附带 `SHA256.txt`，下载后可用 PowerShell 的 `Get-FileHash` 校验完整性。

## 功能特性

| 功能 | 说明 |
|------|------|
| 🏠 精选发现 | 内置 34 个热门二次元项目，9 大分类横向筛选，按 Star 排序 |
| 🔍 实时搜索 | 接入 GitHub Search API，按关键词搜索更多二次元项目 |
| 🌐 一键浏览 | 调用系统浏览器打开项目 GitHub 主页，查看源码与文档 |
| ⬇️ 下载源码 | 下载项目源码 ZIP 到浏览器下载目录 |
| ❤️ 中文界面 | 全中文界面，本地浏览器打开，无需安装依赖 |

## 内置项目分类

追番看番 · 漫画阅读 · 轻小说 · B站生态 · 实用工具 · 二次元AI · Galgame · 游戏 · 综合

精选项目包括 Kazumi、animeko、Bilibili-Evolved、Kavita、SakuraLLM、waifu2x、Anime4K、Grasscutter 等社区热门仓库。完整列表见 [`windows-app/data/featured_repos.json`](windows-app/data/featured_repos.json)。

## 项目结构

```
acgn-hub/
├── windows-app/                       # Windows 版本（Go 编写）
│   ├── main.go                        # 程序入口：本地服务 + 浏览器
│   ├── data/featured_repos.json       # 内置精选数据
│   ├── web/                           # 前端页面 HTML/CSS/JS
│   ├── build.sh                       # 交叉编译脚本
│   ├── BUILD.md                       # Windows 版说明
│   └── 次元发现-ACGNHub-v1.0.exe      # 可执行文件
├── releases/                          # 发布包（exe + SHA256.txt）
├── .github/workflows/                 # CI 工作流
└── LICENSE
```

## 使用方法

1. 从 [Releases](../../releases) 下载 `次元发现-ACGNHub-v1.0.exe`；
2. 双击运行（Windows 10/11，64 位）；
3. 应用会自动启动本地服务并打开默认浏览器显示界面；
4. 关闭浏览器窗口即退出应用。

> 首次运行时，Windows Defender / 杀毒软件可能提示"未知发布者"，选择"仍要运行"即可（程序为本地开源编译，无网络上传行为，仅访问本机回环地址与 GitHub 公开 API）。

## 从源码编译

需要 Go 1.21+。在任意平台交叉编译 Windows amd64：

```bash
cd windows-app
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 \
  go build -ldflags="-s -w -H windowsgui" \
  -o "次元发现-ACGNHub-v1.0.exe" .
```

或运行 `bash build.sh` 一键编译并生成 `SHA256.txt`。详细说明见 [`windows-app/BUILD.md`](windows-app/BUILD.md)。

## 数据来源与声明

- 内置精选数据来源于 GitHub 公开 API 与仓库公开信息，采集时间为 2026 年 12 月。
- 实时搜索调用 GitHub Search API，遵守其公开接口使用规范（未认证请求有频率限制）。
- 本应用仅提供浏览与下载入口，不托管任何项目源码，所列项目版权归各自作者所有。

## License

[MIT](LICENSE)
