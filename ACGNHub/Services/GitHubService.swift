import Foundation

/// 网络与数据服务：内置精选数据加载、GitHub 搜索、源码包下载
final class GitHubService {

    static let shared = GitHubService()
    private init() {}

    // MARK: - 错误定义
    enum ServiceError: LocalizedError {
        case resourceMissing
        case badStatus(Int)
        case invalidURL
        case decodeFailed

        var errorDescription: String? {
            switch self {
            case .resourceMissing: return "内置数据加载失败"
            case .badStatus(let code): return "网络请求失败（HTTP \(code)）"
            case .invalidURL: return "无效的链接地址"
            case .decodeFailed: return "数据解析失败"
            }
        }
    }

    // MARK: - 加载内置精选数据
    /// 从 App Bundle 读取 featured_repos.json，按 Star 数降序返回
    func loadFeatured() throws -> [Repo] {
        guard let url = Bundle.main.url(forResource: "featured_repos", withExtension: "json") else {
            throw ServiceError.resourceMissing
        }
        let data = try Data(contentsOf: url)
        let repos = try JSONDecoder().decode([Repo].self, from: data)
        return repos.sorted { $0.stars > $1.stars }
    }

    // MARK: - 搜索 GitHub 二次元项目
    /// 调用 GitHub Search API，二次元项目用关键词组合保证结果相关性
    func search(keyword: String) async throws -> [Repo] {
        let trimmed = keyword.trimmingCharacters(in: .whitespacesAndNewlines)
        let query: String
        if trimmed.isEmpty {
            query = "anime OR manga OR bilibili in:name,description,readme stars:>50"
        } else {
            query = "\(trimmed) anime OR manga in:name,description,readme"
        }

        var components = URLComponents(string: "https://api.github.com/search/repositories")!
        components.queryItems = [
            URLQueryItem(name: "q", value: query),
            URLQueryItem(name: "sort", value: "stars"),
            URLQueryItem(name: "order", value: "desc"),
            URLQueryItem(name: "per_page", value: "40")
        ]
        guard let url = components.url else { throw ServiceError.invalidURL }

        var request = URLRequest(url: url)
        request.setValue("application/vnd.github+json", forHTTPHeaderField: "Accept")
        request.setValue("ACGNHub/1.0", forHTTPHeaderField: "User-Agent")

        let (data, response) = try await URLSession.shared.data(for: request)
        guard let http = response as? HTTPURLResponse else { throw ServiceError.decodeFailed }
        guard http.statusCode == 200 else { throw ServiceError.badStatus(http.statusCode) }

        let decoded = try JSONDecoder().decode(SearchResponse.self, from: data)
        return decoded.items.map { $0.toRepo() }
    }

    // MARK: - 下载源码 ZIP
    /// 下载仓库源码压缩包到临时目录，返回本地文件 URL 供系统分享/保存到「文件」App
    @discardableResult
    func downloadSource(of repo: Repo, progress: ((Double) -> Void)? = nil) async throws -> URL {
        guard let url = URL(string: repo.zipURL) else { throw ServiceError.invalidURL }

        let (localURL, response) = try await URLSession.shared.download(from: url)
        guard let http = response as? HTTPURLResponse else { throw ServiceError.decodeFailed }
        guard http.statusCode == 200 else { throw ServiceError.badStatus(http.statusCode) }

        // 重命名到缓存目录，保证分享面板可读取
        let caches = FileManager.default.urls(for: .cachesDirectory, in: .userDomainMask).first!
        let filename = "\(repo.owner)_\(repo.name).zip"
        let destination = caches.appendingPathComponent(filename)
        if FileManager.default.fileExists(atPath: destination.path) {
            try FileManager.default.removeItem(at: destination)
        }
        try FileManager.default.moveItem(at: localURL, to: destination)
        progress?(1.0)
        return destination
    }

    // MARK: - 内置数据校验（供测试使用）
    static func validateDataset(_ repos: [Repo]) -> Bool {
        !repos.isEmpty && repos.allSatisfy { !$0.fullName.isEmpty && $0.stars >= 0 }
    }
}

// MARK: - GitHub Search API 响应模型
private struct SearchResponse: Codable {
    let items: [SearchItem]
}

private struct SearchItem: Codable {
    let id: Int
    let name: String
    let fullName: String
    let owner: Owner
    let description: String?
    let htmlUrl: String
    let stars: Int
    let forks: Int
    let language: String?
    let topics: [String]?
    let defaultBranch: String

    enum CodingKeys: String, CodingKey {
        case id, name, description, topics
        case fullName = "full_name"
        case owner
        case htmlUrl = "html_url"
        case stars = "stargazers_count"
        case forks = "forks_count"
        case language
        case defaultBranch = "default_branch"
    }

    struct Owner: Codable {
        let login: String
        let avatarUrl: String
        enum CodingKeys: String, CodingKey {
            case login
            case avatarUrl = "avatar_url"
        }
    }

    func toRepo() -> Repo {
        let desc = description ?? ""
        return Repo(
            id: id,
            name: name,
            fullName: fullName,
            owner: owner.login,
            ownerAvatar: owner.avatarUrl,
            descEn: desc,
            descZh: desc,
            htmlUrl: htmlUrl,
            stars: stars,
            forks: forks,
            language: language ?? "",
            topics: topics ?? [],
            category: inferCategory(text: (name + " " + desc + " " + (topics ?? []).joined(separator: " ")).lowercased()),
            defaultBranch: defaultBranch,
            pushedAt: ""
        )
    }

    private func inferCategory(text: String) -> String {
        if text.contains("bilibili") || text.contains("b站") { return "bilibili" }
        if text.contains("manga") || text.contains("漫画") { return "manga" }
        if text.contains("novel") || text.contains("小说") { return "novel" }
        if text.contains("upscal") || text.contains("waifu2x") || text.contains("anime4k") { return "tool" }
        if text.contains("anime") || text.contains("番") || text.contains("弹幕") { return "watch" }
        return "misc"
    }
}
