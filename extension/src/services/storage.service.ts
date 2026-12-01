/**
 * Storage service — typed wrappers around chrome.storage.local.
 * Centralises all extension persistence in one place.
 */

import type { Message, Settings } from '../types';

const KEYS = {
  SETTINGS: 'overlay_settings',
  HISTORY: 'overlay_history',
  SESSION_TOKEN: 'overlay_session_token',
} as const;

export const DEFAULT_SETTINGS: Settings = {
  apiBaseUrl: 'https://web-companion-api.onrender.com',
  geminiApiKey: '',
  humanizeByDefault: true,
  confirmBeforeSubmit: true,
  captureScreenshot: true,
  screenshotMode: 'auto',
};

// ── Settings ─────────────────────────────────────────────────────────────────

export async function getSettings(): Promise<Settings> {
  return new Promise((resolve) => {
    chrome.storage.local.get(KEYS.SETTINGS, (data) => {
      resolve({ ...DEFAULT_SETTINGS, ...(data[KEYS.SETTINGS] ?? {}) });
    });
  });
}

export async function saveSettings(settings: Partial<Settings>): Promise<void> {
  const current = await getSettings();
  return new Promise((resolve, reject) => {
    chrome.storage.local.set(
      { [KEYS.SETTINGS]: { ...current, ...settings } },
      () => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else {
          resolve();
        }
      }
    );
  });
}

// ── Chat History ─────────────────────────────────────────────────────────────

const MAX_HISTORY = 50; // keep last 50 messages

export async function getChatHistory(): Promise<Message[]> {
  return new Promise((resolve) => {
    chrome.storage.local.get(KEYS.HISTORY, (data) => {
      resolve(data[KEYS.HISTORY] ?? []);
    });
  });
}

export async function appendMessage(message: Message): Promise<void> {
  const history = await getChatHistory();
  const updated = [...history, message].slice(-MAX_HISTORY);
  return new Promise((resolve, reject) => {
    chrome.storage.local.set({ [KEYS.HISTORY]: updated }, () => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
      } else {
        resolve();
      }
    });
  });
}

export async function clearHistory(): Promise<void> {
  return new Promise((resolve) => {
    chrome.storage.local.remove(KEYS.HISTORY, () => resolve());
  });
}
