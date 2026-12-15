import SwiftUI

/// 搜索页：实时调用 GitHub API 搜索二次元项目
struct SearchView: View {
    @StateObject private var vm = RepoListViewModel()

    var body: some View {
        NavigationStack {
            VStack(spacing: 12) {
                // 搜索框
                HStack {
                    Image(systemName: "magnifyingglass").foregroundStyle(.secondary)
                    TextField("搜索二次元项目，如：追番、漫画、弹幕", text: $vm.searchText)
                        .textFieldStyle(.plain)
                        .submitLabel(.search)
                        .onSubmit { Task { await vm.search() } }
                    if !vm.searchText.isEmpty {
                        Button {
                            vm.clearSearch()
                        } label: {
                            Image(systemName: "xmark.circle.fill").foregroundStyle(.secondary)
                        }
                    }
                }
                .padding(12)
                .background(Color(.secondarySystemBackground))
                .clipShape(RoundedRectangle(cornerRadius: 12))
                .padding(.horizontal)

                Button {
                    Task { await vm.search() }
                } label: {
                    HStack {
                        Image(systemName: "sparkles")
                        Text("搜索热门二次元项目")
                    }
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 10)
                }
                .buttonStyle(.borderedProminent)
                .tint(.pink)
                .padding(.horizontal)
                .disabled(vm.isSearching || vm.searchText.trimmingCharacters(in: .whitespaces).isEmpty)

                if let error = vm.errorMessage {
                    Label(error, systemImage: "exclamationmark.triangle")
                        .font(.footnote).foregroundStyle(.red)
                        .padding(.horizontal)
                }

                if vm.isSearching {
                    ProgressView("正在搜索 GitHub…")
                        .frame(maxWidth: .infinity, maxHeight: .infinity)
                } else if vm.searchResults.isEmpty {
                    VStack(spacing: 12) {
                        Image(systemName: "magnifyingglass.circle")
                            .font(.system(size: 54)).foregroundStyle(.secondary)
                        Text("输入关键词，发现更多二次元开源项目")
                            .font(.subheadline).foregroundStyle(.secondary)
                            .multilineTextAlignment(.center)
                    }
                    .frame(maxWidth: .infinity, maxHeight: .infinity)
                } else {
                    List {
                        Section("找到 \(vm.searchResults.count) 个项目") {
                            ForEach(vm.searchResults) { repo in
                                NavigationLink(value: repo) { RepoRow(repo: repo) }
                            }
                        }
                    }
                    .listStyle(.insetGrouped)
                }
            }
            .navigationTitle("搜索")
            .navigationDestination(for: Repo.self) { repo in
                DetailView(repo: repo)
            }
        }
    }
}
