import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  CheckCircle2,
  ClipboardList,
  Leaf,
  Mic,
  MicOff,
  Send,
  ShieldAlert,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { findLanguageOption } from '../../shared/regions';
import type { ChatTurnMessage, LanguageMode, TriageResponse } from '../../shared/types';
import { speakAloud, startVoiceCapture, stopSpeaking } from '../services/voiceService';

interface TriageChatScreenProps {
  language: LanguageMode;
  messages: ChatTurnMessage[];
  triage: TriageResponse | null;
  isLoading: boolean;
  autoSpeak: boolean;
  onToggleAutoSpeak: () => void;
  onSendMessage: (text: string, forceAssessment?: boolean) => void;
  onViewResult: () => void;
}

export const TriageChatScreen: React.FC<TriageChatScreenProps> = ({
  language,
  messages,
  triage,
  isLoading,
  autoSpeak,
  onToggleAutoSpeak,
  onSendMessage,
  onViewResult,
}) => {
  const langOpt = findLanguageOption(language);
  const [draft, setDraft] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [speakingIdx, setSpeakingIdx] = useState<number | null>(null);
  const [stopFn, setStopFn] = useState<(() => void) | null>(null);
  const lastAutoSpokenCount = useRef<number>(0);

  useEffect(() => {
    if (!autoSpeak || messages.length === 0) return;
    if (messages.length <= lastAutoSpokenCount.current) return;
    const lastIdx = messages.length - 1;
    const lastMsg = messages[lastIdx];
    if (lastMsg.role === 'assistant') {
      lastAutoSpokenCount.current = messages.length;
      setSpeakingIdx(lastIdx);
      speakAloud(lastMsg.text, langOpt.speechLocale, () => setSpeakingIdx(null));
    }
  }, [autoSpeak, messages, langOpt.speechLocale]);

  const handleToggleVoice = () => {
    if (isListening && stopFn) {
      stopFn();
      setIsListening(false);
      return;
    }

    setIsListening(true);
    const stop = startVoiceCapture({
      locale: langOpt.speechLocale,
      onInterim: (txt) => setDraft(txt),
      onFinal: (txt) => {
        setDraft('');
        setIsListening(false);
        onSendMessage(txt);
      },
      onError: () => setIsListening(false),
      onEnd: () => setIsListening(false),
    });
    setStopFn(() => stop);
  };

  const handleSpeak = (text: string, idx: number) => {
    if (speakingIdx === idx) {
      stopSpeaking();
      setSpeakingIdx(null);
      return;
    }
    setSpeakingIdx(idx);
    speakAloud(text, langOpt.speechLocale, () => setSpeakingIdx(null));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = draft.trim();
    if (!cleaned || isLoading) return;
    setDraft('');
    onSendMessage(cleaned);
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 grid grid-cols-1 lg:grid-cols-12 gap-5">
      {/* Main Conversation Column */}
      <section className="lg:col-span-8 clinic-card flex flex-col overflow-hidden min-h-[540px]">
        {/* Header with Auto-Speak Toggle */}
        <div className="px-4 sm:px-5 py-3.5 bg-[#059669] text-white flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                isListening ? 'bg-[#fecaca] animate-ping' : 'bg-[#a7f3d0]'
              }`}
            />
            <div>
              <h2 className="text-sm sm:text-base font-semibold">
                {isListening ? 'Aarogya Mitra is listening...' : 'Aarogya Mitra Safety Consult'}
              </h2>
              <p className="text-[11px] text-[#d1fae5]">
                Tap {langOpt.suneinLabel} beside any message to listen ({langOpt.speechLocale})
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onToggleAutoSpeak}
              aria-pressed={autoSpeak}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                autoSpeak
                  ? 'bg-white text-[#059669]'
                  : 'bg-[#047857] text-[#ecfdf5] border border-[#34d399]/50'
              }`}
            >
              {autoSpeak ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
              <span>Auto-Speak: {autoSpeak ? 'ON' : 'OFF'}</span>
            </button>
          </div>
        </div>

        {/* Chat Stream */}
        <div className="flex-1 p-4 sm:p-5 space-y-4 overflow-y-auto bg-[#fbfdfb]">
          {messages.map((msg, idx) => {
            const isUser = msg.role === 'user';
            const isSpeakingThis = speakingIdx === idx;

            return (
              <motion.div
                key={`${msg.timestampIso}-${idx}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${isUser ? 'justify-end' : 'justify-start items-start gap-2'}`}
              >
                {!isUser && (
                  <span className="w-7 h-7 rounded-full bg-[#d1fae5] text-[#059669] flex items-center justify-center shrink-0 mt-1">
                    <Leaf className="w-3.5 h-3.5" />
                  </span>
                )}

                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'bg-[#059669] text-white rounded-br-sm shadow-xs'
                      : 'bg-white border border-[#dce5df] text-[#0F172A] rounded-bl-sm shadow-xs'
                  }`}
                >
                  <p className="whitespace-pre-wrap">{msg.text}</p>
                  {!isUser && (
                    <div className="mt-2 pt-2 border-t border-[#edf2ee] flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleSpeak(msg.text, idx)}
                        aria-label="Read AI message aloud"
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                          isSpeakingThis
                            ? 'bg-[#059669] text-white border-[#059669]'
                            : 'bg-[#f3f7f5] text-[#059669] border-[#dce5df] hover:bg-[#d1fae5]'
                        }`}
                      >
                        {isSpeakingThis ? (
                          <VolumeX className="w-3.5 h-3.5" />
                        ) : (
                          <Volume2 className="w-3.5 h-3.5" />
                        )}
                        <span>{isSpeakingThis ? 'Stop' : langOpt.suneinLabel}</span>
                      </button>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}

          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-white border border-[#dce5df] rounded-2xl px-4 py-2.5 text-xs text-[#52635e]">
                Running red-flag & clinical safety check...
              </div>
            </div>
          )}

          {/* Clarifying Questions Card */}
          {triage?.phase === 'clarifying' && triage.clarifyingQuestions.length > 0 && (
            <div className="rounded-2xl border border-[#a7f3d0] bg-[#ecfdf5] p-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs sm:text-sm font-semibold text-[#065f46]">
                  {language === 'hi'
                    ? 'गलत अंदाज़े से बचने के लिए त्वरित सवाल (टैप करें):'
                    : 'Tap answers below so we do not guess wrongly:'}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    onSendMessage('Please show triage steps based on current symptoms', true)
                  }
                  className="text-xs font-semibold text-[#059669] underline hover:no-underline cursor-pointer"
                >
                  Skip to result
                </button>
              </div>

              <div className="space-y-3">
                {triage.clarifyingQuestions.map((q) => (
                  <div
                    key={q.id}
                    className="bg-white rounded-xl border border-[#dce5df] p-3 space-y-2"
                  >
                    <p className="text-xs sm:text-sm font-medium text-[#0F172A]">
                      {language === 'hi' ? q.questionHi : q.questionEn}
                    </p>
                    {language !== 'en' && language !== 'hi' && (
                      <p className="text-[11px] text-[#52635e]">{q.questionHi}</p>
                    )}
                    <div className="flex flex-wrap gap-2 pt-0.5">
                      {q.quickOptions.map((opt) => (
                        <button
                          key={opt.valueText}
                          type="button"
                          onClick={() => onSendMessage(opt.valueText)}
                          className="px-3 py-2 min-h-[40px] rounded-full text-xs font-medium bg-[#f4f8f6] hover:bg-[#059669] text-[#0F172A] hover:text-white border border-[#d2e2da] transition-colors cursor-pointer"
                        >
                          {language === 'hi' ? opt.labelHi : opt.labelEn}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Result Ready Blue Banner Button (Summary aur Tips Dekhein ->) */}
          {triage?.phase === 'result' && (
            <div className="rounded-2xl border border-[#93c5fd] bg-[#eff6ff] p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-sm font-medium text-[#1e3a8a]">
                <CheckCircle2 className="w-5 h-5 shrink-0 text-[#2563eb]" />
                <span>Safety check complete. Your triage summary is ready.</span>
              </div>
              <button
                type="button"
                onClick={onViewResult}
                className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[48px] rounded-xl bg-[#2563eb] hover:bg-[#1d4ed8] text-white text-xs sm:text-sm font-semibold transition-colors cursor-pointer"
              >
                <ClipboardList className="w-4 h-4" />
                <span>Summary aur Tips Dekhein</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        {/* Bottom Voice + Text Composer */}
        <form
          onSubmit={handleSubmit}
          className="p-3 sm:p-4 bg-white border-t border-[#dce5df] flex items-center gap-2.5"
        >
          <button
            type="button"
            onClick={handleToggleVoice}
            aria-label="Toggle microphone"
            className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
              isListening
                ? 'bg-[#DC2626] text-white'
                : 'bg-[#d1fae5] text-[#059669] hover:bg-[#a7f3d0]'
            }`}
          >
            {isListening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={
              language === 'hi'
                ? 'जवाब बोलें या लिखें (जैसे: 2 दिन से बुखार है, सांस ठीक है)...'
                : 'Add details or answer questions (e.g., 2 days fever, breathing normal)...'
            }
            className="flex-1 min-h-[48px] px-3 py-2.5 rounded-xl border border-[#dce5df] focus:border-[#059669] text-sm text-[#0F172A] focus:outline-none"
          />

          <button
            type="submit"
            disabled={!draft.trim() || isLoading}
            className="inline-flex items-center justify-center min-h-[48px] px-4 py-2.5 rounded-xl bg-[#059669] hover:bg-[#047857] disabled:bg-[#c5d4cd] text-white text-sm font-semibold transition-colors cursor-pointer"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </section>

      {/* Right Clinical Safety Watch Sidebar */}
      <aside className="lg:col-span-4 space-y-4">
        <div className="clinic-card p-4 sm:p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-[#0F172A]">
            <ShieldAlert className="w-4 h-4 text-[#059669]" />
            <span>Live Clinical Guardrail Watch</span>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex items-center justify-between py-1.5 border-b border-[#edf2ee]">
              <span className="text-[#52635e]">Detected Symptoms</span>
              <span className="font-mono-tech font-semibold text-[#0F172A]">
                {triage?.detectedSignals.length ?? 0}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5 border-b border-[#edf2ee]">
              <span className="text-[#52635e]">Duration Tracked</span>
              <span className="font-mono-tech font-semibold text-[#0F172A]">
                {triage?.durationDays !== null && triage?.durationDays !== undefined
                  ? `${triage.durationDays} day(s)`
                  : 'Pending'}
              </span>
            </div>
            <div className="flex items-center justify-between py-1.5">
              <span className="text-[#52635e]">Red-Flag Screen</span>
              <span
                className={`font-mono-tech font-semibold ${
                  triage && triage.redFlags.length > 0 ? 'text-[#DC2626]' : 'text-[#059669]'
                }`}
              >
                {triage && triage.redFlags.length > 0 ? 'TRIGGERED' : 'Clear so far'}
              </span>
            </div>
          </div>

          {triage && triage.detectedSignals.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {triage.detectedSignals.map((sig) => (
                <span
                  key={sig.id}
                  className="px-2.5 py-1 rounded-full bg-[#d1fae5] text-[#065f46] text-[11px] font-medium"
                >
                  {language === 'hi' ? sig.labelHi : sig.labelEn}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#dce5df] bg-white p-4 text-xs text-[#52635e] leading-relaxed">
          <p className="font-semibold text-[#0F172A] mb-1">Why ask follow-up questions?</p>
          Many illnesses (viral fever, malaria, dengue, typhoid, UTI) begin similarly. Asking 2–3 safety questions ensures dangerous signs are spotted first and reduces guesswork.
        </div>
      </aside>
    </main>
  );
};
