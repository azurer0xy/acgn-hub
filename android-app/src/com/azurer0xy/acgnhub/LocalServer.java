package com.azurer0xy.acgnhub;

import android.content.Context;
import android.content.Intent;
import android.net.Uri;

import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.ServerSocket;
import java.net.Socket;
import java.net.URL;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * 应用内置轻量 HTTP 服务。
 * 复用 Windows 版完全相同的前端与数据，使 Android 端无需改动任何一行前端代码。
 */
public class LocalServer {
    private final Context ctx;
    private final ServerSocket server;
    private final ExecutorService pool = Executors.newFixedThreadPool(6);
    private final int port;
    private volatile boolean running = true;

    // 缓存内置数据响应，避免每次请求都解析 5MB JSON
    private byte[] featuredResponse;
    private byte[] newsResponse;
    private byte[] notFoundResponse;

    private static final Map<String, String> MIME = new HashMap<>();
    static {
        MIME.put("html", "text/html; charset=utf-8");
        MIME.put("css", "text/css; charset=utf-8");
        MIME.put("js", "application/javascript; charset=utf-8");
        MIME.put("json", "application/json; charset=utf-8");
        MIME.put("png", "image/png");
        MIME.put("ico", "image/x-icon");
        MIME.put("jpg", "image/jpeg");
        MIME.put("svg", "image/svg+xml");
    }

    public LocalServer(Context ctx) throws IOException {
        this.ctx = ctx;
        this.server = new ServerSocket(0, 16, java.net.InetAddress.getByName("127.0.0.1"));
        this.port = server.getLocalPort();
        prepareData();
        Thread accept = new Thread(this::acceptLoop, "acgnhub-server");
        accept.setDaemon(true);
        accept.start();
    }

    public int getPort() { return port; }
    public String getBaseUrl() { return "http://127.0.0.1:" + port + "/"; }

    private void prepareData() {
        try {
            String reposRaw = readAsset("data/featured_repos.json");
            JSONArray repos = new JSONArray(reposRaw);
            JSONObject fr = new JSONObject();
            fr.put("ok", true).put("count", repos.length()).put("repos", repos);
            featuredResponse = fr.toString().getBytes(StandardCharsets.UTF_8);

            String newsRaw = readAsset("data/news.json");
            JSONArray news = new JSONArray(newsRaw);
            JSONObject nr = new JSONObject();
            nr.put("ok", true).put("count", news.length()).put("news", news);
            newsResponse = nr.toString().getBytes(StandardCharsets.UTF_8);
        } catch (Exception e) {
            featuredResponse = "{\"ok\":false,\"error\":\"数据加载失败\"}".getBytes(StandardCharsets.UTF_8);
            newsResponse = featuredResponse;
        }
        notFoundResponse = "{\"ok\":false,\"error\":\"not found\"}".getBytes(StandardCharsets.UTF_8);
    }

    private String readAsset(String path) throws IOException {
        try (InputStream in = ctx.getAssets().open(path)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
            return new String(out.toByteArray(), StandardCharsets.UTF_8);
        }
    }

    private byte[] readAssetBytes(String path) throws IOException {
        try (InputStream in = ctx.getAssets().open(path)) {
            ByteArrayOutputStream out = new ByteArrayOutputStream();
            byte[] buf = new byte[16384];
            int n;
            while ((n = in.read(buf)) != -1) out.write(buf, 0, n);
            return out.toByteArray();
        }
    }

    private void acceptLoop() {
        while (running) {
            try {
                Socket s = server.accept();
                pool.execute(() -> handle(s));
            } catch (IOException e) {
                if (running) e.printStackTrace();
            }
        }
    }

    private void handle(Socket socket) {
        try (Socket s = socket;
             InputStream in = s.getInputStream();
             OutputStream out = s.getOutputStream()) {
            s.setSoTimeout(15000);
            // 读取请求行
            ByteArrayOutputStream head = new ByteArrayOutputStream();
            int c;
            while ((c = in.read()) != -1) {
                if (c == '\n') {
                    if (head.size() == 1 || head.toString("US-ASCII").endsWith("\r")) break;
                }
                head.write(c);
            }
            String line = head.toString("US-ASCII").trim();
            if (line.isEmpty()) return;
            String[] parts = line.split(" ");
            if (parts.length < 2) return;
            String method = parts[0];
            String fullPath = parts[1];
            // 跳过剩余请求头
            ByteArrayOutputStream tmp = new ByteArrayOutputStream();
            int crlf = 0;
            while ((c = in.read()) != -1) {
                tmp.write(c);
                if (c == '\n') { crlf++; if (crlf >= 2 || tmp.size() < 3) break; crlf = 0; tmp.reset(); }
                else if (c != '\r') crlf = 0;
            }
            // 简化：忽略请求头体
            String pathOnly = fullPath;
            String query = "";
            int qi = fullPath.indexOf('?');
            if (qi >= 0) { pathOnly = fullPath.substring(0, qi); query = fullPath.substring(qi + 1); }

            if (!"GET".equalsIgnoreCase(method) && !"HEAD".equalsIgnoreCase(method)) {
                write(out, 405, "text/plain", "method not allowed".getBytes(StandardCharsets.UTF_8));
                return;
            }
            route(pathOnly, query, out);
        } catch (Exception e) {
            // 客户端断开或超时，忽略
        }
    }

