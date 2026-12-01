// Global type declarations for the extension

export interface PageContext {
  text: string;
  url: string;
  title: string;
  forms: FormField[];
}

export interface FormField {
  tag: string;
  type: string | null;
  name: string | null;
  id: string | null;
  placeholder: string | null;
  value: string | null;
  label: string | null;
}

export interface AgentAction {
  action: 'fill' | 'click' | 'inject_text' | 'scroll' | 'highlight';
  selector?: string;
  value?: string;
  description: string; // human-readable step label shown in UI
}

export interface AgentPlan {
  steps: AgentAction[];
  summary: string;
  confidence: number; // 0–1 from backend
}

export interface TaskResult {
  stepIndex: number;
  success: boolean;
  result?: string;
  error?: string;
}

export type TaskStatus =
  | 'idle'
  | 'capturing'
  | 'planning'
  | 'confirming'
  | 'executing'
  | 'done'
  | 'error';

export interface Message {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: number;
  plan?: AgentPlan;
}

export type ScreenshotMode = 'auto' | 'always' | 'off';

export interface Settings {
  apiBaseUrl: string;
  geminiApiKey?: string;
  humanizeByDefault: boolean;
  confirmBeforeSubmit: boolean;
  captureScreenshot: boolean;
  screenshotMode: ScreenshotMode;
}
