import SwiftUI

/// 横向分类选择栏
struct CategoryBar: View {
    @Binding var selected: Category
    var countProvider: (Category) -> Int

    var body: some View {
        ScrollView(.horizontal, showsIndicators: false) {
            HStack(spacing: 10) {
                ForEach(Category.allCases) { cat in
                    Button {
                        withAnimation(.easeInOut(duration: 0.18)) { selected = cat }
                    } label: {
                        HStack(spacing: 6) {
                            Image(systemName: cat.icon)
                            Text(cat.title)
                            Text("\(countProvider(cat))")
                                .font(.caption2)
                                .opacity(0.75)
                        }
                        .font(.subheadline.weight(.medium))
                        .padding(.horizontal, 14)
                        .padding(.vertical, 8)
                        .background(
                            Capsule().fill(selected == cat ? cat.tint : Color(.secondarySystemBackground))
                        )
                        .foregroundStyle(selected == cat ? .white : .primary)
                    }
                    .buttonStyle(.plain)
                }
            }
            .padding(.horizontal, 16)
            .padding(.vertical, 12)
        }
    }
}
