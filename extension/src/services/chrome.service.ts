/**
 * Chrome messaging service — typed wrappers around chrome.runtime.sendMessage.
 * All public methods return typed Promises and surface errors clearly.
 */

import type { PageContext, AgentAction } from '../types';

/** Send a message to the background service worker. */
function sendMessage<T>(type: string, payload?: unknown): Promise<T> {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ type, payload }, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }
      if (response?.error) {
        reject(new Error(response.error));
        return;
      }
      resolve(response as T);
    });
  });
}

// ── Public API ───────────────────────────────────────────────────────────────

/**
 * Captures the current tab as a base64 PNG data URL.
 */
export async function captureTabScreenshot(): Promise<string> {
  const res = await sendMessage<{ screenshot: string }>('CAPTURE_TAB');
  return res.screenshot;
}

/**
 * Extracts DOM text and form metadata from the current tab.
 */
export async function extractDomContext(tabId?: number): Promise<PageContext> {
  const res = await sendMessage<{ domContext: PageContext }>('EXTRACT_DOM', {
    tabId,
  });
  return res.domContext;
}

/**
 * Dispatches a single DOM action to the content script.
 */
export async function executeAction(
  action: AgentAction,
  tabId?: number
): Promise<void> {
  await sendMessage('EXECUTE_ACTION', {
    action: action.action,
    selector: action.selector,
    value: action.value,
    tabId,
  });
}

/**
 * Returns metadata for the currently active tab.
 */
export async function getActiveTab(): Promise<{
  id: number;
  url: string;
  title: string;
}> {
  return sendMessage('GET_ACTIVE_TAB');
}
