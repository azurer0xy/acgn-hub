package main

import (
	"embed"
	"encoding/json"
	"fmt"
	"io"
	"io/fs"
	"log"
	"net"
	"net/http"
	"net/url"
	"os/exec"
	"runtime"
	"strings"
	"time"
)

//go:embed web
var webFS embed.FS

//go:embed data/featured_repos.json
var dataFS embed.FS

//go:embed data/news.json
var newsFS embed.FS

var httpClient = &http.Client{Timeout: 25 * time.Second}

func main() {
	// 动态端口，避免冲突
	listener, err := net.Listen("tcp", "127.0.0.1:0")
	if err != nil {
		log.Fatalf("启动失败: %v", err)
	}
	addr := listener.Addr().(*net.TCPAddr)
	baseURL := fmt.Sprintf("http://127.0.0.1:%d", addr.Port)

	mux := http.NewServeMux()

	// 内置精选数据
	mux.HandleFunc("/api/featured", handleFeatured)
	// 内置二次元新闻
	mux.HandleFunc("/api/news", handleNews)
	// GitHub 搜索代理
	mux.HandleFunc("/api/search", handleSearch)
	// 源码 ZIP 下载代理
	mux.HandleFunc("/api/download", handleDownload)
	// 打开外部链接
	mux.HandleFunc("/api/open", handleOpen)
	// 静态前端（根路径）
	mux.HandleFunc("/", handleStatic(webFS))

	server := &http.Server{Handler: withCORS(mux)}

	fmt.Println("========================================")
	fmt.Println("  次元发现 · ACGN Hub  (Windows 版)")
	fmt.Println("========================================")
	fmt.Printf("  服务已启动: %s\n", baseURL)
	fmt.Println("  正在打开应用窗口… 关闭此窗口即可退出")
	fmt.Println("========================================")

	// 延迟打开浏览器，确保服务已就绪
	go func() {
		time.Sleep(400 * time.Millisecond)
		openBrowser(baseURL)
	}()

	if err := server.Serve(listener); err != nil && err != http.ErrServerClosed {
		log.Fatalf("服务异常: %v", err)
	}
}

// ---------- 数据模型 ----------

type Repo struct {
	ID            int      `json:"id"`
	Name          string   `json:"name"`
	FullName      string   `json:"fullName"`
	Owner         string   `json:"owner"`
	OwnerAvatar   string   `json:"ownerAvatar"`
	DescEn        string   `json:"descEn"`
	DescZh        string   `json:"descZh"`
	HTMLURL       string   `json:"htmlUrl"`
	Stars         int      `json:"stars"`
	Forks         int      `json:"forks"`
	Language      string   `json:"language"`
	Topics        []string `json:"topics"`
	Category      string   `json:"category"`
	DefaultBranch string   `json:"defaultBranch"`
	PushedAt      string   `json:"pushedAt"`
}

// News 新闻模型
type News struct {
	ID       int    `json:"id"`
	Title    string `json:"title"`
	Summary  string `json:"summary"`
	Source   string `json:"source"`
	Date     string `json:"date"`
	URL      string `json:"url"`
	Category string `json:"category"`
	Hot      bool   `json:"hot"`
}

// ---------- API 处理 ----------

func handleFeatured(w http.ResponseWriter, r *http.Request) {
	data, err := dataFS.ReadFile("data/featured_repos.json")
	if err != nil {
		http.Error(w, "读取内置数据失败: "+err.Error(), http.StatusInternalServerError)
		return
	}
	var repos []Repo
	if err := json.Unmarshal(data, &repos); err != nil {
		http.Error(w, "解析内置数据失败: "+err.Error(), http.StatusInternalServerError)
		return
	}
	writeJSON(w, map[string]any{"ok": true, "count": len(repos), "repos": repos})
}

func handleNews(w http.ResponseWriter, r *http.Request) {
	data, err := newsFS.ReadFile("data/news.json")
	if err != nil {
		http.Error(w, "读取新闻数据失败: "+err.Error(), http.StatusInternalServerError)
		return
	}
	var news []News
	if err := json.Unmarshal(data, &news); err != nil {
		http.Error(w, "解析新闻数据失败: "+err.Error(), http.StatusInternalServerError)
		return
	}
	writeJSON(w, map[string]any{"ok": true, "count": len(news), "news": news})
}

type searchResult struct {
	TotalCount int    `json:"total_count"`
	Items      []Repo `json:"items"`
}

