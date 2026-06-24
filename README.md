# Continue for Copilot

在 VS Code 状态栏添加一排快捷按钮，向 Copilot Chat 快速发送指令。

## 功能

- **快捷发送** — 点击按钮即刻发送预设文字到聊天
- **定时发送** — 可按间隔自动发送（如每 5 分钟发一次「继续」）
- **可配置** — 按钮文字、自动发送内容/周期、主题颜色均可自定义

## 使用

安装后在状态栏右侧出现一排按钮：

| 继续 | 修改问题 | 代码审查 | 开启自动发送 | ⚙ |

- 点击快捷文字按钮 → 发送到 Copilot Chat
- 点击「开启自动发送」→ 启动定时发送
- 点击齿轮 → 打开扩展设置

## 设置

| 配置 | 默认值 | 说明 |
|------|--------|------|
| `quickReplies` | 继续, 修改问题, 代码审查 | 快捷回复列表 |
| `autoSend.enabled` | false | 启用定时发送 |
| `autoSend.message` | (空) | 自动发送内容，留空用列表第一项 |
| `autoSend.intervalMinutes` | 5 | 发送间隔（分钟） |
| `theme` | system | 主题：跟随系统/黄色/红色/自定义 |
| `buttonForeground` | #ffff00 | 自定义文字颜色 |

快捷键：`Ctrl+Shift+K` / `Cmd+Shift+K`
