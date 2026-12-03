import { evaluateClinicalTriage } from '../../shared/clinicalEngine';
import type { HandoffSummary, TriageRequest, TriageResponse } from '../../shared/types';

export interface StoredSessionRecord {
  sessionId: string;
  updatedAtIso: string;
  handoff: HandoffSummary;
}

const LOCAL_SESSIONS_KEY = 'aarogya_mitra_sessions_v1';

function saveLocalSession(sessionId: string, handoff: HandoffSummary): void {
  try {
    const raw = localStorage.getItem(LOCAL_SESSIONS_KEY);
    const existing = raw ? (JSON.parse(raw) as StoredSessionRecord[]) : [];
    const filtered = existing.filter((s) => s.sessionId !== sessionId);
    const next = [{ sessionId, updatedAtIso: new Date().toISOString(), handoff }, ...filtered].slice(0, 20);
    localStorage.setItem(LOCAL_SESSIONS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
}

function isStaticOnlyHost(): boolean {
  if (typeof window === 'undefined') return false;
  const { hostname, port, protocol } = window.location;
  if (protocol === 'file:' || hostname.endsWith('github.io')) return true;
  return hostname === '127.0.0.1' && port !== '5185' && port !== '8787';
}

export async function checkBackendHealth(): Promise<boolean> {
  if (isStaticOnlyHost()) return false;
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2000);
    const res = await fetch('/api/health', { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return false;
    const data = (await res.json()) as { ok?: boolean };
    return Boolean(data.ok);
  } catch {
    return false;
  }
}

export async function runTriageTurn(req: TriageRequest): Promise<{
  response: TriageResponse;
  usedOfflineFallback: boolean;
}> {
  if (!isStaticOnlyHost()) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 5500);
      const res = await fetch('/api/triage', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify(req),
      });
      clearTimeout(timer);

      if (res.ok) {
        const response = (await res.json()) as TriageResponse;
        if (response.phase === 'result') {
          saveLocalSession(response.sessionId, response.handoffSummary);
        }
        return { response, usedOfflineFallback: false };
      }
    } catch {
      // Offline or backend unavailable -> fall through cleanly to on-device clinical engine
    }
  }

  const localResult = evaluateClinicalTriage(req);
  if (localResult.phase === 'result') {
    saveLocalSession(localResult.sessionId, localResult.handoffSummary);
  }
  return {
    response: {
      ...localResult,
      aiProviderUsed: 'offline-on-device-clinical-engine',
    },
    usedOfflineFallback: true,
  };
}

export async function fetchSavedSessions(): Promise<StoredSessionRecord[]> {
  if (!isStaticOnlyHost()) {
    try {
      const res = await fetch('/api/sessions');
      if (res.ok) {
        const data = (await res.json()) as { sessions?: StoredSessionRecord[] };
        if (Array.isArray(data.sessions) && data.sessions.length > 0) {
          return data.sessions;
        }
      }
    } catch {
      // Fallback to localStorage
    }
  }

  try {
    const raw = localStorage.getItem(LOCAL_SESSIONS_KEY);
    return raw ? (JSON.parse(raw) as StoredSessionRecord[]) : [];
  } catch {
    return [];
  }
}
