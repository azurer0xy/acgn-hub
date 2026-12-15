import SwiftUI

/// 项目列表行卡片
struct RepoRow: View {
    let repo: Repo

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            // 头像
            AsyncImage(url: URL(string: repo.ownerAvatar)) { phase in
                switch phase {
                case .success(let image):
                    image.resizable().scaledToFill()
                default:
                    Image(systemName: "person.circle.fill")
                        .resizable().scaledToFit().foregroundStyle(.secondary)
                }
            }
            .frame(width: 44, height: 44)
            .clipShape(RoundedRectangle(cornerRadius: 11))

            VStack(alignment: .leading, spacing: 6) {
                // 项目名 + 分类标签
                HStack(alignment: .firstTextBaseline, spacing: 8) {
                    Text(repo.name)
                        .font(.headline)
                        .foregroundStyle(.primary)
                        .lineLimit(1)
                    Spacer(minLength: 4)
                    Text(repo.categoryInfo.title)
                        .font(.caption2.weight(.semibold))
                        .padding(.horizontal, 7)
                        .padding(.vertical, 3)
                        .background(repo.categoryInfo.tint.opacity(0.15))
                        .foregroundStyle(repo.categoryInfo.tint)
                        .clipShape(Capsule())
                }

                Text(repo.displayDesc)
                    .font(.subheadline)
                    .foregroundStyle(.secondary)
                    .lineLimit(2)

                HStack(spacing: 14) {
                    Label("\(formatStars(repo.stars))", systemImage: "star.fill")
                        .foregroundStyle(.orange)
                    if !repo.language.isEmpty {
                        HStack(spacing: 4) {
                            Circle().fill(languageColor(repo.language)).frame(width: 8, height: 8)
                            Text(repo.language)
                        }
                        .foregroundStyle(.secondary)
                    }
                    Text(repo.owner)
                        .foregroundStyle(.tertiary)
                        .lineLimit(1)
                }
                .font(.caption)
            }
        }
        .padding(.vertical, 6)
    }

    private func formatStars(_ n: Int) -> String {
        if n >= 1000 { return String(format: "%.1fk", Double(n) / 1000.0) }
        return "\(n)"
    }

    private func languageColor(_ lang: String) -> Color {
        switch lang.lowercased() {
        case "swift": return .orange
        case "dart": return .blue
        case "kotlin": return .purple
        case "python": return .yellow
        case "javascript", "typescript": return .yellow
        case "go": return .cyan
        case "rust": return .brown
        case "c++": return .pink
        case "java": return .red
        default: return .gray
        }
    }
}