    private void route(String path, String query, OutputStream out) throws IOException {
        switch (path) {
            case "/api/featured":
                write(out, 200, "application/json; charset=utf-8", featuredResponse);
                return;
            case "/api/news":
                write(out, 200, "application/json; charset=utf-8", newsResponse);
                return;
            case "/api/search":
                write(out, 200, "application/json; charset=utf-8", handleSearch(query));
                return;
            case "/api/open":
                handleOpen(query, out);
                return;
            case "/api/download":
                handleDownload(query, out);
                return;
            default:
                break;
        }
        // 静态资源
        String rel = path.startsWith("/") ? path.substring(1) : path;
        if (rel.isEmpty()) rel = "index.html";
        if (rel.contains("..") || rel.startsWith("/")) rel = "index.html";
        try {
            byte[] body = readAssetBytes("web/" + rel);
            write(out, 200, mimeOf(rel), body);
        } catch (IOException e) {
            try {
                write(out, 200, "text/html; charset=utf-8", readAssetBytes("web/index.html"));
            } catch (IOException e2) {
                write(out, 404, "application/json", notFoundResponse);
            }
        }
    }

    private String mimeOf(String name) {
        int i = name.lastIndexOf('.');
        String ext = i >= 0 ? name.substring(i + 1).toLowerCase(Locale.ROOT) : "";
        String m = MIME.get(ext);
        return m != null ? m : "application/octet-stream";
    }

    private void write(OutputStream out, int code, String contentType, byte[] body) throws IOException {
        String status = code == 200 ? "OK" : code == 404 ? "Not Found" : "Error";
        String header = "HTTP/1.1 " + code + " " + status + "\r\n"
                + "Content-Type: " + contentType + "\r\n"
                + "Content-Length: " + body.length + "\r\n"
                + "Cache-Control: no-cache\r\n"
                + "Connection: close\r\n\r\n";
        out.write(header.getBytes(StandardCharsets.US_ASCII));
        out.write(body);
        out.flush();
    }

    // ---------- API 实现 ----------

    private byte[] handleSearch(String query) {
        try {
            String keyword = queryParam(query, "q");
            if (keyword == null || keyword.trim().isEmpty()) keyword = "anime OR manga OR bilibili";
            String ghQuery = keyword + " in:name,description,readme stars:>50";
            String api = "https://api.github.com/search/repositories?q="
                    + java.net.URLEncoder.encode(ghQuery, "UTF-8")
                    + "&sort=stars&order=desc&per_page=40";
            HttpURLConnection conn = (HttpURLConnection) new URL(api).openConnection();
            conn.setConnectTimeout(12000);
            conn.setReadTimeout(15000);
            conn.setRequestProperty("Accept", "application/vnd.github+json");
            conn.setRequestProperty("User-Agent", "ACGNHub-Android/1.0");
            int code = conn.getResponseCode();
            byte[] raw = readAll(conn.getInputStream());
            conn.disconnect();
            if (code != 200) return err("GitHub 返回 HTTP " + code);
            JSONObject o = new JSONObject(new String(raw, StandardCharsets.UTF_8));
            JSONArray src = o.optJSONArray("items");
            JSONArray items = new JSONArray();
            if (src != null) {
                for (int i = 0; i < src.length(); i++) {
                    JSONObject r = src.getJSONObject(i);
                    JSONObject owner = r.optJSONObject("owner");
                    String desc = r.optString("description", "");
                    JSONArray topics = r.optJSONArray("topics");
                    JSONObject it = new JSONObject();
                    it.put("id", r.optLong("id"));
                    it.put("name", r.optString("name", ""));
                    it.put("fullName", r.optString("full_name", ""));
                    it.put("owner", owner == null ? "" : owner.optString("login", ""));
                    it.put("ownerAvatar", owner == null ? "" : owner.optString("avatar_url", ""));
                    it.put("descEn", desc);
                    it.put("descZh", desc);
                    it.put("htmlUrl", r.optString("html_url", ""));
                    it.put("stars", r.optInt("stargazers_count"));
                    it.put("forks", r.optInt("forks_count"));
                    it.put("language", r.isNull("language") ? "" : r.optString("language", ""));
                    it.put("topics", topics == null ? new JSONArray() : topics);
                    it.put("category", inferCategory(r.optString("name", "") + " " + desc));
                    it.put("defaultBranch", r.optString("default_branch", "main"));
                    it.put("pushedAt", r.optString("pushed_at", ""));
                    items.put(it);
                }
            }
            JSONObject result = new JSONObject();
            result.put("ok", true).put("total_count", o.optInt("total_count")).put("items", items);
            return result.toString().getBytes(StandardCharsets.UTF_8);
        } catch (Exception e) {
            return err("网络请求失败: " + e.getMessage());
        }
    }

