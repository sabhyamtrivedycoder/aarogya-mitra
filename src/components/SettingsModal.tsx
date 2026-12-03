import React, { useEffect, useState } from 'react';
import { Clock, ShieldCheck, X } from 'lucide-react';
import type { LlmConfigInput } from '../../shared/types';
import { fetchSavedSessions, type StoredSessionRecord } from '../services/triageClient';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  llmConfig: LlmConfigInput;
  onSaveConfig: (next: LlmConfigInput) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  llmConfig,
  onSaveConfig,
}) => {
  const [draft, setDraft] = useState<LlmConfigInput>(llmConfig);
  const [sessions, setSessions] = useState<StoredSessionRecord[]>([]);

  useEffect(() => {
    if (!isOpen) return;
    setDraft(llmConfig);
    fetchSavedSessions().then(setSessions).catch(() => setSessions([]));
  }, [isOpen, llmConfig]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0d1916]/45 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="AI Engine and Triage Logs"
    >
      <div className="bg-white border border-[#dce5df] rounded-3xl max-w-xl w-full max-h-[88vh] overflow-y-auto p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between border-b border-[#edf2ee] pb-3">
          <div>
            <h2 className="font-display text-xl text-[#15221f]">
              Safety Engine & Local/Cloud AI Settings
            </h2>
            <p className="text-xs text-[#52635e]">
              Optional conversational LLM enhancement under strict red-flag guardrails
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 rounded-full hover:bg-[#f2f6f3] text-[#52635e] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="rounded-2xl bg-[#e6f3ee] border border-[#b7dccd] p-3.5 flex items-start gap-2.5 text-xs text-[#0f5c4d]">
          <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
          <p>
            Deterministic emergency red-flag detection runs before and after any AI model. No LLM can override a 108 emergency warning or output prescription antibiotics/steroids.
          </p>
        </div>

        <div className="space-y-3 text-sm">
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-[#15221f]">AI Provider Mode</span>
            <select
              value={draft.provider}
              onChange={(e) =>
                setDraft({
                  ...draft,
                  provider: e.target.value as LlmConfigInput['provider'],
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-[#dce5df] bg-white text-sm"
            >
              <option value="none">Built-in Deterministic Clinical Engine Only (Zero API Key)</option>
              <option value="ollama">Local Ollama Server (Offline Local Models)</option>
              <option value="gemini">Google Gemini API (Custom Key)</option>
              <option value="openai">OpenAI Compatible API (Custom Key)</option>
            </select>
          </label>

          {draft.provider === 'ollama' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#15221f]">Ollama URL</span>
                <input
                  type="text"
                  value={draft.endpointUrl || 'http://127.0.0.1:11434'}
                  onChange={(e) => setDraft({ ...draft, endpointUrl: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#dce5df] text-xs font-mono-tech"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#15221f]">Local Model Name</span>
                <input
                  type="text"
                  value={draft.model || 'llama3.2:3b'}
                  onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#dce5df] text-xs font-mono-tech"
                />
              </label>
            </div>
          )}

          {(draft.provider === 'gemini' || draft.provider === 'openai') && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#15221f]">API Key (Session Only)</span>
                <input
                  type="password"
                  value={draft.apiKey || ''}
                  onChange={(e) => setDraft({ ...draft, apiKey: e.target.value })}
                  placeholder="Paste API key..."
                  className="w-full px-3 py-2 rounded-xl border border-[#dce5df] text-xs font-mono-tech"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-[#15221f]">Model</span>
                <input
                  type="text"
                  value={
                    draft.model ||
                    (draft.provider === 'gemini' ? 'gemini-2.5-flash' : 'gpt-4o-mini')
                  }
                  onChange={(e) => setDraft({ ...draft, model: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[#dce5df] text-xs font-mono-tech"
                />
              </label>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#dce5df] text-xs font-semibold text-[#52635e] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => {
              onSaveConfig(draft);
              onClose();
            }}
            className="px-4 py-2 rounded-xl bg-[#0f5c4d] hover:bg-[#0b4a3e] text-white text-xs font-semibold cursor-pointer"
          >
            Save Configuration
          </button>
        </div>

        {/* Recent Saved Handoffs */}
        <div className="border-t border-[#edf2ee] pt-4 space-y-2.5">
          <h3 className="text-xs font-semibold text-[#15221f] flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#0f5c4d]" />
            <span>Recent Triage Handoffs ({sessions.length})</span>
          </h3>
          {sessions.length === 0 ? (
            <p className="text-xs text-[#52635e]">No completed triage handoffs stored yet.</p>
          ) : (
            <div className="space-y-2 max-h-44 overflow-y-auto">
              {sessions.slice(0, 6).map((s) => (
                <div
                  key={s.sessionId}
                  className="rounded-xl border border-[#dce5df] bg-[#fafcfb] p-2.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between font-mono-tech text-[11px]">
                    <span className="font-semibold text-[#0f5c4d]">
                      {s.handoff.triageLevel.toUpperCase()}
                    </span>
                    <span className="text-[#52635e]">{s.handoff.regionLabel}</span>
                  </div>
                  <p className="text-[#41534e] truncate">{s.handoff.reportedSymptomsText}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
