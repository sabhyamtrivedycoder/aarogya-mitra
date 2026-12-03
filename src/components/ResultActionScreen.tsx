import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowLeft,
  Ban,
  Building2,
  Check,
  ClipboardCopy,
  ExternalLink,
  HeartHandshake,
  Hospital,
  MapPin,
  Navigation,
  PhoneCall,
  ShieldAlert,
  Stethoscope,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { CARE_CENTER_DIRECTORY, NATIONAL_HELPLINES, findLanguageOption } from '../../shared/regions';
import type { LanguageMode, TriageLevel, TriageResponse } from '../../shared/types';
import { buildGoogleMapsSearchUrl } from '../services/mapsService';
import { speakAloud, stopSpeaking } from '../services/voiceService';

interface ResultActionScreenProps {
  language: LanguageMode;
  triage: TriageResponse;
  onBackToChat: () => void;
  onStartNew: () => void;
  onOpenMapsDirectory: () => void;
}

const URGENCY_THEME: Record<
  TriageLevel,
  {
    badge: string;
    titleEn: string;
    titleHi: string;
    cardBg: string;
    cardBorder: string;
    textAccent: string;
  }
> = {
  emergency: {
    badge: 'RED ALERT — IMMEDIATE 108 / HOSPITAL',
    titleEn: 'Immediate Emergency Evaluation Required',
    titleHi: 'तत्काल आपातकालीन अस्पताल सहायता जरूरी',
    cardBg: 'bg-[#fff2f2]',
    cardBorder: 'border-[#e58989]',
    textAccent: 'text-[#b71c1c]',
  },
  urgent_clinic: {
    badge: 'URGENT — VISIT CLINIC / CHC TODAY',
    titleEn: 'Same-Day Medical Officer / CHC Visit Advised',
    titleHi: 'आज ही नजदीकी CHC या डॉक्टर को दिखाएं',
    cardBg: 'bg-[#fff8ec]',
    cardBorder: 'border-[#ecc383]',
    textAccent: 'text-[#9a500f]',
  },
  primary_care_24h: {
    badge: 'PHC / ASHA CHECK WITHIN 24 HOURS',
    titleEn: 'Visit Ayushman Arogya Mandir (PHC) for Check & Tests',
    titleHi: '24 घंटे के भीतर PHC / आशा दीदी से जांच कराएं',
    cardBg: 'bg-[#eef8f4]',
    cardBorder: 'border-[#9ed0be]',
    textAccent: 'text-[#0f5c4d]',
  },
  self_care_monitor: {
    badge: 'ROUTINE MONITOR & SAFE COMFORT CARE',
    titleEn: 'No Danger Signs Detected — Monitor & Support Safely',
    titleHi: 'अभी कोई खतरे का संकेत नहीं — सुरक्षित देखभाल व निगरानी',
    cardBg: 'bg-[#f1f8f5]',
    cardBorder: 'border-[#b9dccf]',
    textAccent: 'text-[#0f5c4d]',
  },
  collecting: {
    badge: 'COLLECTING INFO',
    titleEn: 'Symptom Assessment in Progress',
    titleHi: 'लक्षणों की जानकारी ली जा रही है',
    cardBg: 'bg-white',
    cardBorder: 'border-[#dce5df]',
    textAccent: 'text-[#0f5c4d]',
  },
};

