/**
 * Root App component — composes the full side panel UI.
 * Uses a tab-based layout: Chat | Settings
 */

import { useState } from 'react';
import { Bot, Settings as SettingsIcon } from 'lucide-react';
import { ChatPanel } from './components/ChatPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { useSettings } from './hooks/useSettings';

type Tab = 'chat' | 'settings';

export default function App() {
  const [activeTab, setActiveTab] = useState<Tab>('chat');
  const { settings, updateSettings, isLoading } = useSettings();

  if (isLoading) {
    return (
      <div style={styles.loading}>
        <Bot size={24} style={{ color: 'var(--color-primary)' }} />
        <span>Loading...</span>
      </div>
    );
  }

  return (
    <div style={styles.root}>
      {/* Header */}
      <header style={styles.header}>
        <div style={styles.logo}>
          <Bot size={18} style={{ color: 'var(--color-primary)' }} />
          <span style={styles.logoText}>OverlayAgent</span>
        </div>
        <div style={styles.tabs}>
          <TabButton
            active={activeTab === 'chat'}
            onClick={() => setActiveTab('chat')}
            icon={<Bot size={14} />}
            label="Chat"
          />
          <TabButton
            active={activeTab === 'settings'}
            onClick={() => setActiveTab('settings')}
            icon={<SettingsIcon size={14} />}
            label="Settings"
          />
        </div>
      </header>

      {/* Body */}
      <main style={styles.body}>
        {activeTab === 'chat' ? (
          <ChatPanel settings={settings} />
        ) : (
          <SettingsPanel settings={settings} onSave={updateSettings} />
        )}
      </main>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  label,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        ...styles.tab,
        ...(active ? styles.tabActive : {}),
      }}
      aria-pressed={active}
    >
      {icon}
      {label}
    </button>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    display: 'flex',
    flexDirection: 'column',
    height: '100vh',
    overflow: 'hidden',
    background: 'var(--color-bg)',
  },
  loading: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    height: '100vh',
    color: 'var(--color-text-muted)',
    fontSize: 13,
  },
  header: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: '10px 12px',
    borderBottom: '1px solid var(--color-border)',
    flexShrink: 0,
  },
  logo: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
  },
  logoText: {
    fontWeight: 600,
    fontSize: 14,
    color: 'var(--color-text)',
    letterSpacing: '-0.3px',
  },
  tabs: {
    display: 'flex',
    gap: 2,
  },
  tab: {
    display: 'flex',
    alignItems: 'center',
    gap: 4,
    padding: '4px 10px',
    borderRadius: 'var(--radius-sm)',
    background: 'transparent',
    color: 'var(--color-text-muted)',
    fontSize: 12,
    fontWeight: 500,
    transition: 'background var(--transition), color var(--transition)',
  },
  tabActive: {
    background: 'var(--color-surface)',
    color: 'var(--color-text)',
  },
  body: {
    flex: 1,
    overflow: 'hidden',
    display: 'flex',
    flexDirection: 'column',
  },
};
