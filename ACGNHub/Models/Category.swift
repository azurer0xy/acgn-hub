import Foundation
import SwiftUI

/// 二次元项目分类
enum Category: String, CaseIterable, Identifiable {
    case all = "all"
    case watch = "watch"
    case manga = "manga"
    case novel = "novel"
    case bilibili = "bilibili"
    case tool = "tool"
    case ai = "ai"
    case galgame = "galgame"
    case game = "game"
    case misc = "misc"

    var id: String { rawValue }

    var title: String {
        switch self {
        case .all:     return "全部"
        case .watch:   return "追番看番"
        case .manga:   return "漫画阅读"
        case .novel:   return "轻小说"
        case .bilibili:return "B站生态"
        case .tool:    return "实用工具"
        case .ai:      return "二次元AI"
        case .galgame: return "Galgame"
        case .game:    return "游戏"
        case .misc:    return "综合"
        }
    }

    var icon: String {
        switch self {
        case .all:      return "sparkles"
        case .watch:    return "play.rectangle"
        case .manga:    return "book.fill"
        case .novel:    return "character.book.closed"
        case .bilibili: return "tv.fill"
        case .tool:     return "wrench.and.screwdriver.fill"
        case .ai:       return "brain.head.profile"
        case .galgame:  return "gamecontroller.fill"
        case .game:     return "dice.fill"
        case .misc:     return "square.grid.2x2.fill"
        }
    }

    var tint: Color {
        switch self {
        case .all:      return .pink
        case .watch:    return .orange
        case .manga:    return .blue
        case .novel:    return .purple
        case .bilibili: return .cyan
        case .tool:     return .green
        case .ai:       return .indigo
        case .galgame:  return .red
        case .game:     return .teal
        case .misc:     return .gray
        }
    }
}
