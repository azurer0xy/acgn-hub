import SwiftUI
import SafariServices

/// 项目详情页：查看信息、跳转 GitHub、下载源码 ZIP
struct DetailView: View {
    let repo: Repo

    @StateObject private var vm = RepoListViewModel()
    @State private var showSafari = false
    @State private var showShare = false
    @State private var isFav = false
    @State private var showCopied = false
    private let store = FavoritesStore.shared

    private func refreshFav() { isFav = store.isFavorite(repo) }
    private func copyClone() {
        UIPasteboard.general.string = "git clone https://github.com/\(repo.fullName).git"
        withAnimation { showCopied = true }
        DispatchQueue.main.asyncAfter(deadline: .now() + 1.5) { withAnimation { showCopied = false } }
    }

    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                // 顶部信息
                HStack(alignment: .top, spacing: 14) {
                    AsyncImage(url: URL(string: repo.ownerAvatar)) { phase in
                        switch phase {
                        case .success(let image): image.resizable().scaledToFill()
                        default: Image(systemName: "person.circle.fill").resizable().scaledToFit().foregroundStyle(.secondary)
                        }
                    }
                    .frame(width: 62, height: 62)
                    .clipShape(RoundedRectangle(cornerRadius: 14))

                    VStack(alignment: .leading, spacing: 4) {
                        Text(repo.name)
                            .font(.title2.bold())
                        Text(repo.fullName)
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                        HStack(spacing: 6) {
                            Image(systemName: repo.categoryInfo.icon)
                            Text(repo.categoryInfo.title)
                        }
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(repo.categoryInfo.tint)
                    }
                }

                // 描述
                VStack(alignment: .leading, spacing: 6) {
                    Text("项目简介").font(.headline)
                    Text(repo.displayDesc).font(.body)
                    if !repo.descEn.isEmpty && repo.descEn != repo.descZh {
                        Text(repo.descEn)
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                }

                // 统计数据
                HStack(spacing: 0) {
                    StatCell(value: formatNumber(repo.stars), label: "Stars", icon: "star.fill", color: .orange)
                    Divider().frame(height: 34)
                    StatCell(value: formatNumber(repo.forks), label: "Forks", icon: "arrow.branch", color: .blue)
                    Divider().frame(height: 34)
                    StatCell(value: repo.language.isEmpty ? "—" : repo.language, label: "语言", icon: "chevron.left.forwardslash.chevron.right", color: .purple)
                }
                .frame(maxWidth: .infinity)
                .padding(.vertical, 14)
                .background(Color(.secondarySystemBackground))
                .clipShape(RoundedRectangle(cornerRadius: 14))

                // 话题标签
                if !repo.topics.isEmpty {
                    VStack(alignment: .leading, spacing: 8) {
                        Text("话题标签").font(.headline)
                        WrapTopics(topics: repo.topics)
                    }
                }

                // 收藏 / 复制
                HStack(spacing: 12) {
                    Button {
                        store.toggle(repo)
                        refreshFav()
                    } label: {
                        Label(isFav ? "已收藏" : "收藏项目", systemImage: isFav ? "star.fill" : "star")
                            .font(.subheadline.weight(.semibold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 10)
                            .background(isFav ? Color.yellow.opacity(0.18) : Color(.secondarySystemBackground))
                            .foregroundStyle(isFav ? .orange : .primary)
                            .clipShape(RoundedRectangle(cornerRadius: 10))
                    }
                    .buttonStyle(.plain)

                    Button { copyClone() } label: {
                        Label("复制 clone 命令", systemImage: "doc.on.doc")
                            .font(.subheadline.weight(.semibold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 10)
                            .background(Color(.secondarySystemBackground))
                            .foregroundStyle(.primary)
                            .clipShape(RoundedRectangle(cornerRadius: 10))
                    }
                    .buttonStyle(.plain)
                }
                .overlay(alignment: .top) {
                    if showCopied {
                        Text("已复制 ✓").font(.caption2).padding(.horizontal, 10).padding(.vertical, 4)
                            .background(.black.opacity(0.75)).foregroundStyle(.white)
                            .clipShape(Capsule()).offset(y: -22)
                    }
                }

                // 操作按钮
                VStack(spacing: 12) {
                    Button {
                        showSafari = true
                    } label: {
                        HStack {
                            Image(systemName: "safari.fill")
                            Text("在 GitHub 浏览项目")
                            Spacer()
                            Image(systemName: "arrow.up.right")
                        }
                        .padding(.horizontal, 16)
                        .padding(.vertical, 14)
                    }
                    .buttonStyle(.borderedProminent)
                    .tint(repo.categoryInfo.tint)

                    Button {
                        Task { await vm.download(repo) }
                    } label: {
                        HStack {
                            if vm.isLoading {
                                ProgressView().tint(.primary)
                            } else {
                                Image(systemName: "arrow.down.to.line")
                            }
                            Text(vm.isLoading ? "正在下载源码…" : "下载源码 ZIP")
                            Spacer()
                            if !vm.isLoading { Image(systemName: "square.and.arrow.down") }
                        }
                        .padding(.horizontal, 16)
                        .padding(.vertical, 14)
                    }
                    .buttonStyle(.bordered)
                    .disabled(vm.isLoading)

                    Text("下载后可点击「存储到文件」保存到 iPhone 的文件 App")
                        .font(.caption2)
                        .foregroundStyle(.tertiary)
                        .multilineTextAlignment(.center)
                }

                if let error = vm.errorMessage {
                    Label(error, systemImage: "exclamationmark.triangle.fill")
                        .font(.footnote).foregroundStyle(.red)
                }
            }
            .padding()
        }
        .navigationTitle("项目详情")
        .navigationBarTitleDisplayMode(.inline)
        .sheet(isPresented: $showSafari) {
            if let url = URL(string: repo.htmlUrl) {
                SafariView(url: url)
            }
        }
        .sheet(isPresented: $showShare) {
            if let fileURL = vm.downloadedFileURL {
                ShareSheet(items: [fileURL])
            }
        }
        .onChange(of: vm.downloadedFileURL) { _, newValue in
            if newValue != nil { showShare = true }
        }
        .onAppear { refreshFav() }
    }

