/**
 * ChatPanel — the main interaction area.
 * Shows conversation history, command input, plan confirmation, and results.
 */

import { useState, useRef, useEffect } from 'react';
import { Send, Camera, Zap, CheckCircle, XCircle, Loader2, AlertTriangle, Copy, RotateCcw } from 'lucide-react';
import { useAgent } from '../hooks/useAgent';
import { checkHealth } from '../services/api.service';
import { PlanConfirmation } from './PlanConfirmation';
import { StatusBadge } from './StatusBadge';
import type { Settings } from '../types';

interface ChatPanelProps {
  settings: Settings;
}

export function ChatPanel({ settings }: ChatPanelProps) {
  const [command, setCommand] = useState('');
  const [copied, setCopied] = useState(false);
  const [forceScreenshot, setForceScreenshot] = useState<boolean | undefined>(undefined);
  const { status, plan, responseText, results, error, runTask, confirmAndExecute, cancelTask } = useAgent();
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Wake up Render free-tier backend as soon as side panel opens
  useEffect(() => {
    checkHealth().catch(() => {});
  }, []);

  // Auto-resize textarea
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 120)}px`;
  }, [command]);

  const handleSubmit = async () => {
    const trimmed = command.trim();
    if (!trimmed || status === 'planning' || status === 'executing') return;
    setCommand('');
    await runTask(trimmed, {
      humanize: settings.humanizeByDefault,
      captureScreenshot: settings.captureScreenshot,
      screenshotMode: settings.screenshotMode,
      forceScreenshot,
    });
  };

  const cycleScreenshotOverride = () => {
    setForceScreenshot((prev) =>
      prev === undefined ? true : prev === true ? false : undefined
    );
  };

  const visionLabel =
    forceScreenshot === true
      ? 'Screenshot: ON'
      : forceScreenshot === false
      ? 'Screenshot: OFF (low tokens)'
      : `Screenshot: ${settings.screenshotMode.toUpperCase()}`;

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const isLoading = status === 'capturing' || status === 'planning' || status === 'executing';

  return (
    <div style={styles.root}>
      {/* Status bar */}
      <div style={styles.statusBar}>
        <StatusBadge status={status} />
        <button
          type="button"
          onClick={cycleScreenshotOverride}
          style={styles.visionPill}
          title="Click to toggle screenshot for this session (Auto saves tokens on text/form tasks)"
        >
          <Camera size={11} />
          {visionLabel}
        </button>
        {results.length > 0 && (
          <span style={styles.resultCount}>
            {results.filter((r) => r.success).length}/{results.length} steps done
          </span>
        )}
      </div>

      {/* Plan confirmation view */}
      {status === 'confirming' && plan && plan.steps.length > 0 && (
        <PlanConfirmation
          plan={plan}
          onConfirm={confirmAndExecute}
          onCancel={cancelTask}
        />
      )}

      {/* Assistant response summary (shown when done or Q&A) */}
      {status === 'done' && responseText && (
        <div style={styles.responseBox}>
          <p style={styles.responseText}>{responseText}</p>
          <div style={styles.responseActions}>
            <button
              type="button"
              style={styles.smallBtn}
              onClick={() => {
                navigator.clipboard?.writeText(responseText);
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              }}
            >
              <Copy size={11} />
              {copied ? 'Copied' : 'Copy'}
            </button>
            <button type="button" style={styles.smallBtn} onClick={cancelTask}>
              <RotateCcw size={11} />
              New task
            </button>
          </div>
        </div>
      )}

      {/* Execution results */}
      {(status === 'executing' || status === 'done') && results.length > 0 && (
        <div style={styles.results}>
          {results.map((r, i) => (
            <div key={i} style={styles.resultRow}>
              {r.success ? (
                <CheckCircle size={12} style={{ color: 'var(--color-success)', flexShrink: 0 }} />
              ) : (
                <XCircle size={12} style={{ color: 'var(--color-error)', flexShrink: 0 }} />
              )}
              <span style={styles.resultLabel}>
                Step {r.stepIndex + 1}: {r.error ?? 'OK'}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Error display */}
      {status === 'error' && error && (
        <div style={styles.errorBox}>
          <AlertTriangle size={14} style={{ flexShrink: 0 }} />
          <span>{error}</span>
        </div>
      )}

      {/* Quick prompts */}
      {status === 'idle' && (
        <div style={styles.quickPrompts}>
          <p style={styles.quickLabel}>Quick tasks</p>
          {QUICK_PROMPTS.map((p) => (
            <button
              key={p.label}
              style={styles.quickBtn}
              onClick={() => setCommand(p.prompt)}
            >
              <p.icon size={12} style={{ flexShrink: 0 }} />
              {p.label}
            </button>
          ))}
        </div>
      )}

      {/* Input area */}
      <div style={styles.inputArea}>
        <textarea
          ref={textareaRef}
          style={styles.textarea}
          placeholder={
            isLoading
              ? 'Agent is working…'
              : 'Describe what you want to do on this page…'
          }
          value={command}
          onChange={(e) => setCommand(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isLoading || status === 'confirming'}
          rows={1}
          aria-label="Task command"
        />
        <button
          style={{
            ...styles.sendBtn,
            ...(isLoading ? styles.sendBtnDisabled : {}),
          }}
          onClick={handleSubmit}
          disabled={isLoading || !command.trim()}
          aria-label="Send command"
        >
          {isLoading ? (
            <Loader2 size={16} style={styles.spinner} />
          ) : (
            <Send size={16} />
          )}
        </button>
      </div>
    </div>
  );
}

const QUICK_PROMPTS = [
  {
    label: 'Fill form from page context',
    prompt: 'Read the product image on this page and fill all the listing form fields.',
    icon: Zap,
  },
  {
    label: 'Draft email',
    prompt: 'Draft a professional email based on the context visible on this page.',
    icon: Send,
  },
  {
    label: 'Capture & describe screen',
    prompt: 'Describe what is on my screen and suggest what I can automate.',
    icon: Camera,
  },
];

const styles: Record<string, React.CSSProperties> = {
  root: {
    display: 'flex',
    flexDirection: 'column',
    height: '100%',
    overflow: 'hidden',
  },
  statusBar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '8px 12px',
    borderBottom: '1px solid var(--color-border)',
    flexShrink: 0,
  },
  resultCount: {
    fontSize: 11,
    color: 'var(--color-text-muted)',
  },
  visionPill: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    padding: '2px 7px',
    borderRadius: 99,
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text-muted)',
    fontSize: 10,
    fontWeight: 500,
  },
  results: {
    padding: '8px 12px',
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
    borderBottom: '1px solid var(--color-border)',
    maxHeight: 150,
    overflowY: 'auto',
  },
  resultRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  resultLabel: {
    fontSize: 12,
    color: 'var(--color-text-muted)',
  },
  errorBox: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 8,
    margin: '8px 12px',
    padding: '10px 12px',
    borderRadius: 'var(--radius-sm)',
    background: 'rgba(239,68,68,0.1)',
    color: 'var(--color-error)',
    fontSize: 12,
    lineHeight: 1.5,
  },
  responseBox: {
    margin: '10px 12px',
    padding: '10px 12px',
    borderRadius: 'var(--radius-sm)',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
    overflowY: 'auto',
    maxHeight: 220,
  },
  responseText: {
    fontSize: 12,
    color: 'var(--color-text)',
    lineHeight: 1.5,
    whiteSpace: 'pre-wrap',
  },
  responseActions: {
    display: 'flex',
    gap: 6,
  },
  smallBtn: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 4,
    padding: '4px 8px',
    borderRadius: 'var(--radius-sm)',
    background: 'var(--color-bg)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text-muted)',
    fontSize: 11,
  },
  quickPrompts: {
    flex: 1,
    padding: '12px',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    overflowY: 'auto',
  },
  quickLabel: {
    fontSize: 11,
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    color: 'var(--color-text-muted)',
    marginBottom: 2,
  },
  quickBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 8,
    padding: '8px 10px',
    borderRadius: 'var(--radius-sm)',
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
    fontSize: 12,
    textAlign: 'left',
    transition: 'background var(--transition)',
    border: '1px solid var(--color-border)',
  },
  inputArea: {
    display: 'flex',
    alignItems: 'flex-end',
    gap: 8,
    padding: '10px 12px',
    borderTop: '1px solid var(--color-border)',
    flexShrink: 0,
  },
  textarea: {
    flex: 1,
    resize: 'none',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-md)',
    color: 'var(--color-text)',
    padding: '8px 12px',
    fontSize: 13,
    lineHeight: 1.5,
    outline: 'none',
    transition: 'border-color var(--transition)',
  },
  sendBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 36,
    height: 36,
    borderRadius: 'var(--radius-sm)',
    background: 'var(--color-primary)',
    color: '#fff',
    flexShrink: 0,
    transition: 'background var(--transition)',
  },
  sendBtnDisabled: {
    background: 'var(--color-border)',
    cursor: 'not-allowed',
  },
  spinner: {
    animation: 'spin 1s linear infinite',
  },
};
