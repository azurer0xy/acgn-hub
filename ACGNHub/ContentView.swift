import SwiftUI

/// 应用主结构：首页 / 搜索 / 关于 三个标签页
struct ContentView: View {
    var body: some View {
        TabView {
            HomeView()
                .tabItem {
                    Label("发现", systemImage: "square.grid.2x2.fill")
                }
            SearchView()
                .tabItem {
                    Label("搜索", systemImage: "magnifyingglass")
                }
            AboutView()
                .tabItem {
                    Label("关于", systemImage: "info.circle.fill")
                }
        }
        .tint(.pink)
    }
}

#Preview {
    ContentView()
}