    private void handleOpen(String query, OutputStream out) throws IOException {
        String target = queryParam(query, "url");
        if (target != null && target.startsWith("https://github.com/")) {
            try {
                Intent i = new Intent(Intent.ACTION_VIEW, Uri.parse(target));
                i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                ctx.startActivity(i);
            } catch (Exception ignored) { }
        }
        write(out, 200, "application/json", "{\"ok\":true}".getBytes(StandardCharsets.UTF_8));
    }

    /** 下载代理：作为 DownloadManager 之外的兜底 */
    private void handleDownload(String query, OutputStream out) throws IOException {
        String repo = queryParam(query, "repo");
        String branch = queryParam(query, "branch");
        if (repo == null || !repo.matches("[A-Za-z0-9_.\\-]+/[A-Za-z0-9_.\\-]+")) {
            write(out, 400, "text/plain", "无效仓库名".getBytes(StandardCharsets.UTF_8));
            return;
        }
        if (branch == null || branch.isEmpty()) branch = "main";
        try {
            String u = "https://github.com/" + repo + "/archive/refs/heads/" + branch + ".zip";
            HttpURLConnection conn = (HttpURLConnection) new URL(u).openConnection();
            conn.setConnectTimeout(12000);
            conn.setReadTimeout(30000);
            conn.setInstanceFollowRedirects(true);
            conn.setRequestProperty("User-Agent", "ACGNHub-Android/1.0");
            if (conn.getResponseCode() != 200) {
                conn.disconnect();
                write(out, 502, "text/plain", "下载失败".getBytes(StandardCharsets.UTF_8));
                return;
            }
            byte[] zip = readAll(conn.getInputStream());
            conn.disconnect();
            String fn = repo.replace('/', '-') + ".zip";
            String header = "HTTP/1.1 200 OK\r\nContent-Type: application/zip\r\n"
                    + "Content-Disposition: attachment; filename=\"" + fn + "\"\r\n"
                    + "Content-Length: " + zip.length + "\r\nConnection: close\r\n\r\n";
            out.write(header.getBytes(StandardCharsets.US_ASCII));
            out.write(zip);
            out.flush();
        } catch (Exception e) {
            write(out, 502, "text/plain", ("下载失败: " + e.getMessage()).getBytes(StandardCharsets.UTF_8));
        }
    }

    private static byte[] readAll(InputStream in) throws IOException {
        try (InputStream s = in) {
            ByteArrayOutputStream o = new ByteArrayOutputStream();
            byte[] b = new byte[16384];
            int n;
            while ((n = s.read(b)) != -1) o.write(b, 0, n);
            return o.toByteArray();
        }
    }

    private static byte[] err(String msg) {
        try {
            return new JSONObject().put("ok", false).put("error", msg).toString()
                    .getBytes(StandardCharsets.UTF_8);
        } catch (Exception e) {
            return ("{\"ok\":false,\"error\":\"" + msg + "\"}").getBytes(StandardCharsets.UTF_8);
        }
    }

    private static String queryParam(String query, String key) {
        if (query == null) return null;
        for (String p : query.split("&")) {
            int i = p.indexOf('=');
            if (i > 0 && p.substring(0, i).equals(key)) {
                try { return URLDecoder.decode(p.substring(i + 1), "UTF-8"); }
                catch (Exception e) { return p.substring(i + 1); }
            }
        }
        return null;
    }

    /** 与桌面版一致的分类推断 */
    private static String inferCategory(String s) {
        String t = s.toLowerCase(Locale.ROOT);
        if (t.matches("(?s).*(adult|hentai|nsfw|r18|18\\+|doujin|本子|成人|里番).*")) return "adult";
        if (t.matches("(?s).*(bilibili|bili|b站|弹幕|danmaku).*")) return "bilibili";
        if (t.matches("(?s).*(anime|番剧|追番|bangumi|动画|新番).*")) return "watch";
        if (t.matches("(?s).*(manga|comic|漫画|tachiyomi|mihon).*")) return "manga";
        if (t.matches("(?s).*(novel|轻小说|ln|小说阅读|文库).*")) return "novel";
        if (t.matches("(?s).*(galgame|visual novel|vn|恋爱冒险).*")) return "galgame";
        if (t.matches("(?s).*(waifu2x|anime4k|超分|illustration|pixiv|ai绘图|stable diffusion|ai绘画).*")) return "ai";
        if (t.matches("(?s).*(game|osu|音游|genshin|原神|手游).*")) return "game";
        if (t.matches("(?s).*(download|crawler|spider|tool|下载|工具|客户端|client).*")) return "tool";
        return "misc";
    }

    public void stop() {
        running = false;
        try { server.close(); } catch (IOException ignored) { }
        pool.shutdownNow();
    }
}
