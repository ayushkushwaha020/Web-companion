/**
 * SettingsPanel — UI for configuring OverlayAgent preferences.
 */

import { useState } from 'react';
import { Save, ExternalLink } from 'lucide-react';
import type { ScreenshotMode, Settings } from '../types';

interface SettingsPanelProps {
  settings: Settings;
  onSave: (patch: Partial<Settings>) => Promise<void>;
}

export function SettingsPanel({ settings, onSave }: SettingsPanelProps) {
  const [local, setLocal] = useState<Settings>(settings);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    await onSave(local);
    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div style={styles.root}>
      <Section title="Backend & API Key">
        <Field label="API Base URL" hint="URL of your running FastAPI backend">
          <input
            style={styles.input}
            type="url"
            value={local.apiBaseUrl}
            onChange={(e) => setLocal((s) => ({ ...s, apiBaseUrl: e.target.value }))}
            placeholder="https://web-companion-api.onrender.com"
          />
        </Field>
        <Field
          label="Your Gemini API Key (Optional — BYOK)"
          hint="Stored only in your browser. Uses your own free AI Studio quota instead of the shared server key."
        >
          <input
            style={styles.input}
            type="password"
            value={local.geminiApiKey ?? ''}
            onChange={(e) => setLocal((s) => ({ ...s, geminiApiKey: e.target.value }))}
            placeholder="AIza... (leave blank to use server key)"
          />
        </Field>
      </Section>

      <Section title="Behaviour & Token Saving">
        <Toggle
          label="Humanize outputs by default"
          hint="Rewrites AI-generated text to sound natural"
          checked={local.humanizeByDefault}
          onChange={(v) => setLocal((s) => ({ ...s, humanizeByDefault: v }))}
        />
        <Toggle
          label="Confirm before executing"
          hint="Always show plan and ask for confirmation before running steps"
          checked={local.confirmBeforeSubmit}
          onChange={(v) => setLocal((s) => ({ ...s, confirmBeforeSubmit: v }))}
        />
        <Field
          label="Screenshot mode"
          hint="Auto skips screenshots on text/form tasks (saves ~70% tokens) and captures only when your command mentions images or screen."
        >
          <select
            style={styles.input}
            value={local.screenshotMode}
            onChange={(e) => {
              const mode = e.target.value as ScreenshotMode;
              setLocal((s) => ({
                ...s,
                screenshotMode: mode,
                captureScreenshot: mode !== 'off',
              }));
            }}
          >
            <option value="auto">Auto (Recommended — lowest tokens)</option>
            <option value="always">Always capture screenshot</option>
            <option value="off">Off (DOM text only)</option>
          </select>
        </Field>
      </Section>

      <Section title="Resources">
        <a
          href="https://aistudio.google.com/apikey"
          target="_blank"
          rel="noreferrer"
          style={styles.link}
        >
          <ExternalLink size={12} />
          Get a Gemini API key (free)
        </a>
        <a
          href="https://github.com/ayushkushwaha020/Web-companion"
          target="_blank"
          rel="noreferrer"
          style={styles.link}
        >
          <ExternalLink size={12} />
          GitHub repository
        </a>
      </Section>

      <button
        style={{ ...styles.saveBtn, ...(saved ? styles.savedBtn : {}) }}
        onClick={handleSave}
        disabled={saving}
      >
        <Save size={14} />
        {saved ? 'Saved!' : saving ? 'Saving…' : 'Save settings'}
      </button>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={styles.section}>
      <p style={styles.sectionTitle}>{title}</p>
      {children}
    </div>
  );
}

function Field({
  label,
  hint,
  children,
}: {
  label: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div style={styles.field}>
      <label style={styles.label}>{label}</label>
      {hint && <p style={styles.hint}>{hint}</p>}
      {children}
    </div>
  );
}

function Toggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div style={styles.toggleRow}>
      <div style={{ flex: 1 }}>
        <p style={styles.label}>{label}</p>
        {hint && <p style={styles.hint}>{hint}</p>}
      </div>
      <button
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        style={{ ...styles.toggle, ...(checked ? styles.toggleOn : {}) }}
      >
        <span
          style={{
            ...styles.toggleThumb,
            ...(checked ? styles.toggleThumbOn : {}),
          }}
        />
      </button>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
    padding: 12,
    overflowY: 'auto',
    height: '100%',
  },
  section: {
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    color: 'var(--color-text-muted)',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
  },
  label: {
    fontSize: 12,
    fontWeight: 500,
    color: 'var(--color-text)',
  },
  hint: {
    fontSize: 11,
    color: 'var(--color-text-muted)',
    lineHeight: 1.4,
  },
  input: {
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: 'var(--radius-sm)',
    color: 'var(--color-text)',
    padding: '7px 10px',
    fontSize: 12,
    outline: 'none',
    width: '100%',
  },
  toggleRow: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 10,
  },
  toggle: {
    position: 'relative',
    width: 36,
    height: 20,
    borderRadius: 10,
    background: 'var(--color-border)',
    flexShrink: 0,
    transition: 'background var(--transition)',
    marginTop: 2,
  },
  toggleOn: {
    background: 'var(--color-primary)',
  },
  toggleThumb: {
    position: 'absolute',
    top: 2,
    left: 2,
    width: 16,
    height: 16,
    borderRadius: '50%',
    background: '#fff',
    transition: 'transform var(--transition)',
  },
  toggleThumbOn: {
    transform: 'translateX(16px)',
  },
  link: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    fontSize: 12,
    color: 'var(--color-primary)',
    textDecoration: 'none',
  },
  saveBtn: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: '10px',
    borderRadius: 'var(--radius-sm)',
    background: 'var(--color-primary)',
    color: '#fff',
    fontSize: 13,
    fontWeight: 600,
    marginTop: 'auto',
    transition: 'background var(--transition)',
  },
  savedBtn: {
    background: 'var(--color-success)',
  },
};
