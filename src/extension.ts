import * as vscode from 'vscode';

const CONFIG_SECTION = 'continueForCopilot';

export function activate(context: vscode.ExtensionContext) {
    // ========== 颜色工具 ==========

    function getTheme(): string {
        return vscode.workspace
            .getConfiguration(CONFIG_SECTION)
            .get<string>('theme', 'system');
    }

    function getFgColor(): string {
        return vscode.workspace
            .getConfiguration(CONFIG_SECTION)
            .get<string>('buttonForeground', '#ffff00') || '#ffff00';
    }

    function applyBtnStyle(btn: vscode.StatusBarItem) {
        const theme = getTheme();
        switch (theme) {
            case 'yellow':
                btn.color = undefined;
                btn.backgroundColor = new vscode.ThemeColor('statusBarItem.warningBackground');
                break;
            case 'red':
                btn.color = undefined;
                btn.backgroundColor = new vscode.ThemeColor('statusBarItem.errorBackground');
                break;
            case 'custom':
                btn.color = getFgColor();
                btn.backgroundColor = undefined;
                break;
            default: // system
                btn.color = undefined;
                btn.backgroundColor = undefined;
                break;
        }
    }

    // ========== 动态按钮集合 ==========
    const replyBtns: vscode.StatusBarItem[] = [];
    let autoBtn: vscode.StatusBarItem;
    let settingsBtn: vscode.StatusBarItem;

    // ========== 构建所有按钮 ==========
    function rebuildReplyBtns() {
        // 清理旧按钮
        for (const b of replyBtns) b.dispose();
        replyBtns.length = 0;

        const replies = getReplies();

        replies.forEach((reply, idx) => {
            const btn = vscode.window.createStatusBarItem(
                vscode.StatusBarAlignment.Right, 100 - idx
            );
            btn.command = {
                title: reply,
                command: 'continue-for-copilot.quickSend',
                arguments: [reply],
            };
            btn.text = reply;
            btn.tooltip = `发送「${reply}」到聊天`;
            applyBtnStyle(btn);
            btn.show();
            replyBtns.push(btn);
            context.subscriptions.push(btn);
        });
    }

    function createAutoBtn() {
        autoBtn = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Right, 90
        );
        autoBtn.command = 'continue-for-copilot.toggleAutoSend';
        applyBtnStyle(autoBtn);
        updateAutoBtn();
        autoBtn.show();
        context.subscriptions.push(autoBtn);
    }

    function updateAutoBtn() {
        const enabled = getAutoEnabled();
        const msg = getAutoMessage();
        if (enabled) {
            autoBtn.text = `$(sync~spin) 关闭自动发送`;
            autoBtn.tooltip = `关闭自动发送「${msg}」到聊天`;
        } else {
            autoBtn.text = `$(sync) 开启自动发送`;
            autoBtn.tooltip = `开启自动发送「${msg}」到聊天`;
        }
    }

    function createSettingsBtn() {
        settingsBtn = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Right, 80
        );
        settingsBtn.command = 'continue-for-copilot.openSettings';
        settingsBtn.text = '$(gear)';
        settingsBtn.tooltip = '设置快捷发送';
        applyBtnStyle(settingsBtn);
        settingsBtn.show();
        context.subscriptions.push(settingsBtn);
    }

    // ========== 初始化 ==========
    rebuildReplyBtns();
    createAutoBtn();
    createSettingsBtn();

    // ========== 命令注册 ==========

    const quickSend = vscode.commands.registerCommand(
        'continue-for-copilot.quickSend',
        async (msg?: string) => {
            await sendToCopilotChat(msg || getReplies()[0]);
        }
    );

    const toggleAutoSend = vscode.commands.registerCommand(
        'continue-for-copilot.toggleAutoSend',
        async () => {
            const config = vscode.workspace.getConfiguration(CONFIG_SECTION);
            const current = config.get<boolean>('autoSend.enabled', false);
            await config.update('autoSend.enabled', !current, vscode.ConfigurationTarget.Global);
        }
    );

    const openSettings = vscode.commands.registerCommand(
        'continue-for-copilot.openSettings',
        () => {
            vscode.commands.executeCommand(
                'workbench.action.openSettings',
                'continueForCopilot'
            );
        }
    );

    context.subscriptions.push(quickSend, toggleAutoSend, openSettings);

    // ========== 定时器 ==========

    let timer: NodeJS.Timeout | undefined;
    let sending = false;

    function startTimer() {
        stopTimer();
        if (!getAutoEnabled()) return;

        const intervalMin = getAutoInterval();
        const msg = getAutoMessage();
        timer = setInterval(async () => {
            if (sending) return;
            sending = true;
            try {
                await sendToCopilotChat(msg);
            } finally {
                sending = false;
            }
        }, intervalMin * 60 * 1000);
    }

    function stopTimer() {
        if (timer) {
            clearInterval(timer);
            timer = undefined;
        }
    }

    startTimer();

    // ========== 配置变更 ==========
    context.subscriptions.push(
        vscode.workspace.onDidChangeConfiguration(e => {
            if (e.affectsConfiguration(`${CONFIG_SECTION}.quickReplies`)) {
                rebuildReplyBtns();
            }

            if (e.affectsConfiguration(`${CONFIG_SECTION}.autoSend`)) {
                updateAutoBtn();
                startTimer();
            }

            if (e.affectsConfiguration(`${CONFIG_SECTION}.theme`) ||
                e.affectsConfiguration(`${CONFIG_SECTION}.buttonForeground`)) {
                for (const b of replyBtns) applyBtnStyle(b);
                if (autoBtn) applyBtnStyle(autoBtn);
                if (settingsBtn) applyBtnStyle(settingsBtn);
            }
        })
    );

    context.subscriptions.push({ dispose: () => stopTimer() });
}

