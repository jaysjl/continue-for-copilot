# Continue for Copilot

在 VS Code 状态栏添加一排快捷按钮，一键发送预设指令到 Copilot Chat，支持定时自动发送、循环发送、多种停止条件等。

## 功能

| 功能 | 说明 |
|------|------|
| **快捷发送** | 点击状态栏按钮即刻发送预设文字到 Copilot Chat |
| **定时自动发送** | 按固定时间间隔自动发送（默认 5 分钟） |
| **Agent 停止时发送** | 检测 Copilot 完成响应后自动发送下一条（冷却 ≥10s） |
| **三种发送模式** | 列表第一项 / 循环列表所有项 / 自定义内容 |
| **四种停止条件** | 手动停止 / 发送 N 次后停止 / 持续 N 分钟后停止 / 指定时间点停止 |
| **多种主题** | 跟随系统 / 黄色 / 红色 / 自定义文字颜色 |
| **多语言** | 自动适配 VS Code 中/英文环境（含默认回复列表翻译） |

## 使用

安装后在状态栏右侧出现一排按钮：

```
| 继续 | 修改问题 | 代码审查 | 🔄 开启自动发送 | ⚙ |
```

- 点击快捷文字按钮 → 发送到 Copilot Chat
- 点击 🔄 → 切换自动发送开关
- 启用后状态栏显示计数 `3/50` 或倒计时 `01:59:59`
- 点击 ⚙ → 打开 VS Code 设置页面

### 快捷键

| 快捷键 | 操作 |
|--------|------|
| `Ctrl+Shift+K` / `Cmd+Shift+K` | 快捷发送 |

## 设置

通过 `Ctrl+Shift+P` → 设置快捷发送，或点击状态栏 ⚙ 打开。

### 快捷回复

| 配置 | 默认值 | 说明 |
|------|--------|------|
| `quickReplies` | 继续, 修改问题, 代码审查 | 快捷回复列表（根据语言自动翻译默认值） |

### 自动发送

| 配置 | 默认值 | 说明 |
|------|--------|------|
| `autoSend.enabled` | `false` | 启用/关闭定时发送 |
| `autoSend.sendMode` | `first` | 发送内容模式：`first`(第一项) / `cycle`(循环) / `custom`(自定义) |
| `autoSend.message` | `""` | 自定义内容（仅 `custom` 模式生效） |
| `autoSend.intervalMode` | `fixed` | 触发模式：`fixed`(固定间隔) / `agentStop`(Agent 停止时) |
| `autoSend.intervalMinutes` | `5` | 固定间隔分钟数（仅 `fixed` 模式） |
| `autoSend.stopCondition` | `manual` | 停止条件：`manual` / `count`(次数) / `duration`(时长) / `deadline`(时间点) |
| `autoSend.stopCount` | `50` | 次数上限（仅 `count` 模式） |
| `autoSend.stopDurationMinutes` | `120` | 持续时长分钟（仅 `duration` 模式） |
| `autoSend.stopDeadline` | `00:00:00` | 停止时间点 HH:MM:SS（仅 `deadline` 模式，支持跨天） |

### 主题

| 配置 | 默认值 | 说明 |
|------|--------|------|
| `theme` | `system` | 按钮主题：`system` / `yellow` / `red` / `custom` |
| `buttonForeground` | `#ffff00` | 自定义文字颜色（仅 `custom` 主题生效） |

## 开发

```bash
npm install        # 安装依赖
npm run compile    # 编译
npm run watch      # 监听编译
npx vsce package   # 打包 .vsix
```

## 许可

MIT
