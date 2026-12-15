import XCTest
@testable import ACGNHub

/// 单元测试：数据模型解析、分类、内置数据完整性、服务逻辑
final class ACGNHubTests: XCTestCase {

    // MARK: - Repo 模型解码
    func testRepoDecodingFromJSON() throws {
        let json = """
        {
          "id": 123,
          "name": "Kazumi",
          "fullName": "Predidit/Kazumi",
          "owner": "Predidit",
          "ownerAvatar": "https://avatars.githubusercontent.com/u/1?v=4",
          "descEn": "Anime app",
          "descZh": "番剧采集 APP",
          "htmlUrl": "https://github.com/Predidit/Kazumi",
          "stars": 46183,
          "forks": 1200,
          "language": "Dart",
          "topics": ["anime", "flutter"],
          "category": "watch",
          "defaultBranch": "main",
          "pushedAt": "2025-01-01T00:00:00Z"
        }
        """.data(using: .utf8)!

        let repo = try JSONDecoder().decode(Repo.self, from: json)
        XCTAssertEqual(repo.fullName, "Predidit/Kazumi")
        XCTAssertEqual(repo.stars, 46183)
        XCTAssertEqual(repo.displayDesc, "番剧采集 APP")
        XCTAssertEqual(repo.categoryInfo, .watch)
        XCTAssertTrue(repo.zipURL.contains("/archive/refs/heads/main.zip"))
    }

    func testRepoFallbackDescription() throws {
        let json = """
        {"id":1,"name":"x","fullName":"o/x","owner":"o","ownerAvatar":"","descEn":"English only","descZh":"","htmlUrl":"https://github.com/o/x","stars":0,"forks":0,"language":"","topics":[],"category":"unknown","defaultBranch":"main","pushedAt":""}
        """.data(using: .utf8)!
        let repo = try JSONDecoder().decode(Repo.self, from: json)
        XCTAssertEqual(repo.displayDesc, "English only")
        XCTAssertEqual(repo.categoryInfo, .misc)
    }

    // MARK: - 内置数据集
    func testFeaturedDatasetLoadedFromBundle() throws {
        let repos = try GitHubService.shared.loadFeatured()
        XCTAssertFalse(repos.isEmpty, "内置数据集不应为空")
        XCTAssertTrue(GitHubService.validateDataset(repos))

        // 按 Star 降序
        XCTAssertGreaterThanOrEqual(repos.first?.stars ?? 0, repos.last?.stars ?? 0)

        // fullName 唯一
        let names = Set(repos.map { $0.fullName })
        XCTAssertEqual(names.count, repos.count, "项目 fullName 应唯一")
    }

    func testCategoriesCovered() throws {
        let repos = try GitHubService.shared.loadFeatured()
        let cats = Set(repos.map { $0.category })
        XCTAssertTrue(cats.contains("watch"))
        XCTAssertTrue(cats.contains("manga"))
        XCTAssertTrue(cats.contains("bilibili"))
    }

    // MARK: - 分类枚举
    func testCategoryMetadata() {
        XCTAssertEqual(Category.allCases.count, 10)
        XCTAssertEqual(Category.watch.title, "追番看番")
        XCTAssertEqual(Category.bilibili.title, "B站生态")
        XCTAssertNotEqual(Category.manga.icon, Category.novel.icon)
    }
}
