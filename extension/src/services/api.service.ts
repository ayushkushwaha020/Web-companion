/**
 * Backend API service — communicates with the FastAPI backend.
 * All requests are typed and errors are surfaced with context.
 */

import type { AgentPlan, PageContext } from '../types';
import { getSettings } from './storage.service';

const DEFAULT_BASE_URL = 'http://localhost:8000';

async function getBaseUrl(): Promise<string> {
  const override = (window as { __OVERLAY_API_URL__?: string }).__OVERLAY_API_URL__;
  if (override) return override.replace(/\/+$/, '');

  const settings = await getSettings();
  const configured = settings.apiBaseUrl?.trim() || DEFAULT_BASE_URL;
  return configured.replace(/\/+$/, '');
}

/**
 * Generic typed fetch wrapper with error handling.
 */
async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const baseUrl = await getBaseUrl();
  const url = `${baseUrl}${path}`;

  const response = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...options.headers,
    },
    ...options,
  });

  if (!response.ok) {
    let detail = `HTTP ${response.status}`;
    try {
      const body = await response.json();
      detail = body?.detail ?? detail;
    } catch {
      // ignore JSON parse failure on error response
    }
    throw new Error(`API error on ${path}: ${detail}`);
  }

  return response.json() as Promise<T>;
}

// ── Public API ───────────────────────────────────────────────────────────────

export interface PlanRequest {
  command: string;
  pageContext: PageContext;
  screenshot?: string; // base64 PNG data URL — optional
  humanize?: boolean;
}

export interface PlanResponse {
  plan: AgentPlan;
  draftedContent?: string; // for email/text drafting tasks
}

interface RawPlanResponse {
  plan: AgentPlan;
  drafted_content?: string | null;
  draftedContent?: string | null;
}

/**
 * Sends the user command + page context to the backend for planning.
 * Returns a structured action plan from the LLM.
 */
export async function requestPlan(payload: PlanRequest): Promise<PlanResponse> {
  const raw = await apiFetch<RawPlanResponse>('/api/v1/plan', {
    method: 'POST',
    body: JSON.stringify({
      command: payload.command,
      page_context: payload.pageContext,
      screenshot: payload.screenshot,
      humanize: payload.humanize ?? false,
    }),
  });

  return {
    plan: raw.plan,
    draftedContent: raw.draftedContent ?? raw.drafted_content ?? undefined,
  };
}

export interface DraftRequest {
  type: 'email' | 'coursera_request' | 'product_description' | 'generic';
  context: string;
  instructions: string;
  humanize?: boolean;
}

export interface DraftResponse {
  content: string;
  metadata?: Record<string, string>; // e.g., { subject, recipient }
}

/**
 * Requests a drafted text output (email, description, etc.).
 */
export async function requestDraft(
  payload: DraftRequest
): Promise<DraftResponse> {
  return apiFetch<DraftResponse>('/api/v1/draft', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Fetches the current API server health/status.
 */
export async function checkHealth(): Promise<{ status: string; version: string }> {
  return apiFetch('/health');
}