export const ResultActionScreen: React.FC<ResultActionScreenProps> = ({
  language,
  triage,
  onBackToChat,
  onStartNew,
  onOpenMapsDirectory,
}) => {
  const langOpt = findLanguageOption(language);
  const theme = URGENCY_THEME[triage.triageLevel];
  const [activeTab, setActiveTab] = useState<'care' | 'asha'>(
    triage.triageLevel === 'emergency' ? 'asha' : 'care',
  );
  const [copiedHandoff, setCopiedHandoff] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);

  const primaryReply = language === 'hi' ? triage.assistantReplyHi : triage.assistantReplyEn;

  const handleSpeakSummary = () => {
    if (isSpeaking) {
      stopSpeaking();
      setIsSpeaking(false);
      return;
    }
    setIsSpeaking(true);
    speakAloud(
      `${theme.titleEn}. ${primaryReply}`,
      langOpt.speechLocale,
      () => setIsSpeaking(false),
    );
  };

  const handleCopyHandoff = async () => {
    try {
      await navigator.clipboard.writeText(triage.handoffSummary.plainTextSummary);
      setCopiedHandoff(true);
      setTimeout(() => setCopiedHandoff(false), 2200);
    } catch {
      // Clipboard blocked in non-HTTPS contexts
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Top Action Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackToChat}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border border-[#dce5df] bg-white text-xs sm:text-sm font-medium text-[#15221f] hover:border-[#0f5c4d] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Consult
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSpeakSummary}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs sm:text-sm font-medium transition-colors cursor-pointer ${
              isSpeaking
                ? 'bg-[#0f5c4d] text-white border-[#0f5c4d]'
                : 'bg-white text-[#0f5c4d] border-[#b7dccd] hover:bg-[#e6f3ee]'
            }`}
          >
            {isSpeaking ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>{isSpeaking ? 'Stop Audio' : 'Poori Summary Sunein'}</span>
          </button>

          <button
            type="button"
            onClick={onStartNew}
            className="px-3.5 py-2 rounded-full bg-[#0f5c4d] hover:bg-[#0b4a3e] text-white text-xs sm:text-sm font-medium transition-colors cursor-pointer"
          >
            New Check
          </button>
        </div>
      </div>

      {/* Urgency Hero Card */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className={`rounded-3xl border-2 p-6 sm:p-7 space-y-4 ${theme.cardBg} ${theme.cardBorder}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono-tech font-semibold bg-white/80 border border-current ${theme.textAccent}`}
          >
            <ShieldAlert className="w-3.5 h-3.5" />
            {theme.badge}
          </span>
          <span className="font-mono-tech text-[11px] text-[#52635e]">
            Engine: {triage.aiProviderUsed}
          </span>
        </div>

        <div>
          <h1 className={`font-display text-2xl sm:text-3xl font-semibold ${theme.textAccent}`}>
            {language === 'hi' ? theme.titleHi : theme.titleEn}
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#1d2b27] leading-relaxed">
            {primaryReply}
          </p>
          {language === 'hinglish' && (
            <p className="mt-1 text-xs sm:text-sm text-[#4a5c57]">{triage.assistantReplyHi}</p>
          )}
        </div>

        {/* Immediate 108 / 104 Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a
            href="tel:108"
            className={`inline-flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-semibold shadow-sm transition-colors ${
              triage.triageLevel === 'emergency'
                ? 'bg-[#c62828] hover:bg-[#a61d1d] text-white'
                : 'bg-[#15221f] hover:bg-[#2a3b37] text-white'
            }`}
          >
            <PhoneCall className="w-4 h-4" />
            <span>Call 108 Ambulance</span>
          </a>

          <a
            href="tel:104"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl border border-[#b7dccd] bg-white hover:bg-[#e6f3ee] text-[#0f5c4d] text-sm font-semibold transition-colors"
          >
            <HeartHandshake className="w-4 h-4" />
            <span>Call ASHA / 104 Health Line</span>
          </a>

          <button
            type="button"
            onClick={onOpenMapsDirectory}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl border border-[#b7dccd] bg-white hover:bg-[#e6f3ee] text-[#059669] text-sm font-semibold transition-colors cursor-pointer"
          >
            <MapPin className="w-4 h-4" />
            <span>Live Hospital Map</span>
          </button>

          <a
            href={buildGoogleMapsSearchUrl(
              triage.triageLevel === 'emergency'
                ? `nearest emergency hospital near ${triage.handoffSummary.regionLabel}`
                : `nearest PHC Ayushman Arogya Mandir hospital near ${triage.handoffSummary.regionLabel}`,
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-4 py-3 rounded-2xl border border-[#dce5df] bg-white hover:border-[#059669] text-[#0F172A] text-sm font-semibold transition-colors"
          >
            <Navigation className="w-4 h-4 text-[#059669]" />
            <span>Google Maps Directions</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#52635e]" />
          </a>
        </div>

        {/* Red Flag Proof Box when triggered */}
        {triage.redFlags.length > 0 && (
          <div className="rounded-2xl bg-white border border-[#e58989] p-4 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-wide text-[#c62828]">
              Red-Flag Danger Signs Detected
            </p>
            {triage.redFlags.map((rf) => (
              <div key={rf.id} className="text-xs sm:text-sm text-[#15221f] border-t border-[#f6d6d6] pt-2 first:border-t-0 first:pt-0">
                <p className="font-semibold text-[#b71c1c]">
                  {language === 'hi' ? rf.titleHi : rf.titleEn}
                </p>
                <p className="mt-0.5 text-[#3e4f4a]">
                  {language === 'hi' ? rf.immediateActionHi : rf.immediateActionEn}
                </p>
              </div>
            ))}
          </div>
        )}

        {/* Prominent Mandatory Disclaimer */}
        <div className="rounded-2xl bg-white/90 border border-[#dce5df] p-3.5 flex items-start gap-2.5 text-xs text-[#41534e]">
          <AlertTriangle className="w-4 h-4 text-[#b85d19] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <p className="font-medium text-[#15221f]">{triage.safetyDisclaimerEn}</p>
            {language !== 'en' && <p>{triage.safetyDisclaimerHi}</p>}
          </div>
        </div>
      </motion.section>

      {/* Differential Clinical Considerations (Multi-Possibility + Confirming Tests) */}
      <section className="clinic-card p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Stethoscope className="w-5 h-5 text-[#0f5c4d]" />
          <h2 className="font-display text-xl sm:text-2xl text-[#15221f]">
            Possibilities a Doctor Will Evaluate (Not a Final Diagnosis)
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {triage.differentials.map((diff) => (
            <div
              key={diff.id}
              className="rounded-2xl border border-[#dce5df] bg-[#fbfdfb] p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-sm sm:text-base text-[#15221f]">
                    {diff.nameEn}
                  </h3>
                  <p className="text-xs text-[#52635e]">{diff.nameHi}</p>
                </div>
                <span className="shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-mono-tech bg-[#e6f3ee] text-[#0f5c4d] border border-[#b7dccd]">
                  {diff.confidenceBand}
                </span>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {diff.matchingCues.map((cue) => (
                  <span
                    key={cue}
                    className="px-2 py-0.5 rounded-md bg-white border border-[#dce5df] text-[11px] text-[#41534e]"
                  >
                    {cue}
                  </span>
                ))}
              </div>

              <div className="text-xs space-y-1 pt-1 border-t border-[#e8efea]">
                <p className="text-[#15221f]">
                  <span className="font-semibold text-[#0f5c4d]">Test / Exam Needed: </span>
                  {diff.requiredTestOrExam}
                </p>
                <p className="text-[#52635e]">{diff.whyNotDefinitive}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Two Action Tabs: Safe Comfort Care vs ASHA Handoff & Hospitals */}
      <section className="clinic-card overflow-hidden">
        <div className="flex border-b border-[#dce5df] bg-[#f7faf8]">
          <button
            type="button"
            onClick={() => setActiveTab('care')}
            className={`flex-1 px-4 py-3.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'care'
                ? 'bg-white text-[#0f5c4d] border-b-2 border-[#0f5c4d]'
                : 'text-[#52635e] hover:text-[#15221f]'
            }`}
          >
            Gharelu Upay & What NOT To Do
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('asha')}
            className={`flex-1 px-4 py-3.5 text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === 'asha'
                ? 'bg-white text-[#0f5c4d] border-b-2 border-[#0f5c4d]'
                : 'text-[#52635e] hover:text-[#15221f]'
            }`}
          >
            ASHA Handoff Note, 108 & Clinic Finder
          </button>
        </div>

        {activeTab === 'care' ? (
          <div className="p-5 sm:p-6 space-y-5">
            {triage.homeCareSteps.length > 0 ? (
              <div className="space-y-3">
                <h3 className="text-sm font-semibold text-[#0f5c4d]">
                  Safe Evidence-Based Supportive Care (While Arranging Clinic Check if Needed)
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                  {triage.homeCareSteps.map((step) => (
                    <div
                      key={step.id}
                      className="rounded-2xl border border-[#b7dccd] bg-[#f4faf7] p-4 space-y-1.5"
                    >
                      <h4 className="font-semibold text-sm text-[#15221f]">
                        {language === 'hi' ? step.titleHi : step.titleEn}
                      </h4>
                      <p className="text-xs sm:text-sm text-[#394a45] leading-relaxed">
                        {language === 'hi' ? step.detailHi : step.detailEn}
                      </p>
                      {language === 'hinglish' && (
                        <p className="text-xs text-[#52635e]">{step.detailHi}</p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-[#e58989] bg-[#fff5f5] p-4 text-sm text-[#9c1f1f]">
                Home remedies are hidden because red-flag emergency signs were detected. Proceed directly to hospital / 108 care.
              </div>
            )}

            {/* What NOT To Do */}
            <div className="rounded-2xl border border-[#f2c8c8] bg-[#fffaf9] p-4 space-y-2.5">
              <h3 className="text-sm font-semibold text-[#b71c1c] flex items-center gap-2">
                <Ban className="w-4 h-4" />
                <span>Important Precautions — What NOT To Do</span>
              </h3>
              <ul className="space-y-1.5 text-xs sm:text-sm text-[#3e4f4a]">
                {triage.avoidActions.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[#c62828] font-bold">-</span>
                    <span>{language === 'hi' ? item.hi : item.en}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* When to Return / Escalate Immediately */}
            <div className="rounded-2xl border border-[#dce5df] bg-[#f9fbfa] p-4 space-y-2">
              <h3 className="text-sm font-semibold text-[#15221f]">
                Return to Hospital Immediately If Any of These Occur:
              </h3>
              <ul className="space-y-1.5 text-xs sm:text-sm text-[#3e4f4a]">
                {triage.whenToEscalate.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="text-[#0f5c4d] font-bold">-</span>
                    <span>{language === 'hi' ? item.hi : item.en}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div className="p-5 sm:p-6 space-y-6">
            {/* Copyable Handoff Card for ASHA / CHO / Doctor */}
            <div className="rounded-2xl border border-[#dce5df] bg-[#f7faf8] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-[#15221f]">
                    Clinical Handoff Summary (Show or Send to ASHA Worker / Doctor)
                  </h3>
                  <p className="text-xs text-[#52635e]">
                    Keeps reported duration, signals, and red-flag screen structured cleanly.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleCopyHandoff}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0f5c4d] hover:bg-[#0b4a3e] text-white text-xs font-semibold transition-colors cursor-pointer"
                >
                  {copiedHandoff ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copied Note</span>
                    </>
                  ) : (
                    <>
                      <ClipboardCopy className="w-3.5 h-3.5" />
                      <span>Copy Summary</span>
                    </>
                  )}
                </button>
              </div>
              <pre className="p-3.5 rounded-xl bg-white border border-[#dce5df] text-xs font-mono-tech text-[#15221f] whitespace-pre-wrap overflow-x-auto">
                {triage.handoffSummary.plainTextSummary}
              </pre>
            </div>

            {/* National Helplines */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-[#15221f] flex items-center gap-2">
                <PhoneCall className="w-4 h-4 text-[#0f5c4d]" />
                <span>Verified Government Health & Emergency Helplines</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {NATIONAL_HELPLINES.map((line) => (
                  <a
                    key={line.number}
                    href={`tel:${line.number}`}
                    className="rounded-2xl border border-[#dce5df] hover:border-[#0f5c4d] bg-white p-3.5 flex items-start justify-between gap-3 transition-colors"
                  >
                    <div>
                      <p className="font-semibold text-sm text-[#15221f]">
                        {language === 'hi' ? line.titleHi : line.titleEn}
                      </p>
                      <p className="text-xs text-[#52635e] mt-1">
                        {language === 'hi' ? line.descriptionHi : line.descriptionEn}
                      </p>
                    </div>
                    <span className="shrink-0 px-2.5 py-1 rounded-full bg-[#e6f3ee] text-[#0f5c4d] font-mono-tech text-xs font-semibold">
                      {line.number}
                    </span>
                  </a>
                ))}
              </div>
            </div>

            {/* Clinic / Hospital Escalation Tiers */}
            <div className="space-y-2.5">
              <h3 className="text-sm font-semibold text-[#15221f] flex items-center gap-2">
                <Hospital className="w-4 h-4 text-[#0f5c4d]" />
                <span>Public Health Facility Guide (Jharkhand & National Tiers)</span>
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {CARE_CENTER_DIRECTORY.map((center) => (
                  <div
                    key={center.id}
                    className="rounded-2xl border border-[#dce5df] bg-white p-4 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="font-semibold text-sm text-[#15221f]">{center.name}</h4>
                        <p className="text-[11px] text-[#52635e] mt-0.5 flex items-center gap-1">
                          <Building2 className="w-3 h-3" />
                          {center.level} ({center.district}, {center.state})
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-[#41534e]">{center.notes}</p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {center.services.map((svc) => (
                        <span
                          key={svc}
                          className="px-2 py-0.5 rounded-md bg-[#f2f7f4] text-[#0f5c4d] text-[11px]"
                        >
                          {svc}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>
    </main>
  );
};
