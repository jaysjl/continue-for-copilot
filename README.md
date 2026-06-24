# Continue for Copilot

Add quick action buttons to the VS Code status bar. One-click send preset messages to Copilot Chat, with scheduled auto-send, cycle mode, multiple stop conditions, and more.

## Features

| Feature | Description |
|------|------|
| **Quick Send** | Click status bar buttons to instantly send text to Copilot Chat |
| **Scheduled Auto-Send** | Auto-send at fixed intervals (default: 5 min) |
| **Agent-Stop Mode** | Detect when Copilot finishes responding, then send next (≥10s cooldown) |
| **3 Send Modes** | First reply / Cycle all replies / Custom text |
| **4 Stop Conditions** | Manual / After N sends / After duration / At deadline (HH:MM:SS) |
| **Theme Support** | Follow system / Yellow / Red / Custom color |
| **i18n** | Auto-detect VS Code language (Chinese / English) |

## Usage

Status bar layout after installation:

```
| Continue | Fix Issue | Code Review | 🔄 Start Auto Send | ⚙ |
```

- Click text buttons → send to Copilot Chat
- Click 🔄 → toggle auto-send
- When enabled, shows counter `3/50` or countdown `01:59:59`
- Click ⚙ → open VS Code Settings

### Shortcut

| Key | Action |
|-----|--------|
| `Ctrl+Shift+K` / `Cmd+Shift+K` | Quick Send |

## Settings

Open via `Ctrl+Shift+P` → Quick Send Settings, or click ⚙ on the status bar.

### Quick Replies

| Setting | Default | Description |
|---------|---------|-------------|
| `quickReplies` | Continue, Fix Issue, Code Review | Reply list (defaults auto-translated by language) |

### Auto Send

| Setting | Default | Description |
|---------|---------|-------------|
| `autoSend.enabled` | `false` | Enable/disable auto-send |
| `autoSend.sendMode` | `first` | Mode: `first` / `cycle` / `custom` |
| `autoSend.message` | `""` | Custom text (only for `custom` mode) |
| `autoSend.intervalMode` | `fixed` | Trigger: `fixed` / `agentStop` |
| `autoSend.intervalMinutes` | `5` | Interval in minutes (for `fixed` mode) |
| `autoSend.stopCondition` | `manual` | Stop: `manual` / `count` / `duration` / `deadline` |
| `autoSend.stopCount` | `50` | Max sends (for `count` mode) |
| `autoSend.stopDurationMinutes` | `120` | Max duration min (for `duration` mode) |
| `autoSend.stopDeadline` | `00:00:00` | Stop at HH:MM:SS (for `deadline` mode) |

### Theme

| Setting | Default | Description |
|---------|---------|-------------|
| `theme` | `system` | Theme: `system` / `yellow` / `red` / `custom` |
| `buttonForeground` | `#ffff00` | Custom text color (for `custom` theme) |

## Development

```bash
npm install
npm run compile
npm run watch
npx vsce package
```

## License

MIT
