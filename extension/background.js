/**
 * Service Worker — OverlayAgent background script
 * Handles side panel lifecycle, messaging, and cross-tab coordination.
 */

'use strict';

// ── Side Panel Setup ─────────────────────────────────────────────────────────

chrome.runtime.onInstalled.addListener(() => {
  // Open side panel automatically when the action icon is clicked
  chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true });

  // Set up context menu for quick access
  chrome.contextMenus.create({
    id: 'overlayagent-open',
    title: 'Open OverlayAgent',
    contexts: ['page', 'selection'],
  });
});

// ── Context Menu Handler ─────────────────────────────────────────────────────

chrome.contextMenus.onClicked.addListener((info, tab) => {
  if (info.menuItemId === 'overlayagent-open' && tab?.windowId) {
    chrome.sidePanel.open({ windowId: tab.windowId });
  }
});

// ── Message Router ───────────────────────────────────────────────────────────

/**
 * Routes messages from the side panel to content scripts and vice versa.
 * All inter-component communication goes through this hub.
 */
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  const { type, payload } = message ?? {};

  switch (type) {
    case 'CAPTURE_TAB': {
      handleCaptureTab(sendResponse);
      return true; // keep channel open for async response
    }

    case 'EXTRACT_DOM': {
      handleExtractDom(payload?.tabId, sendResponse);
      return true;
    }

    case 'EXECUTE_ACTION': {
      handleExecuteAction(payload, sendResponse);
      return true;
    }

    case 'GET_ACTIVE_TAB': {
      getActiveTab().then(sendResponse).catch((err) =>
        sendResponse({ error: err.message })
      );
      return true;
    }

    default:
      sendResponse({ error: `Unknown message type: ${type}` });
  }
});

// ── Handlers ─────────────────────────────────────────────────────────────────

/**
 * Captures a screenshot of the active tab as a compressed JPEG data URL
 * to minimise upload size and vision token usage.
 * @param {function} sendResponse
 */
async function handleCaptureTab(sendResponse) {
  try {
    const dataUrl = await chrome.tabs.captureVisibleTab(null, {
      format: 'jpeg',
      quality: 50,
    });
    sendResponse({ screenshot: dataUrl });
  } catch (err) {
    sendResponse({ error: err.message });
  }
}

/**
 * Injects the content script to extract DOM text from a given tab.
 * @param {number|undefined} tabId
 * @param {function} sendResponse
 */
async function handleExtractDom(tabId, sendResponse) {
  try {
    const [tab] = tabId
      ? [{ id: tabId }]
      : await chrome.tabs.query({ active: true, currentWindow: true });

    if (!tab?.id) {
      sendResponse({ error: 'No active tab found.' });
      return;
    }

    const results = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: extractPageContext,
    });

    sendResponse({ domContext: results[0]?.result ?? null });
  } catch (err) {
    sendResponse({ error: err.message });
  }
}

/**
 * Dispatches an action to the content script of the active tab.
 * @param {{ action: string, selector?: string, value?: string, tabId?: number }} payload
 * @param {function} sendResponse
 */
async function handleExecuteAction(payload, sendResponse) {
  try {
    const { action, selector, value, tabId } = payload ?? {};

    const targetTab = tabId
      ? { id: tabId }
      : (await chrome.tabs.query({ active: true, currentWindow: true }))[0];

    if (!targetTab?.id) {
      sendResponse({ error: 'No active tab found for action execution.' });
      return;
    }

    const msg = {
      type: 'PERFORM_ACTION',
      payload: { action, selector, value },
    };

    let response;
    try {
      response = await chrome.tabs.sendMessage(targetTab.id, msg);
    } catch (err) {
      // Content script is not yet injected (e.g., tab was open before extension install/reload)
      if (String(err?.message).includes('Receiving end does not exist')) {
        await chrome.scripting.executeScript({
          target: { tabId: targetTab.id },
          files: ['content.js'],
        });
        response = await chrome.tabs.sendMessage(targetTab.id, msg);
      } else {
        throw err;
      }
    }

    if (response && response.success === false) {
      sendResponse({ error: response.error || 'Action failed in page.' });
      return;
    }

    sendResponse({ success: true, result: response?.result });
  } catch (err) {
    sendResponse({ error: err.message });
  }
}

/**
 * Returns the currently active tab's metadata.
 * @returns {Promise<{ id: number, url: string, title: string }>}
 */
async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab) throw new Error('No active tab found.');
  return { id: tab.id, url: tab.url, title: tab.title };
}

// ── Helpers (injected via scripting.executeScript) ───────────────────────────

/**
 * Runs inside the page context to extract readable text and form field metadata.
 * This function is serialised and injected — no closures or external references.
 * @returns {{ text: string, url: string, title: string, forms: object[] }}
 */
function extractPageContext() {
  const text = (document.body?.innerText ?? '').replace(/\s+/g, ' ').trim().slice(0, 3000);
  const url = location.href;
  const title = document.title;

  const forms = Array.from(
    document.querySelectorAll(
      'input:not([type="hidden"]), textarea, select, [contenteditable="true"], [role="textbox"]'
    )
  )
    .slice(0, 30)
    .map((el) => ({
      tag: el.isContentEditable ? 'contenteditable' : el.tagName.toLowerCase(),
      type: el.type || el.getAttribute('role') || null,
      name: el.name || el.getAttribute('data-testid') || null,
      id: el.id || null,
      placeholder: el.placeholder || el.getAttribute('aria-placeholder') || null,
      value: (el.value ?? el.innerText ?? '').slice(0, 100) || null,
      label:
        (el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`)?.innerText?.trim()) ||
        el.getAttribute('aria-label') ||
        null,
    }));

  return { text, url, title, forms };
}
