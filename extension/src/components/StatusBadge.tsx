/**
 * StatusBadge — a small coloured pill reflecting the current agent state.
 */

import { Loader2, CheckCircle, AlertCircle, Eye, Brain, Play, Circle } from 'lucide-react';
import type { TaskStatus } from '../types';

const STATUS_CONFIG: Record<
  TaskStatus,
  { label: string; color: string; icon: React.ComponentType<{ size: number }> }
> = {
  idle:      { label: 'Ready',     color: 'var(--color-text-muted)',  icon: Circle },
  capturing: { label: 'Capturing', color: 'var(--color-warning)',     icon: Eye },
  planning:  { label: 'Planning',  color: 'var(--color-primary)',     icon: Brain },
  confirming:{ label: 'Review plan', color: 'var(--color-accent)',    icon: AlertCircle },
  executing: { label: 'Executing', color: 'var(--color-warning)',     icon: Play },
  done:      { label: 'Done',      color: 'var(--color-success)',     icon: CheckCircle },
  error:     { label: 'Error',     color: 'var(--color-error)',       icon: AlertCircle },
};

const SPINNING_STATUSES: TaskStatus[] = ['capturing', 'planning', 'executing'];

interface StatusBadgeProps {
  status: TaskStatus;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;
  const spinning = SPINNING_STATUSES.includes(status);

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 5,
        fontSize: 11,
        fontWeight: 600,
        color: config.color,
      }}
    >
      {spinning ? (
        <Loader2 size={12} style={{ animation: 'spin 1s linear infinite' }} />
      ) : (
        <Icon size={12} />
      )}
      {config.label}
    </span>
  );
}
