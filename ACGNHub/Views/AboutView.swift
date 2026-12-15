import SwiftUI

/// 关于页：应用介绍与使用说明
struct AboutView: View {
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 22) {
                    // 图标与标题
                    VStack(spacing: 10) {
                        Image(systemName: "sparkles.rectangle.stack.fill")
                            .font(.system(size: 64))
                            .foregroundStyle(.pink)
                        Text("次元发现")
                            .font(.largeTitle.bold())
                        Text("ACGN Hub · 发现 GitHub 二次元开源项目")
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                            .multilineTextAlignment(.center)
                    }
                    .padding(.top, 24)

                    // 功能说明
                    VStack(alignment: .leading, spacing: 16) {
                        FeatureRow(icon: "square.grid.2x2.fill", color: .pink,
                                   title: "精选发现", desc: "内置 34 个热门二次元项目，覆盖追番、漫画、轻小说、B站生态等 9 大分类。")
                        FeatureRow(icon: "magnifyingglass", color: .blue,
                                   title: "实时搜索", desc: "接入 GitHub 搜索 API，按关键词与 Star 数发现更多相关项目。")
                        FeatureRow(icon: "safari.fill", color: .green,
                                   title: "一键浏览", desc: "应用内直接打开项目 GitHub 主页，查看源码、文档与社区。")
                        FeatureRow(icon: "arrow.down.to.line", color: .orange,
                                   title: "下载源码", desc: "下载项目源码 ZIP，可保存到 iPhone「文件」App 随时查看。")
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .padding()
                    .background(Color(.secondarySystemBackground))
                    .clipShape(RoundedRectangle(cornerRadius: 16))

                    VStack(spacing: 6) {
                        Text("数据来源：GitHub 公开 API")
                        Text("项目仅提供浏览与下载入口，版权归各项目作者所有")
                    }
                    .font(.caption2)
                    .foregroundStyle(.tertiary)
                    .multilineTextAlignment(.center)

                    Spacer(minLength: 20)
                }
                .padding()
            }
            .navigationTitle("关于")
        }
    }
}

private struct FeatureRow: View {
    let icon: String
    let color: Color
    let title: String
    let desc: String

    var body: some View {
        HStack(alignment: .top, spacing: 14) {
            Image(systemName: icon)
                .font(.title3)
                .foregroundStyle(.white)
                .frame(width: 40, height: 40)
                .background(color)
                .clipShape(RoundedRectangle(cornerRadius: 10))
            VStack(alignment: .leading, spacing: 4) {
                Text(title).font(.headline)
                Text(desc).font(.subheadline).foregroundStyle(.secondary)
            }
        }
    }
}