func handleSearch(w http.ResponseWriter, r *http.Request) {
	keyword := strings.TrimSpace(r.URL.Query().Get("q"))
	if keyword == "" {
		keyword = "anime OR manga OR bilibili"
	}
	query := keyword + " in:name,description,readme stars:>50"
	apiURL := "https://api.github.com/search/repositories?q=" + url.QueryEscape(query) +
		"&sort=stars&order=desc&per_page=40"

	req, _ := http.NewRequestWithContext(r.Context(), http.MethodGet, apiURL, nil)
	req.Header.Set("Accept", "application/vnd.github+json")
	req.Header.Set("User-Agent", "ACGNHub-Windows/1.0")

	resp, err := httpClient.Do(req)
	if err != nil {
		writeJSON(w, map[string]any{"ok": false, "error": "网络请求失败: " + err.Error()})
		return
	}
	defer resp.Body.Close()

	body, _ := io.ReadAll(resp.Body)
	if resp.StatusCode != http.StatusOK {
		writeJSON(w, map[string]any{"ok": false, "error": fmt.Sprintf("GitHub 返回 HTTP %d", resp.StatusCode), "detail": string(body)})
		return
	}

	// GitHub 原始结构 -> Repo
	var raw struct {
		TotalCount int `json:"total_count"`
		Items      []struct {
			ID       int    `json:"id"`
			Name     string `json:"name"`
			FullName string `json:"full_name"`
			Owner    struct {
				Login     string `json:"login"`
				AvatarURL string `json:"avatar_url"`
			} `json:"owner"`
			Description   string   `json:"description"`
			HTMLURL       string   `json:"html_url"`
			Stars         int      `json:"stargazers_count"`
			Forks         int      `json:"forks_count"`
			Language      *string  `json:"language"`
			Topics        []string `json:"topics"`
			DefaultBranch string   `json:"default_branch"`
		} `json:"items"`
	}
	if err := json.Unmarshal(body, &raw); err != nil {
		writeJSON(w, map[string]any{"ok": false, "error": "解析搜索结果失败"})
		return
	}

	items := make([]Repo, 0, len(raw.Items))
	for _, it := range raw.Items {
		lang := ""
		if it.Language != nil {
			lang = *it.Language
		}
		desc := it.Description
		items = append(items, Repo{
			ID: it.ID, Name: it.Name, FullName: it.FullName,
			Owner: it.Owner.Login, OwnerAvatar: it.Owner.AvatarURL,
			DescEn: desc, DescZh: desc, HTMLURL: it.HTMLURL,
			Stars: it.Stars, Forks: it.Forks, Language: lang,
			Topics: it.Topics, Category: inferCategory(it.Name + " " + desc),
			DefaultBranch: it.DefaultBranch,
		})
	}
	writeJSON(w, map[string]any{"ok": true, "total_count": raw.TotalCount, "items": items})
}

func handleDownload(w http.ResponseWriter, r *http.Request) {
	fullName := r.URL.Query().Get("repo")
	branch := r.URL.Query().Get("branch")
	if branch == "" {
		branch = "main"
	}
	if !validRepoName(fullName) {
		http.Error(w, "无效仓库名", http.StatusBadRequest)
		return
	}

	archiveURL := fmt.Sprintf("https://github.com/%s/archive/refs/heads/%s.zip", fullName, url.PathEscape(branch))
	req, _ := http.NewRequestWithContext(r.Context(), http.MethodGet, archiveURL, nil)
	req.Header.Set("User-Agent", "ACGNHub-Windows/1.0")

	resp, err := httpClient.Do(req)
	if err != nil {
		http.Error(w, "下载失败: "+err.Error(), http.StatusBadGateway)
		return
	}
	defer resp.Body.Close()
	if resp.StatusCode != http.StatusOK {
		http.Error(w, fmt.Sprintf("下载失败: GitHub 返回 HTTP %d（分支可能不是 %s）", resp.StatusCode, branch), http.StatusBadGateway)
		return
	}

	filename := strings.ReplaceAll(fullName, "/", "-") + ".zip"
	w.Header().Set("Content-Type", "application/zip")
	w.Header().Set("Content-Disposition", `attachment; filename="`+filename+`"`)
	if resp.ContentLength > 0 {
		w.Header().Set("Content-Length", fmt.Sprintf("%d", resp.ContentLength))
	}
	_, _ = io.Copy(w, resp.Body)
}

func handleOpen(w http.ResponseWriter, r *http.Request) {
	target := r.URL.Query().Get("url")
	if !strings.HasPrefix(target, "https://github.com/") {
		http.Error(w, "无效链接", http.StatusBadRequest)
		return
	}
	openBrowser(target)
	writeJSON(w, map[string]any{"ok": true})
}

// ---------- 工具函数 ----------

func handleStatic(fsys embed.FS) http.HandlerFunc {
	sub, err := fs.Sub(fsys, "web")
	if err != nil {
		log.Fatalf("前端资源加载失败: %v", err)
	}
	fileServer := http.FileServer(http.FS(sub))
	return func(w http.ResponseWriter, r *http.Request) {
		// 单页：未知路径回退到 index.html
		path := strings.TrimPrefix(r.URL.Path, "/")
		if path != "" {
			if _, err := fs.Stat(sub, path); err != nil {
				r.URL.Path = "/index.html"
			}
		}
		fileServer.ServeHTTP(w, r)
	}
}

func writeJSON(w http.ResponseWriter, v any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	_ = json.NewEncoder(w).Encode(v)
}

func withCORS(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Set("Access-Control-Allow-Origin", "*")
		next.ServeHTTP(w, r)
	})
}

func validRepoName(s string) bool {
	if s == "" || strings.Contains(s, "..") || strings.ContainsAny(s, " \t\n") {
		return false
	}
	parts := strings.Split(s, "/")
	return len(parts) == 2 && parts[0] != "" && parts[1] != ""
}

func inferCategory(text string) string {
	t := strings.ToLower(text)
	switch {
	case strings.Contains(t, "bilibili") || strings.Contains(t, "b站"):
		return "bilibili"
	case strings.Contains(t, "manga") || strings.Contains(t, "漫画"):
		return "manga"
	case strings.Contains(t, "novel") || strings.Contains(t, "小说"):
		return "novel"
	case strings.Contains(t, "upscal") || strings.Contains(t, "waifu2x") || strings.Contains(t, "anime4k"):
		return "tool"
	case strings.Contains(t, "anime") || strings.Contains(t, "番") || strings.Contains(t, "弹幕"):
		return "watch"
	default:
		return "misc"
	}
}

func openBrowser(target string) {
	var cmd *exec.Cmd
	switch runtime.GOOS {
	case "windows":
		cmd = exec.Command("rundll32", "url.dll,FileProtocolHandler", target)
	case "darwin":
		cmd = exec.Command("open", target)
	default:
		cmd = exec.Command("xdg-open", target)
	}
	if err := cmd.Start(); err != nil {
		log.Printf("打开浏览器失败（请手动访问）: %v", err)
	}
}
