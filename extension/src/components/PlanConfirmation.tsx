/**
 * PlanConfirmation — shows the agent's planned steps and asks for confirmation.
 * This is the critical "human in the loop" gate before any DOM actions run.
 */

import { CheckCircle2, XCircle } from 'lucide-react';
import type { AgentPlan } from '../types';

interface PlanConfirmationProps {
  plan: AgentPlan;
  onConfirm: () => void;
  onCancel: () => void;
}

export function PlanConfirmation({ plan, onConfirm, onCancel }: PlanConfirmationProps) {
  return (
    <div style={styles.root}>
      <p style={styles.summary}>{plan.summary}</p>

      <p style={styles.stepLabel}>
        {plan.steps.length} step{plan.steps.length !== 1 ? 's' : ''} planned
      </p>

      <ul style={styles.steps}>
        {plan.steps.map((step, i) => (
          <li key={i} style={styles.step}>
            <span style={styles.stepIndex}>{i + 1}</span>
            <span style={styles.stepDesc}>{step.description}</span>
            {step.selector && (
              <code style={styles.stepSelector}>{step.selector}</code>
            )}
          </li>
        ))}
      </ul>

      <div style={styles.actions}>
        <button style={styles.cancelBtn} onClick={onCancel}>
          <XCircle size={14} />
          Cancel
        </button>
        <button style={styles.confirmBtn} onClick={onConfirm}>
          <CheckCircle2 size={14} />
          Run {plan.steps.length} step{plan.steps.length !== 1 ? 's' : ''}
        </button>
      </div>
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  root: {
    padding: '12px',
    borderBottom: '1px solid var(--color-border)',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
    maxHeight: 300,
    overflowY: 'auto',
  },
  summary: {
    fontSize: 13,
    color: 'var(--color-text)',
    lineHeight: 1.5,
  },
  stepLabel: {
    fontSize: 11,
    fontWeight: 600,
    textTransform: 'uppercase',
    letterSpacing: '0.08em',
    color: 'var(--color-text-muted)',
  },
  steps: {
    listStyle: 'none',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
  },
  step: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: 8,
    padding: '6px 8px',
    background: 'var(--color-surface)',
    borderRadius: 'var(--radius-sm)',
    flexWrap: 'wrap',
  },
  stepIndex: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: 18,
    height: 18,
    borderRadius: '50%',
    background: 'var(--color-primary)',
    color: '#fff',
    fontSize: 10,
    fontWeight: 700,
    flexShrink: 0,
    marginTop: 1,
  },
  stepDesc: {
    flex: 1,
    fontSize: 12,
    color: 'var(--color-text)',
    lineHeight: 1.4,
  },
  stepSelector: {
    width: '100%',
    fontSize: 10,
    color: 'var(--color-text-muted)',
    background: 'rgba(0,0,0,0.3)',
    padding: '2px 4px',
    borderRadius: 3,
    wordBreak: 'break-all',
  },
  actions: {
    display: 'flex',
    gap: 8,
  },
  cancelBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    flex: 1,
    justifyContent: 'center',
    padding: '8px',
    borderRadius: 'var(--radius-sm)',
    background: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text-muted)',
    fontSize: 12,
    fontWeight: 500,
  },
  confirmBtn: {
    display: 'flex',
    alignItems: 'center',
    gap: 5,
    flex: 2,
    justifyContent: 'center',
    padding: '8px',
    borderRadius: 'var(--radius-sm)',
    background: 'var(--color-primary)',
    color: '#fff',
    fontSize: 12,
    fontWeight: 600,
  },
};
