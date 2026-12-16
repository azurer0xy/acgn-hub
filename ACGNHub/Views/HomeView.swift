import SwiftUI

/// 首页：分类横向选择 + 项目卡片列表
struct HomeView: View {
    @StateObject private var vm = RepoListViewModel()

    var body: some View {
        NavigationStack {
            VStack(spacing: 0) {
                // 分类横向滚动条
                CategoryBar(selected: $vm.selectedCategory, countProvider: { vm.count(for: $0) })

                if let error = vm.errorMessage {
                    Text(error)
                        .font(.footnote)
                        .foregroundStyle(.red)
                        .padding(.horizontal)
                }

                // 项目列表
                List {
                    ForEach(vm.filteredRepos) { repo in
                        NavigationLink(value: repo) {
                            RepoRow(repo: repo)
                        }
                    }
                }
                .listStyle(.plain)
                .overlay {
                    if vm.filteredRepos.isEmpty {
                        ContentUnavailableView("暂无项目", systemImage: "tray")
                    }
                }
            }
            .navigationTitle("ACGNHub")
            .navigationBarTitleDisplayMode(.large)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) {
                    Menu {
                        Picker("排序", selection: $vm.sortMode) {
                            ForEach(RepoListViewModel.SortMode.allCases) { mode in
                                Label(mode.rawValue, systemImage: mode == .stars ? "star.fill" : (mode == .updated ? "clock" : "textformat"))
                                    .tag(mode)
                            }
                        }
                    } label: {
                        Image(systemName: "arrow.down.circle")
                    }
                }
            }
            .navigationDestination(for: Repo.self) { repo in
                DetailView(repo: repo)
                    .onAppear { vm.recordHistory(repo) }
            }
            .refreshable {
                vm.loadFeatured()
            }
            .task {
                vm.loadFeatured()
            }
        }
    }
}
