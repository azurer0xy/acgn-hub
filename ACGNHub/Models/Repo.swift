import Foundation

/// GitHub 二次元项目数据模型，对应内置 JSON 与 GitHub Search API 结果
struct Repo: Codable, Identifiable, Hashable {
    let id: Int
    let name: String
    let fullName: String
    let owner: String
    let ownerAvatar: String
    let descEn: String
    let descZh: String
    let htmlUrl: String
    let stars: Int
    let forks: Int
    let language: String
    let topics: [String]
    let category: String
    let defaultBranch: String
    let pushedAt: String

    /// 优先显示中文描述，缺失时回退到英文
    var displayDesc: String { descZh.isEmpty ? descEn : descZh }

    /// 对应的分类枚举，未知分类归入「综合」
    var categoryInfo: Category { Category(rawValue: category) ?? .misc }

    /// 源码 ZIP 下载地址（GitHub archive）
    var zipURL: String {
        "https://github.com/\(fullName)/archive/refs/heads/\(defaultBranch).zip"
    }
}