    private func formatNumber(_ n: Int) -> String {
        if n >= 1000 { return String(format: "%.1fk", Double(n) / 1000.0) }
        return "\(n)"
    }
}

// MARK: - 统计单元
private struct StatCell: View {
    let value: String
    let label: String
    let icon: String
    let color: Color

    var body: some View {
        VStack(spacing: 5) {
            HStack(spacing: 4) {
                Image(systemName: icon).foregroundStyle(color)
                Text(value).font(.subheadline.bold())
            }
            Text(label).font(.caption2).foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity)
    }
}

// MARK: - 话题标签自动换行
private struct WrapTopics: View {
    let topics: [String]
    private let columns = [GridItem(.adaptive(minimum: 80), spacing: 8)]

    var body: some View {
        LazyVGrid(columns: columns, alignment: .leading, spacing: 8) {
            ForEach(topics, id: \.self) { topic in
                Text("#\(topic)")
                    .font(.caption)
                    .padding(.horizontal, 10).padding(.vertical, 5)
                    .background(Color.pink.opacity(0.1))
                    .foregroundStyle(.pink)
                    .clipShape(Capsule())
            }
        }
    }
}

// MARK: - Safari 内嵌浏览器
private struct SafariView: UIViewControllerRepresentable {
    let url: URL
    func makeUIViewController(context: Context) -> SFSafariViewController {
        SFSafariViewController(url: url)
    }
    func updateUIViewController(_ uiViewController: SFSafariViewController, context: Context) {}
}

// MARK: - 系统分享面板（用于保存 ZIP 到文件）
private struct ShareSheet: UIViewControllerRepresentable {
    let items: [Any]
    func makeUIViewController(context: Context) -> UIActivityViewController {
        UIActivityViewController(activityItems: items, applicationActivities: nil)
    }
    func updateUIViewController(_ uiViewController: UIActivityViewController, context: Context) {}
}
