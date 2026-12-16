# ACGNHub — Windows 版

用 Go 编写的单文件 Windows 桌面应用，双击即可运行，无需安装任何依赖。

## 使用方法

1. 下载 `次元发现-ACGNHub-v1.0.exe`
2. 双击运行（Windows 10/11，64 位）
3. 应用会自动启动本地服务，并打开一个**独立的应用窗口**（无地址栏、标签栏、书签栏等浏览器 UI，视觉与原生软件一致）
4. 关闭该窗口即退出应用（后台本地服务会一并结束）
   - 优先使用系统自带的 Microsoft Edge，其次 Google Chrome；若都没有则回退默认浏览器

> 首次运行时，Windows Defender / 杀毒软件可能提示"未知发布者"，选择"仍要运行"即可（程序为本地开源编译，无网络上传行为，仅访问本机回环地址与 GitHub 公开 API）。

## 功能

- 🏠 **精选发现**：内置 4971 个热门二次元项目，9 大分类筛选，按 Star 排序
- 🔍 **实时搜索**：回车调用 GitHub Search API 搜索更多项目
- 🌐 **一键浏览**：调用系统浏览器打开项目 GitHub 主页
- ⬇️ **下载源码**：通过本地服务代理下载源码 ZIP 到浏览器下载目录

## 技术说明

- 单个 exe 内嵌了全部前端资源（HTML/CSS/JS）与精选数据，无需附带任何文件
- 运行机制：exe 启动本地 HTTP 服务（127.0.0.1 随机端口）→ 以 Chromium `--app` 模式打开无浏览器 UI 的应用窗口 → 窗口与本地服务通信
- 应用窗口使用独立临时 profile（含 PID），保证进程独立；关闭窗口后 exe 自动退出
- 外链（GitHub 项目页 / 更新下载页）仍用系统默认浏览器打开，与软件窗口互不干扰
- 搜索和下载通过本地服务代理访问 GitHub API，规避浏览器跨域限制
- 无任何第三方 Go 依赖，仅使用标准库

## 从源码编译

需要 Go 1.21+。在任意平台交叉编译 Windows amd64：

```bash
cd windows-app
CGO_ENABLED=0 GOOS=windows GOARCH=amd64 \
  go build -ldflags="-s -w -H windowsgui" \
  -o "次元发现-ACGNHub-v1.0.exe" .
```

## 校验

发布包附带 `SHA256.txt`，可用 PowerShell 校验：

```powershell
Get-FileHash .\次元发现-ACGNHub-v1.0.exe -Algorithm SHA256
```
