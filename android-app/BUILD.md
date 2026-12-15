# Android 版构建说明

纯原生工具链构建，无需 Gradle / Android Gradle Plugin，也不下载任何第三方依赖。

## 环境要求

- Android SDK Platform 34（`android.jar`）
- Android build-tools 34.0.0（`aapt2` / `d8` / `zipalign` / `apksigner`）
- JDK 17+（编译用 `--release 17`）
- `zip`、`keytool`

若未安装 SDK：

```bash
mkdir -p /opt/android-sdk/cmdline-tools
# 下载 commandlinetools-linux-11076708_latest.zip 并解压为 cmdline-tools/latest
export ANDROID_HOME=/opt/android-sdk
yes | $ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager --licenses >/dev/null
$ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager "platforms;android-34" "build-tools;34.0.0" "platform-tools"
```

修改 `build.sh` 顶部的 `SDK` / `BT` / `ANDROID_JAR` 路径后运行：

```bash
bash build.sh
```

## 构建流程

1. `aapt2 compile` 编译 `res/` 图标资源
2. `aapt2 link` 链接生成基础 APK，打包 `assets/`（前端 + 数据）与 Manifest
3. `javac --release 17` 编译 Java 源码（classpath 为 `android.jar`）
4. `d8` 将 `.class` 转为 `classes.dex`
5. 将 `classes.dex` 加入 APK
6. `zipalign -f 4` 对齐
7. `keytool` 生成 `release.jks`（首次），`apksigner` 做 v1/v2/v3 签名

产物：`ACGNHub-Android-v1.0.apk` 与 `SHA256-apk.txt`。

## 应用架构

- **MainActivity.java**：全屏 WebView，配置 JavaScript / DOM Storage；外链交给系统浏览器；源码 ZIP 用系统 `DownloadManager` 直接下载到「下载」目录；状态栏粉色主题。
- **LocalServer.java**：应用内轻量 HTTP 服务（`ServerSocket` 绑定 `127.0.0.1` 随机端口），完全复用 Windows 版的前端与数据，实现 `/api/featured`、`/api/news`、``/api/search`、`/api/open`、`/api/download` 与静态资源服务。

因此双平台共用同一套 `web/` 前端与 `data/` 数据，功能与界面一致。

## 配置

- 包名：`com.azurer0xy.acgnhub`
- minSdk 24（Android 7.0）/ targetSdk 34（Android 14）
- 权限：`INTERNET`、`ACCESS_NETWORK_STATE`
- `usesCleartextTraffic="true"`（WebView 加载本机回环 HTTP 服务所需）
