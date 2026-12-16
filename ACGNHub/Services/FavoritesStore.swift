import Foundation

/// 收藏与浏览历史持久化（UserDefaults 存 repo.id，轻量、无需数据库）
final class FavoritesStore {
    static let shared = FavoritesStore()
    private let defaults = UserDefaults.standard
    private let favKey = "acgnhub_favorites"
    private let histKey = "acgnhub_history"
    private let searchKey = "acgnhub_search_hist"

    private init() {}

    // MARK: - 收藏
    var favorites: [Int] {
        get { defaults.array(forKey: favKey) as? [Int] ?? [] }
        set { defaults.set(newValue, forKey: favKey) }
    }
    func isFavorite(_ id: Int) -> Bool { favorites.contains(id) }
    func toggle(_ id: Int) {
        var f = favorites
        if let i = f.firstIndex(of: id) { f.remove(at: i) }
        else { f.insert(id, at: 0) }
        favorites = f
    }

    // MARK: - 浏览历史（最多 100）
    var history: [Int] {
        get { defaults.array(forKey: histKey) as? [Int] ?? [] }
        set { defaults.set(newValue, forKey: histKey) }
    }
    func recordHistory(_ id: Int) {
        var h = history.filter { $0 != id }
        h.insert(id, at: 0)
        history = Array(h.prefix(100))
    }

    // MARK: - 搜索历史（最多 8）
    var searchHistory: [String] {
        get { defaults.stringArray(forKey: searchKey) ?? [] }
        set { defaults.set(newValue, forKey: searchKey) }
    }
    func recordSearch(_ q: String) {
        let trimmed = q.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !trimmed.isEmpty else { return }
        var h = searchHistory.filter { $0 != trimmed }
        h.insert(trimmed, at: 0)
        searchHistory = Array(h.prefix(8))
    }
}
