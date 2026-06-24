/**
 * Continue for Copilot — 多语言国际化模块
 * 根据 VS Code 语言环境（中文 / 其他）返回本地化字符串。
 *
 * @module i18n
 */

import * as vscode from 'vscode';

type Lang = 'zh-cn' | 'en';

function detectLang(): Lang {
    const lang = vscode.env.language.toLowerCase();
    if (lang.startsWith('zh')) return 'zh-cn';
    return 'en';
}

const messages: Record<string, Record<Lang, string>> = {
    // ====== 状态栏按钮 ======
    'autoBtn.on': {
        'zh-cn': '$(sync~spin) 停止自动发送',
        'en': '$(sync~spin) Stop Auto Send',
    },
    'autoBtn.off': {
        'zh-cn': '$(sync) 开启自动发送',
        'en': '$(sync) Start Auto Send',
    },
    'settingsBtn.tooltip': {
        'zh-cn': '设置快捷发送',
        'en': 'Quick Send Settings',
    },

    // ====== Tooltip ======
    'tooltip.sendReply': {
        'zh-cn': '发送「{0}」到聊天',
        'en': 'Send "{0}" to chat',
    },
    'tooltip.stopAuto': {
        'zh-cn': '停止自动发送「{0}」到聊天',
        'en': 'Stop auto sending "{0}" to chat',
    },
    'tooltip.startAuto': {
        'zh-cn': '开启自动发送「{0}」到聊天',
        'en': 'Start auto sending "{0}" to chat',
    },
    'tooltip.stopAuto.cycle': {
        'zh-cn': '停止自动「循环发送」到聊天',
        'en': 'Stop auto "Cycle" to chat',
    },
    'tooltip.startAuto.cycle': {
        'zh-cn': '开启自动「循环发送」到聊天',
        'en': 'Start auto "Cycle" to chat',
    },
    'tooltip.stopAuto.custom': {
        'zh-cn': '停止自动发送「自定义内容」到聊天',
        'en': 'Stop auto sending "Custom Text" to chat',
    },
    'tooltip.startAuto.custom': {
        'zh-cn': '开启自动发送「自定义内容」到聊天',
        'en': 'Start auto sending "Custom Text" to chat',
    },

    // ====== 默认快捷回复列表 ======
    'defaultReplies': {
        'zh-cn': '继续',
        'en': 'Continue',
    },
    'defaultReplies.1': {
        'zh-cn': '修改问题',
        'en': 'Fix Issue',
    },
    'defaultReplies.2': {
        'zh-cn': '代码审查',
        'en': 'Code Review',
    },

    // ====== 消息 ======
    'msg.autoStopped': {
        'zh-cn': 'Continue for Copilot：自动发送已达到停止条件，已停止。',
        'en': 'Continue for Copilot: Auto send stopped (condition met).',
    },
    'msg.sendFailed': {
        'zh-cn': '发送失败: {0}',
        'en': 'Send failed: {0}',
    },

};

/**
 * 获取本地化字符串
 * @param key 翻译 key
 * @param args 替换参数 {0}, {1}, ...
 */
export function t(key: string, ...args: (string | number)[]): string {
    const lang = detectLang();
    let msg = messages[key]?.[lang] ?? messages[key]?.['en'] ?? key;
    for (let i = 0; i < args.length; i++) {
        msg = msg.replace(`{${i}}`, String(args[i]));
    }
    return msg;
}

/**
 * 获取本地化默认快捷回复列表
 */
export function getDefaultReplies(): string[] {
    return [
        t('defaultReplies'),
        t('defaultReplies.1'),
        t('defaultReplies.2'),
    ];
}
