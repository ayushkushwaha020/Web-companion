/**
 * useAgent — core React hook that orchestrates the full agent loop:
 * capture → plan → confirm → execute → done
 */

import { useState, useCallback } from 'react';
import { captureTabScreenshot, extractDomContext, executeAction } from '../services/chrome.service';
import { requestPlan } from '../services/api.service';
import { appendMessage } from '../services/storage.service';
import type {
  AgentPlan,
  Message,
  ScreenshotMode,
  TaskResult,
  TaskStatus,
} from '../types';
import { generateId } from '../utils/id';

const VISION_COMMAND_PATTERN =
  /\b(image|picture|photo|pic|screenshot|screen|visual|banner|logo|color|colour|product|describe what|read this|look at)\b/i;

function shouldCaptureScreenshot(
  command: string,
  options: RunTaskOptions
): boolean {
  if (options.forceScreenshot !== undefined) {
    return options.forceScreenshot;
  }
  const mode = options.screenshotMode ?? (options.captureScreenshot === false ? 'off' : 'auto');
  if (mode === 'always') return true;
  if (mode === 'off') return false;
  return VISION_COMMAND_PATTERN.test(command);
}

interface UseAgentReturn {
  status: TaskStatus;
  plan: AgentPlan | null;
  responseText: string | null;
  results: TaskResult[];
  error: string | null;
  runTask: (command: string, options?: RunTaskOptions) => Promise<void>;
  confirmAndExecute: () => Promise<void>;
  cancelTask: () => void;
}

interface RunTaskOptions {
  humanize?: boolean;
  captureScreenshot?: boolean;
  screenshotMode?: ScreenshotMode;
  forceScreenshot?: boolean;
}

export function useAgent(): UseAgentReturn {
  const [status, setStatus] = useState<TaskStatus>('idle');
  const [plan, setPlan] = useState<AgentPlan | null>(null);
  const [responseText, setResponseText] = useState<string | null>(null);
  const [results, setResults] = useState<TaskResult[]>([]);
  const [error, setError] = useState<string | null>(null);

  /**
   * Step 1: capture context, call backend for a plan, await user confirmation.
   */
  const runTask = useCallback(
    async (command: string, options: RunTaskOptions = {}) => {
      setStatus('capturing');
      setPlan(null);
      setResponseText(null);
      setResults([]);
      setError(null);

      try {
        // Capture page context
        const pageContext = await extractDomContext();

        let screenshot: string | undefined;
        if (shouldCaptureScreenshot(command, options)) {
          setStatus('capturing');
          try {
            screenshot = await captureTabScreenshot();
          } catch {
            // Screenshot capture can fail on restricted pages (chrome://, etc.)
            // Continue without screenshot rather than aborting the task.
            console.warn('[OverlayAgent] Screenshot capture failed — continuing without it.');
          }
        }

        // Log user message in background without blocking the API call
        const userMsg: Message = {
          id: generateId(),
          role: 'user',
          content: command,
          timestamp: Date.now(),
        };
        void appendMessage(userMsg);

        // Plan
        setStatus('planning');
        const { plan: agentPlan, draftedContent } = await requestPlan({
          command,
          pageContext,
          screenshot,
          humanize: options.humanize,
        });

        const summaryText = draftedContent ?? agentPlan.summary;
        setPlan(agentPlan);
        setResponseText(summaryText);

        // Log assistant plan
        const assistantMsg: Message = {
          id: generateId(),
          role: 'assistant',
          content: summaryText,
          timestamp: Date.now(),
          plan: agentPlan,
        };
        void appendMessage(assistantMsg);

        // Skip confirmation gate when there are no DOM steps (pure Q&A / describe)
        setStatus(agentPlan.steps.length > 0 ? 'confirming' : 'done');
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        setError(message);
        setStatus('error');
      }
    },
    []
  );

  /**
   * Step 2: user confirmed — execute all planned steps in sequence.
   */
  const confirmAndExecute = useCallback(async () => {
    if (!plan) return;

    setStatus('executing');
    const stepResults: TaskResult[] = [];

    for (let i = 0; i < plan.steps.length; i++) {
      const step = plan.steps[i];
      try {
        await executeAction(step);
        const r: TaskResult = { stepIndex: i, success: true };
        stepResults.push(r);
        setResults([...stepResults]);

        // Brief pause so reactive page bindings settle between steps
        await sleep(30);
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        const r: TaskResult = { stepIndex: i, success: false, error: message };
        stepResults.push(r);
        setResults([...stepResults]);
        // Continue executing remaining steps even if one fails
      }
    }

    setStatus('done');
  }, [plan]);

  const cancelTask = useCallback(() => {
    setPlan(null);
    setResponseText(null);
    setResults([]);
    setError(null);
    setStatus('idle');
  }, []);

  return { status, plan, responseText, results, error, runTask, confirmAndExecute, cancelTask };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