// ========== 辅助函数 ==========

function getReplies(): string[] {
    return vscode.workspace
        .getConfiguration(CONFIG_SECTION)
        .get<string[]>('quickReplies', ['继续', '修改问题', '代码审查']);
}

function getAutoEnabled(): boolean {
    return vscode.workspace
        .getConfiguration(CONFIG_SECTION)
        .get<boolean>('autoSend.enabled', false);
}

function getAutoMessage(): string {
    const msg = vscode.workspace
        .getConfiguration(CONFIG_SECTION)
        .get<string>('autoSend.message', '');
    return msg || getReplies()[0] || '';
}

function getAutoInterval(): number {
    return vscode.workspace
        .getConfiguration(CONFIG_SECTION)
        .get<number>('autoSend.intervalMinutes', 5);
}

// ========== 发送逻辑 ==========

async function sendToCopilotChat(text: string): Promise<void> {
    await vscode.commands.executeCommand('workbench.action.chat.open', {
        query: text,
    });
    await sleep(400);

    const ok = await trySubmit();
    if (ok) return;

    try {
        await vscode.commands.executeCommand('workbench.action.chat.focusInput');
        await sleep(200);
        const oldClip = await vscode.env.clipboard.readText();
        await vscode.env.clipboard.writeText(text);
        await vscode.commands.executeCommand('editor.action.clipboardPasteAction');
        await sleep(200);
        await vscode.env.clipboard.writeText(oldClip);
        await trySubmit();
    } catch (e) {
        vscode.window.showErrorMessage(`发送失败: ${e}`);
    }
}

async function trySubmit(): Promise<boolean> {
    const cmds = [
        'workbench.action.chat.submit',
        'workbench.action.chat.submitWithoutDispatching',
        'workbench.action.chat.sendToNewChat',
        'workbench.action.chat.sendPendingImmediately',
    ];
    for (const cmd of cmds) {
        try { await vscode.commands.executeCommand(cmd); return true; } catch {}
    }
    try { await vscode.commands.executeCommand('type', { text: '\n' }); return true; } catch {}
    return false;
}

function sleep(ms: number): Promise<void> { return new Promise(r => setTimeout(r, ms)); }

export function deactivate() {}
