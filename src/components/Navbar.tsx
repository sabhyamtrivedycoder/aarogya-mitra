import React from 'react';
import { Monitor, RotateCcw, Settings2, ShieldCheck, Smartphone } from 'lucide-react';
import { LANGUAGE_OPTIONS } from '../../shared/regions';
import type { LanguageMode } from '../../shared/types';

export type ScreenStep = 'home' | 'triage' | 'result' | 'directory';

interface NavbarProps {
  activeScreen: ScreenStep;
  onSelectScreen: (screen: ScreenStep) => void;
  hasResult: boolean;
  hasConversation: boolean;
  language: LanguageMode;
  onChangeLanguage: (lang: LanguageMode) => void;
  backendOnline: boolean;
  mobileFrameMode: boolean;
  onToggleMobileFrame: () => void;
  onOpenSettings: () => void;
  onResetSession: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activeScreen,
  onSelectScreen,
  hasResult,
  hasConversation,
  language,
  onChangeLanguage,
  backendOnline,
  mobileFrameMode,
  onToggleMobileFrame,
  onOpenSettings,
  onResetSession,
}) => {
  return (
    <header className="sticky top-0 z-30 backdrop-blur-md bg-[#f6f8f5]/90 border-b border-[#dce5df]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2.5">
        {/* Custom Leaf + Plus + Pulse Logo */}
        <button
          type="button"
          onClick={() => onSelectScreen('home')}
          className="flex items-center gap-2.5 text-left group cursor-pointer shrink-0"
        >
          <span className="w-10 h-10 rounded-xl bg-[#059669] flex items-center justify-center shadow-sm group-hover:scale-[1.03] transition-transform">
            <svg viewBox="0 0 64 64" className="w-7 h-7" fill="none" aria-hidden="true">
              <path
                d="M16 44C16 28 27 17 44 17C44 34 33 45 17 45C16.5 45 16.2 44.6 16 44Z"
                fill="#34d399"
              />
              <path
                d="M30 24V38M23 31H37"
                stroke="#ffffff"
                strokeWidth="4.2"
                strokeLinecap="round"
              />
              <path
                d="M42 12C46.5 12.6 50 16.2 50.5 21M45 8C51 8.8 55.8 13.6 56.5 20"
                stroke="#d1fae5"
                strokeWidth="2.5"
                strokeLinecap="round"
              />
            </svg>
          </span>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-display text-lg sm:text-xl font-semibold text-[#0F172A] leading-none">
                Aarogya Mitra
              </span>
              {!mobileFrameMode && (
                <span
                  title={
                    backendOnline
                      ? 'Connected to clinical safety server + on-device fallback'
                      : 'Running safely offline with deterministic clinical guardrail'
                  }
                  className={`hidden lg:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-mono-tech border ${
                    backendOnline
                      ? 'bg-[#e6f3ee] text-[#059669] border-[#a7f3d0]'
                      : 'bg-[#fef6e7] text-[#D97706] border-[#fde68a]'
                  }`}
                >
                  <ShieldCheck className="w-3 h-3" />
                  {backendOnline ? 'Safety API Live' : 'Offline Safe'}
                </span>
              )}
            </div>
            <p className="text-[11px] text-[#52635e] hidden sm:block mt-0.5">
              Har Bhasha Mein Sahayata
            </p>
          </div>
        </button>

        {/* 4-Screen Progress Nav (hidden inside narrow mobile-frame mode on desktop) */}
        {!mobileFrameMode && (
          <nav className="hidden md:flex items-center bg-[#ffffff] border border-[#dce5df] rounded-full p-1 gap-1">
            <button
              type="button"
              onClick={() => onSelectScreen('home')}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                activeScreen === 'home'
                  ? 'bg-[#059669] text-white'
                  : 'text-[#52635e] hover:text-[#0F172A]'
              }`}
            >
              1. Home
            </button>
            <button
              type="button"
              disabled={!hasConversation && activeScreen !== 'triage'}
              onClick={() => onSelectScreen('triage')}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                activeScreen === 'triage'
                  ? 'bg-[#059669] text-white'
                  : hasConversation
                    ? 'text-[#52635e] hover:text-[#0F172A] cursor-pointer'
                    : 'text-[#a5b3ae] cursor-not-allowed'
              }`}
            >
              2. Chat
            </button>
            <button
              type="button"
              disabled={!hasResult}
              onClick={() => onSelectScreen('result')}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors ${
                activeScreen === 'result'
                  ? 'bg-[#059669] text-white'
                  : hasResult
                    ? 'text-[#52635e] hover:text-[#0F172A] cursor-pointer'
                    : 'text-[#a5b3ae] cursor-not-allowed'
              }`}
            >
              3. Summary
            </button>
            <button
              type="button"
              onClick={() => onSelectScreen('directory')}
              className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                activeScreen === 'directory'
                  ? 'bg-[#059669] text-white'
                  : 'text-[#52635e] hover:text-[#0F172A]'
              }`}
            >
              4. Directory & Plus
            </button>
          </nav>
        )}

        {/* Controls */}
        <div className="flex items-center gap-1.5">
          <select
            aria-label="Select interface and voice language"
            value={language}
            onChange={(e) => onChangeLanguage(e.target.value as LanguageMode)}
            className="px-2.5 py-1.5 rounded-full border border-[#dce5df] bg-white text-xs font-semibold text-[#0F172A] focus:outline-none focus:border-[#059669] cursor-pointer"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onToggleMobileFrame}
            title={mobileFrameMode ? 'Switch to Full Width View' : 'Switch to Mobile App Frame View'}
            className="hidden sm:inline-flex p-2 rounded-full border border-[#dce5df] bg-white text-[#52635e] hover:text-[#059669] hover:border-[#059669] transition-colors cursor-pointer"
          >
            {mobileFrameMode ? <Monitor className="w-4 h-4" /> : <Smartphone className="w-4 h-4" />}
          </button>

          {hasConversation && (
            <button
              type="button"
              onClick={onResetSession}
              title="Start a fresh consultation"
              className="p-2 rounded-full border border-[#dce5df] bg-white text-[#52635e] hover:text-[#059669] hover:border-[#059669] transition-colors cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSettings}
            title="AI Engine & Saved Triage Logs"
            className="p-2 rounded-full border border-[#dce5df] bg-white text-[#52635e] hover:text-[#059669] hover:border-[#059669] transition-colors cursor-pointer"
          >
            <Settings2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Compact Nav Strip for Mobile or Mobile-Frame Mode */}
      <div className={`${mobileFrameMode ? 'flex' : 'flex md:hidden'} px-3 pb-2.5 pt-1 items-center justify-around gap-1 border-t border-[#ebf0ed] bg-white/95 text-[11px]`}>
        <button
          type="button"
          onClick={() => onSelectScreen('home')}
          className={`px-2.5 py-1 rounded-full font-medium cursor-pointer ${
            activeScreen === 'home' ? 'bg-[#059669] text-white' : 'text-[#52635e]'
          }`}
        >
          1. Home
        </button>
        <button
          type="button"
          disabled={!hasConversation && activeScreen !== 'triage'}
          onClick={() => onSelectScreen('triage')}
          className={`px-2.5 py-1 rounded-full font-medium ${
            activeScreen === 'triage'
              ? 'bg-[#059669] text-white'
              : hasConversation
                ? 'text-[#52635e] cursor-pointer'
                : 'text-[#b4c0bc]'
          }`}
        >
          2. Chat
        </button>
        <button
          type="button"
          disabled={!hasResult}
          onClick={() => onSelectScreen('result')}
          className={`px-2.5 py-1 rounded-full font-medium ${
            activeScreen === 'result'
              ? 'bg-[#059669] text-white'
              : hasResult
                ? 'text-[#52635e] cursor-pointer'
                : 'text-[#b4c0bc]'
          }`}
        >
          3. Summary
        </button>
        <button
          type="button"
          onClick={() => onSelectScreen('directory')}
          className={`px-2.5 py-1 rounded-full font-medium cursor-pointer ${
            activeScreen === 'directory' ? 'bg-[#059669] text-white' : 'text-[#52635e]'
          }`}
        >
          4. Directory
        </button>
      </div>
    </header>
  );
};
