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
    @Published var sortMode: SortMode = .stars

    enum SortMode: String, CaseIterable, Identifiable {
        case stars = "热度", updated = "最近更新", name = "名称"
        var id: String { rawValue }
    }

    private let service = GitHubService.shared
    private let store = FavoritesStore.shared

    /// 按当前分类筛选后的内置项目（收藏/历史用 UserDefaults 的 id 列表解析）
    var filteredRepos: [Repo] {
        var list: [Repo]
        switch selectedCategory {
        case .all:       list = allRepos
        case .favorites: list = store.favorites.compactMap { id in allRepos.first { $0.id == id } }
        case .history:   list = store.history.compactMap { id in allRepos.first { $0.id == id } }
        default:         list = allRepos.filter { $0.category == selectedCategory.rawValue }
        }
        switch sortMode {
        case .stars:   list.sort { $0.stars > $1.stars }
        case .updated: list.sort { $0.pushedAt > $1.pushedAt }
        case .name:    list.sort { $0.name.localizedCaseInsensitiveCompare($1.name) == .orderedAscending }
        }
        return list
    }

    /// 各分类的项目数量
    func count(for category: Category) -> Int {
        switch category {
        case .all: return allRepos.count
        case .favorites: return store.favorites.count
        case .history: return store.history.count
        default: return allRepos.filter { $0.category == category.rawValue }.count
        }
    }

    /// 收藏状态与操作
    func isFavorite(_ repo: Repo) -> Bool { store.isFavorite(repo.id) }
    func toggleFavorite(_ repo: Repo) { store.toggle(repo.id) }
    func recordHistory(_ repo: Repo) { store.recordHistory(repo.id) }
    func recordSearch(_ q: String) { store.recordSearch(q) }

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
        recordSearch(text)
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
