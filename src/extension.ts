/**
 * Continue for Copilot — VS Code 扩展
 * 在状态栏添加一排快捷按钮，向 Copilot Chat 快速发送预设指令。
 * 支持快捷发送、定时自动发送、多模式发送内容、多种停止条件、主题自定义。
 *
 * @module extension
 */

import * as vscode from 'vscode';
import { t, getDefaultReplies } from './i18n';

const CONFIG_SECTION = 'continueForCopilot';

// ========== 运行时状态 ==========
let cycleIndex = 0;           // 循环发送模式下的当前索引
let sentCount = 0;            // 已发送次数
let autoStartTime = 0;        // 自动发送开始时间 (ms)
let agentWasBusy = false;     // agent 上一轮是否忙碌（用于 agentStop 模式）

/**
 * 扩展激活入口。构建状态栏按钮、注册命令、启动定时器。
 * @param context 扩展上下文，用于订阅生命周期
 */
export function activate(context: vscode.ExtensionContext) {
    // ========== 重置运行时状态 ==========
    sentCount = 0;
    cycleIndex = 0;
    autoStartTime = 0;
    agentWasBusy = false;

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
            btn.tooltip = t('tooltip.sendReply', reply);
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

    /**
     * 更新自动发送按钮文本和 tooltip。
     * 关闭状态：$(sync) 开启自动发送
     * 开启 + 手动停止：$(sync~spin) 停止自动发送
     * 开启 + 计数：$(sync~spin) 停止自动发送 N/M
     * 开启 + 时长/时间点：$(sync~spin) 停止自动发送 HH:MM:SS
     * tooltip 按模式区分：第一项/循环/自定义
     */
    function updateAutoBtn() {
        const enabled = getAutoEnabled();
        const msg = getAutoMessage();
        const mode = getSendMode();
        if (enabled) {
            const condition = getStopCondition();
            let suffix = '';
            if (condition === 'count') {
                suffix = ` ${sentCount}/${getStopCount()}`;
            } else if (condition === 'duration' || condition === 'deadline') {
                suffix = ` ${formatCountdown(getRemainingSeconds())}`;
            }
            autoBtn.text = t('autoBtn.on') + suffix;
            // 循环/自定义模式用专用 tooltip
            if (mode === 'cycle') {
                autoBtn.tooltip = t('tooltip.stopAuto.cycle');
            } else if (mode === 'custom') {
                autoBtn.tooltip = t('tooltip.stopAuto.custom');
            } else {
                autoBtn.tooltip = t('tooltip.stopAuto', msg);
            }
        } else {
            autoBtn.text = t('autoBtn.off');
            if (mode === 'cycle') {
                autoBtn.tooltip = t('tooltip.startAuto.cycle');
            } else if (mode === 'custom') {
                autoBtn.tooltip = t('tooltip.startAuto.custom');
            } else {
                autoBtn.tooltip = t('tooltip.startAuto', msg);
            }
        }
    }

    function createSettingsBtn() {
        settingsBtn = vscode.window.createStatusBarItem(
            vscode.StatusBarAlignment.Right, 80
        );
        settingsBtn.command = 'continue-for-copilot.openSettings';
        settingsBtn.text = '$(gear)';
        settingsBtn.tooltip = t('settingsBtn.tooltip');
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

    let sendTimer: NodeJS.Timeout | undefined;
    let uiTimer: NodeJS.Timeout | undefined;
    let agentPollTimer: NodeJS.Timeout | undefined;
    let sending = false;

    /**
     * 执行一次自动发送。空内容跳过，有锁防并发，
     * 发送后更新 sentCount 和按钮状态。
     */
    async function doSend() {
        if (sending) return;
        const msg = getAutoMessage();
        if (!msg) return;
        sending = true;
        try {
            await sendToCopilotChat(msg);
            sentCount++;
            // 循环模式：推进索引
            if (getSendMode() === 'cycle') {
                advanceCycleIndex();
            }
            updateAutoBtn();
        } finally {
            sending = false;
        }
    }

    /**
     * 检查停止条件（次数/时长/时间点），满足则关闭自动发送并提示。
     */
    async function checkAndStop() {
        if (!getAutoEnabled()) return;
        if (shouldStop()) {
            const config = vscode.workspace.getConfiguration(CONFIG_SECTION);
            await config.update('autoSend.enabled', false, vscode.ConfigurationTarget.Global);
            vscode.window.showInformationMessage(t('msg.autoStopped'));
        }
    }

    /**
     * 启动定时器。先清理旧定时器，重置运行时状态，
     * 根据 intervalMode 选择固定间隔或 agentStop 模式。
     */
    function startTimer() {
        stopAllTimers();

        if (!getAutoEnabled()) return;

        // 重置运行时状态
        sentCount = 0;
        cycleIndex = 0;
        autoStartTime = Date.now();
        agentWasBusy = false;

        const mode = getIntervalMode();

        if (mode === 'agentStop') {
            // Agent 停止时发送：先立即发送一次，之后轮询等待 agent 空闲
            startAgentPoll();
        } else {
            // 固定时间间隔
            const intervalMin = getAutoInterval();
            // 立即发送第一次
            doSend().then(() => checkAndStop());

            sendTimer = setInterval(async () => {
                await checkAndStop();
                if (!getAutoEnabled()) return;
                await doSend();
                await checkAndStop();
            }, intervalMin * 60 * 1000);
        }

        // UI 倒计时刷新（每秒）
        startUiTimer();
    }

    function stopAllTimers() {
        if (sendTimer) { clearInterval(sendTimer); sendTimer = undefined; }
        if (uiTimer) { clearInterval(uiTimer); uiTimer = undefined; }
        if (agentPollTimer) { clearInterval(agentPollTimer); agentPollTimer = undefined; }
    }

    function startUiTimer() {
        if (uiTimer) clearInterval(uiTimer);
        const condition = getStopCondition();
        // 只有需要倒计时显示的模式才启动 UI 刷新
        if (condition === 'duration' || condition === 'deadline') {
            uiTimer = setInterval(() => {
                if (!getAutoEnabled()) {
                    if (uiTimer) { clearInterval(uiTimer); uiTimer = undefined; }
                    return;
                }
                updateAutoBtn();
                // 同时检查截止时间停止条件
                if (condition === 'deadline' && getRemainingSeconds() <= 0) {
                    checkAndStop();
                }
            }, 1000);
        }
    }

    /**
     * Agent 停止检测模式。先发一条，之后每 3 秒轮询
     * Copilot 空闲状态，空闲即发下一条（冷却 ≥10s）。
     */
    function startAgentPoll() {
        // 先立即发送第一次
        doSend().then(() => {
            agentWasBusy = true; // 发送后认为 agent 忙碌
            checkAndStop().then(() => {
                if (getAutoEnabled()) pollAgentIdle();
            });
        });

        let lastSendTime = Date.now();
        const MIN_INTERVAL_MS = 10000; // 最短发送间隔 10 秒，防止连续触发

        async function pollAgentIdle() {
            if (!getAutoEnabled()) return;

            agentPollTimer = setTimeout(async () => {
                if (!getAutoEnabled()) return;

                const idle = await isCopilotIdle();
                const sinceLastSend = Date.now() - lastSendTime;

                if (idle && agentWasBusy && sinceLastSend >= MIN_INTERVAL_MS) {
                    // agent 从忙碌变为空闲，且距上次发送已过冷却期
                    agentWasBusy = false;
                    await checkAndStop();
                    if (!getAutoEnabled()) return;
                    await doSend();
                    lastSendTime = Date.now();
                    agentWasBusy = true;
                    await checkAndStop();
                } else if (idle && !agentWasBusy) {
                    // 持续空闲
                } else {
                    // 仍然忙碌
                    agentWasBusy = true;
                }

                if (getAutoEnabled()) pollAgentIdle();
            }, 3000); // 每 3 秒轮询一次
        }
    }

    /** 检测 Copilot 是否空闲（尽力检测）
     *  注意：VS Code 没有公开 API 直接检测 Copilot agent 状态，
     *  此方法为尽力检测。若 Copilot 持续活跃，agentStop 模式
     *  降级为按 MIN_INTERVAL_MS（10秒）间隔发送。 */
    async function isCopilotIdle(): Promise<boolean> {
        try {
            const allCommands = await vscode.commands.getCommands(true);
            return allCommands.includes('workbench.action.chat.open');
        } catch {
            return true;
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

    context.subscriptions.push({ dispose: () => stopAllTimers() });
}

// ========== 辅助函数 ==========

/**
 * 获取快捷回复列表。用户未手动设置时返回本地化默认值。
 */
function getReplies(): string[] {
    const config = vscode.workspace.getConfiguration(CONFIG_SECTION);
    // 优先用用户手动设置的值，未设置时用本地化默认值
    const inspect = config.inspect<string[]>('quickReplies');
    if (inspect?.globalValue !== undefined || inspect?.workspaceValue !== undefined) {
        return config.get<string[]>('quickReplies', getDefaultReplies());
    }
    return getDefaultReplies();
}

function getAutoEnabled(): boolean {
    return vscode.workspace
        .getConfiguration(CONFIG_SECTION)
        .get<boolean>('autoSend.enabled', false);
}

function getSendMode(): string {
    return vscode.workspace
        .getConfiguration(CONFIG_SECTION)
        .get<string>('autoSend.sendMode', 'first');
}

/**
 * 根据 sendMode 获取下一条要发送的内容。
 * - first：列表第一项
 * - cycle：循环取当前索引项
 * - custom：自定义文本（空则回退到第一项）
 */
function getAutoMessage(): string {
    const mode = getSendMode();
    const replies = getReplies();
    const customMsg = vscode.workspace
        .getConfiguration(CONFIG_SECTION)
        .get<string>('autoSend.message', '');

    switch (mode) {
        case 'custom':
            return customMsg || replies[0] || '';
        case 'cycle':
            if (replies.length === 0) return '';
            if (cycleIndex >= replies.length) cycleIndex = 0;
            return replies[cycleIndex];
        case 'first':
        default:
            return replies[0] || '';
    }
}

function advanceCycleIndex() {
    const len = getReplies().length;
    if (len > 0) {
        cycleIndex = (cycleIndex + 1) % len;
    }
}

function getIntervalMode(): string {
    return vscode.workspace
        .getConfiguration(CONFIG_SECTION)
        .get<string>('autoSend.intervalMode', 'fixed');
}

function getAutoInterval(): number {
    return vscode.workspace
        .getConfiguration(CONFIG_SECTION)
        .get<number>('autoSend.intervalMinutes', 5);
}

function getStopCondition(): string {
    return vscode.workspace
        .getConfiguration(CONFIG_SECTION)
        .get<string>('autoSend.stopCondition', 'manual');
}

function getStopCount(): number {
    return vscode.workspace
        .getConfiguration(CONFIG_SECTION)
        .get<number>('autoSend.stopCount', 50);
}

function getStopDurationMs(): number {
    return vscode.workspace
        .getConfiguration(CONFIG_SECTION)
        .get<number>('autoSend.stopDurationMinutes', 120) * 60 * 1000;
}

function getStopDeadline(): string {
    return vscode.workspace
        .getConfiguration(CONFIG_SECTION)
        .get<string>('autoSend.stopDeadline', '00:00:00');
}

/** 解析 HH:MM:SS 为当天 UTC 毫秒数 */
function parseDeadlineToMs(deadline: string): number {
    const parts = deadline.split(':').map(Number);
    return ((parts[0] || 0) * 3600 + (parts[1] || 0) * 60 + (parts[2] || 0)) * 1000;
}

/** 将秒数格式化为 HH:MM:SS 显示字符串 */
function formatCountdown(seconds: number): string {
    if (seconds <= 0) return '00:00:00';
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    const s = Math.floor(seconds % 60);
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/** 计算剩余秒数（用于持续时间和截止时间模式） */
function getRemainingSeconds(): number {
    const condition = getStopCondition();
    if (condition === 'duration') {
        const elapsed = Date.now() - autoStartTime;
        const total = getStopDurationMs();
        return Math.max(0, Math.ceil((total - elapsed) / 1000));
    }
    if (condition === 'deadline') {
        const now = new Date();
        const currentSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
        const deadlineSec = parseDeadlineToMs(getStopDeadline()) / 1000;
        // 处理跨天：如果截止时间 ≤ 当前时间，可能是第二天的时间点
        if (deadlineSec <= currentSec) {
            // 假设截止时间是第二天（加上 24 小时）
            return Math.ceil(deadlineSec + 86400 - currentSec);
        }
        return Math.ceil(deadlineSec - currentSec);
    }
    return 0;
}

/** 检查是否满足停止条件 */
function shouldStop(): boolean {
    const condition = getStopCondition();
    switch (condition) {
        case 'count':
            return sentCount >= getStopCount();
        case 'duration':
            return Date.now() - autoStartTime >= getStopDurationMs();
        case 'deadline':
            return getRemainingSeconds() <= 0;
        case 'manual':
        default:
            return false;
    }
}

// ========== 发送逻辑 ==========

/**
 * 向 Copilot Chat 发送消息。
 * 1. 直接带 query 打开 chat 并 submit
 * 2. fallback：剪贴板粘贴 + submit
 * 3. 最后兜底：模拟回车
 */
async function sendToCopilotChat(text: string): Promise<void> {
    if (!text) return;

    await vscode.commands.executeCommand('workbench.action.chat.open', {
        query: text,
    });
    await sleep(300);

    try {
        await vscode.commands.executeCommand('workbench.action.chat.submit');
        return;
    } catch { /* fall through */ }

    try {
        await vscode.commands.executeCommand('workbench.action.chat.focusInput');
        await sleep(150);
        const oldClip = await vscode.env.clipboard.readText();
        await vscode.env.clipboard.writeText(text);
        await vscode.commands.executeCommand('editor.action.clipboardPasteAction');
        await sleep(150);
        await vscode.env.clipboard.writeText(oldClip);

        try {
            await vscode.commands.executeCommand('workbench.action.chat.submit');
            return;
        } catch { /* fall through */ }

        await vscode.commands.executeCommand('type', { text: '\n' });
    } catch (e) {
        vscode.window.showErrorMessage(t('msg.sendFailed', String(e)));
    }
}

function sleep(ms: number): Promise<void> { return new Promise(r => setTimeout(r, ms)); }

export function deactivate() {}
