import Foundation
import Combine

/// 项目列表视图模型：管理加载、分类筛选、搜索、下载状态
final class RepoListViewModel: ObservableObject {

    @Published private(set) var allRepos: [Repo] = []
    @Published private(set) var searchResults: [Repo] = []
    @Published private(set) var isLoading = false
    @Published private(set) var isSearching = false
    @Published var selectedCategory: Category = .all
    @Published var searchText = ""
    @Published var errorMessage: String?
    @Published var downloadedFileURL: URL?

    private let service = GitHubService.shared

    /// 按当前分类筛选后的内置项目
    var filteredRepos: [Repo] {
        guard selectedCategory != .all else { return allRepos }
        return allRepos.filter { $0.category == selectedCategory.rawValue }
    }

    /// 各分类的项目数量
    func count(for category: Category) -> Int {
        category == .all ? allRepos.count : allRepos.filter { $0.category == category.rawValue }.count
    }

    /// 清空搜索状态
    func clearSearch() {
        searchText = ""
        searchResults = []
        errorMessage = nil
    }

    // MARK: - 加载内置数据
    func loadFeatured() {
        do {
            allRepos = try service.loadFeatured()
            errorMessage = nil
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    // MARK: - 搜索
    func search() async {
        let text = searchText.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !text.isEmpty else { return }
        isSearching = true
        errorMessage = nil
        defer { isSearching = false }
        do {
            searchResults = try await service.search(keyword: text)
        } catch {
            errorMessage = error.localizedDescription
        }
    }

    // MARK: - 下载源码
    func download(_ repo: Repo) async {
        isLoading = true
        errorMessage = nil
        defer { isLoading = false }
        do {
            downloadedFileURL = try await service.downloadSource(of: repo)
        } catch {
            errorMessage = "下载失败：\(error.localizedDescription)"
        }
    }
}
