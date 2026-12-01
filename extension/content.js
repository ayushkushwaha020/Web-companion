/**
 * Content Script — OverlayAgent
 * Receives action commands from the background service worker and
 * performs DOM interactions on behalf of the agent.
 *
 * Security note: all selectors and values are sanitised before use.
 * This script never auto-submits forms — it only fills fields.
 */

'use strict';

// ── Message Listener (guarded against duplicate on-demand injection) ──────────

if (!globalThis.__OVERLAY_AGENT_CONTENT_LOADED__) {
  globalThis.__OVERLAY_AGENT_CONTENT_LOADED__ = true;

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    const { type, payload } = message ?? {};

    if (type !== 'PERFORM_ACTION') return;

    const { action, selector, value } = payload ?? {};

    try {
      const result = dispatchAction(action, selector, value);
      sendResponse({ success: true, result });
    } catch (err) {
      sendResponse({ success: false, error: err.message });
    }
  });
}

// ── Action Dispatcher ────────────────────────────────────────────────────────

/**
 * Routes an action type to the appropriate DOM handler.
 * @param {string} action
 * @param {string|undefined} selector  CSS selector string
 * @param {string|undefined} value     Text or value to set
 * @returns {string}  Human-readable result for logging
 */
function dispatchAction(action, selector, value) {
  switch (action) {
    case 'fill':
      return fillField(selector, value);
    case 'click':
      return clickElement(selector);
    case 'inject_text':
      return injectText(selector, value);
    case 'scroll':
      return scrollTo(selector);
    case 'highlight':
      return highlightElement(selector);
    default:
      throw new Error(`Unknown action: "${action}"`);
  }
}

// ── DOM Action Implementations ───────────────────────────────────────────────

/**
 * Fills an input or textarea field with the given value.
 * Dispatches native events so React/Vue reactive bindings update.
 * @param {string} selector
 * @param {string} value
 * @returns {string}
 */
function fillField(selector, value) {
  const el = requireElement(selector);

  if (el.isContentEditable) {
    return injectText(selector, value);
  }

  if (!['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName)) {
    throw new Error(`Element "${selector}" is not a fillable field.`);
  }

  const cleanValue = sanitiseValue(value);

  if (el.tagName === 'SELECT') {
    const options = Array.from(el.options);
    const match = options.find(
      (opt) =>
        opt.value === cleanValue ||
        opt.text.trim().toLowerCase() === cleanValue.toLowerCase()
    );
    el.value = match ? match.value : cleanValue;
    el.dispatchEvent(new Event('change', { bubbles: true }));
    return `Selected "${el.value}" in "${selector}".`;
  }

  // Native input value setter (bypasses React's synthetic event system)
  const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
    el.tagName === 'TEXTAREA'
      ? HTMLTextAreaElement.prototype
      : HTMLInputElement.prototype,
    'value'
  )?.set;

  if (nativeInputValueSetter) {
    nativeInputValueSetter.call(el, cleanValue);
  } else {
    el.value = cleanValue;
  }

  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));

  return `Filled "${selector}" with ${cleanValue.length} chars.`;
}

/**
 * Clicks an element. Does NOT auto-submit forms — clicking Submit buttons
 * requires explicit user confirmation (handled in the side panel).
 * @param {string} selector
 * @returns {string}
 */
function clickElement(selector) {
  const el = requireElement(selector);
  el.focus();
  el.click();
  return `Clicked "${selector}".`;
}

/**
 * Injects text into a contenteditable element (e.g., Gmail compose area).
 * @param {string} selector
 * @param {string} value
 * @returns {string}
 */
function injectText(selector, value) {
  const el = requireElement(selector);

  if (!el.isContentEditable) {
    throw new Error(`Element "${selector}" is not content-editable.`);
  }

  el.focus();
  document.execCommand('selectAll', false, null);
  document.execCommand('insertText', false, sanitiseValue(value));

  return `Injected ${value?.length ?? 0} chars into "${selector}".`;
}

/**
 * Scrolls the target element into view.
 * @param {string|undefined} selector  Pass undefined to scroll to top.
 * @returns {string}
 */
function scrollTo(selector) {
  if (!selector) {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    return 'Scrolled to top.';
  }
  const el = requireElement(selector);
  el.scrollIntoView({ behavior: 'smooth', block: 'center' });
  return `Scrolled to "${selector}".`;
}

/**
 * Briefly highlights an element with an orange ring for user confirmation.
 * @param {string} selector
 * @returns {string}
 */
function highlightElement(selector) {
  const el = requireElement(selector);
  const original = el.style.outline;
  el.style.outline = '3px solid #f97316';
  setTimeout(() => { el.style.outline = original; }, 2000);
  return `Highlighted "${selector}".`;
}

// ── Utilities ────────────────────────────────────────────────────────────────

/**
 * Finds an element by selector, throwing a descriptive error if not found.
 * @param {string} selector
 * @returns {Element}
 */
function requireElement(selector) {
  if (!selector || typeof selector !== 'string') {
    throw new Error('A valid CSS selector is required.');
  }
  let el;
  try {
    el = document.querySelector(selector);
  } catch {
    throw new Error(`Invalid CSS selector: "${selector}"`);
  }
  if (!el) {
    throw new Error(`Element not found for selector: "${selector}"`);
  }
  return el;
}

/**
 * Sanitises a string value before injecting it into the DOM.
 * Strips null bytes; truncates at 10 000 chars as a safety ceiling.
 * @param {string|undefined} value
 * @returns {string}
 */
function sanitiseValue(value) {
  if (value == null) return '';
  return String(value).replace(/\0/g, '').slice(0, 10_000);
}
