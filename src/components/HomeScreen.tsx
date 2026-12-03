import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Activity,
  AlertTriangle,
  Baby,
  Bone,
  Brain,
  Download,
  Droplets,
  Flame,
  HeartPulse,
  MapPin,
  Mic,
  MicOff,
  PhoneCall,
  Send,
  ShieldAlert,
  Smartphone,
  Stethoscope,
  UserCheck,
} from 'lucide-react';
import {
  CHRONIC_CONDITION_OPTIONS,
  COMMON_ALLERGY_OPTIONS,
  STATE_GREETINGS,
  findGreeting,
  findLanguageOption,
} from '../../shared/regions';
import type { AgeGroup, BodyAreaId, LanguageMode, PatientProfile } from '../../shared/types';
import { isVoiceInputSupported, startVoiceCapture } from '../services/voiceService';

interface HomeScreenProps {
  regionId: string;
  onChangeRegion: (id: string) => void;
  language: LanguageMode;
  patient: PatientProfile;
  onChangePatient: (next: PatientProfile) => void;
  onStartConsultation: (initialText: string, bodyArea?: BodyAreaId | null) => void;
  onOpenAuth: () => void;
}

const QUICK_BODY_CARDS: Array<{
  id: BodyAreaId;
  titleEn: string;
  titleHi: string;
  samplePrompt: string;
  icon: React.FC<{ className?: string }>;
}> = [
  {
    id: 'fever_general',
    titleEn: 'Fever & Chills',
    titleHi: 'बुखार, ठंड व बदन दर्द',
    samplePrompt: 'Mujhe bukhar aur thand lag rahi hai',
    icon: Flame,
  },
  {
    id: 'chest_breathing',
    titleEn: 'Cough & Breathing',
    titleHi: 'खांसी, गला या सांस जांच',
    samplePrompt: 'Mujhe khansi aur gala kharaash hai',
    icon: HeartPulse,
  },
  {
    id: 'stomach_digestion',
    titleEn: 'Stomach / Vomiting',
    titleHi: 'पेट दर्द, उल्टी या दस्त',
    samplePrompt: 'Mujhe pet dard aur loose motion hai',
    icon: Droplets,
  },
  {
    id: 'head_neuro',
    titleEn: 'Headache & Dizzy',
    titleHi: 'सिर दर्द या चक्कर',
    samplePrompt: 'Mujhe sir dard aur kamzori lag rahi hai',
    icon: Brain,
  },
  {
    id: 'skin_wound',
    titleEn: 'Wound / Rash / Bite',
    titleHi: 'चोट, खुजली या जानवर काटना',
    samplePrompt: 'Skin par daane aur khujli ho rahi hai',
    icon: Bone,
  },
  {
    id: 'urinary_maternal',
    titleEn: 'Urine / Maternal Care',
    titleHi: 'पेशाब में जलन या मातृ स्वास्थ्य',
    samplePrompt: 'Peshab mein jalan aur dard hai',
    icon: Baby,
  },
];

const AGE_GROUPS: Array<{ id: AgeGroup; label: string }> = [
  { id: 'infant_under_1', label: 'Infant <1 yr' },
  { id: 'child_1_12', label: 'Child 1-12' },
  { id: 'teen_13_17', label: 'Teen 13-17' },
  { id: 'adult', label: 'Adult 18-59' },
  { id: 'older_adult_60_plus', label: 'Senior 60+' },
];

export const HomeScreen: React.FC<HomeScreenProps> = ({
  regionId,
  onChangeRegion,
  language,
  patient,
  onChangePatient,
  onStartConsultation,
  onOpenAuth,
}) => {
  const [showRiskVault, setShowRiskVault] = useState(false);
  const greeting = findGreeting(regionId);
  const langOpt = findLanguageOption(language);
  const activeLocale = langOpt.speechLocale || greeting.speechLocale;
  const [inputText, setInputText] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [stopFn, setStopFn] = useState<(() => void) | null>(null);

  const handleToggleMic = () => {
    if (isListening && stopFn) {
      stopFn();
      setIsListening(false);
      return;
    }

    setVoiceError(null);
    setIsListening(true);
    const stop = startVoiceCapture({
      locale: activeLocale,
      onInterim: (txt) => setInputText(txt),
      onFinal: (txt) => {
        setInputText(txt);
        setIsListening(false);
        onStartConsultation(txt);
      },
      onError: (msg) => {
        setVoiceError(msg);
        setIsListening(false);
      },
      onEnd: () => {
        setIsListening(false);
      },
    });
    setStopFn(() => stop);
  };

  const handleSubmitForm = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputText.trim();
    if (!cleaned) return;
    onStartConsultation(cleaned);
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
      {/* Top Emergency Quick Strip */}
      <div className="rounded-2xl border border-[#f0c7c7] bg-[#fff5f5] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#8a1c1c]">
          <ShieldAlert className="w-4 h-4 shrink-0 text-[#c62828]" />
          <span>
            {language === 'hi'
              ? 'यदि सीने में दर्द, सांस न आना, बेहोशी या बहुत खून बह रहा हो तो सीधे 108 पर कॉल करें।'
              : 'Severe chest pain, breathing distress, seizures, or heavy bleeding? Call 108 immediately.'}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <a
            href="tel:108"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#c62828] hover:bg-[#a61d1d] text-white text-xs font-semibold transition-colors"
          >
            <PhoneCall className="w-3.5 h-3.5" />
            Call 108
          </a>
          <a
            href="tel:104"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#dca4a4] bg-white text-[#8a1c1c] text-xs font-semibold hover:bg-[#ffebeb] transition-colors"
          >
            ASHA / 104
          </a>
        </div>
      </div>

      {/* Screen 1: Hero Greeting Card with India Silhouette Accent */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45 }}
        className="clinic-card relative overflow-hidden p-6 sm:p-8"
      >
        {/* Subtle Decorative Botanical & India Map Motif */}
        <svg
          viewBox="0 0 220 240"
          aria-hidden="true"
          className="pointer-events-none hidden md:block absolute right-6 top-6 w-48 h-52 opacity-[0.07] text-[#0f5c4d]"
        >
          <path
            d="M110 10 L132 24 L145 48 L128 62 L152 82 L182 78 L206 96 L186 116 L160 112 L152 142 L132 178 L112 226 L94 198 L82 160 L54 134 L34 114 L48 92 L24 76 L58 62 L74 36 Z"
            fill="currentColor"
          />
        </svg>

        <div className="relative z-10 max-w-3xl space-y-6">
          {/* State Localization Selector */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#e6f3ee] text-[#0f5c4d] text-xs font-medium border border-[#b7dccd]">
              <MapPin className="w-3.5 h-3.5" />
              <span>State / Regional Greeting:</span>
              <select
                aria-label="Select your state or regional greeting"
                value={regionId}
                onChange={(e) => onChangeRegion(e.target.value)}
                className="bg-transparent font-semibold text-[#0f5c4d] focus:outline-none cursor-pointer"
              >
                {STATE_GREETINGS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.state} — {item.greetingRoman}
                  </option>
                ))}
              </select>
            </div>

            <span className="font-mono-tech text-[11px] text-[#52635e]">
              {greeting.language}
            </span>
          </div>

          {/* Big Warm Greeting */}
          <div>
            <p className="font-display text-3xl sm:text-5xl font-semibold text-[#059669] tracking-tight">
              {greeting.greetingLocal}
            </p>
            <p className="mt-2.5 text-sm sm:text-base font-medium text-[#0F172A]">
              {langOpt.localizedGreeting}
            </p>
            <p className="mt-1.5 text-sm text-[#41534e] leading-relaxed">
              {language === 'en' ? greeting.subtitleEn : greeting.subtitleHi}
            </p>
          </div>

          {/* Safety Context Bar: Age & Pregnancy Toggle (Critical to avoid misdiagnosis) */}
          <div className="rounded-2xl bg-[#f7faf8] border border-[#dce5df] p-3.5 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#15221f]">
              <UserCheck className="w-4 h-4 text-[#0f5c4d]" />
              <span>
                {language === 'hi'
                  ? 'सही जांच के लिए मरीज की उम्र चुनें:'
                  : 'Patient safety context (prevents mis-triage):'}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {AGE_GROUPS.map((ag) => (
                <button
                  key={ag.id}
                  type="button"
                  onClick={() => onChangePatient({ ...patient, ageGroup: ag.id })}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                    patient.ageGroup === ag.id
                      ? 'bg-[#0f5c4d] text-white border-[#0f5c4d]'
                      : 'bg-white text-[#41534e] border-[#dce5df] hover:border-[#0f5c4d]'
                  }`}
                >
                  {ag.label}
                </button>
              ))}

              <button
                type="button"
                onClick={() =>
                  onChangePatient({ ...patient, isPregnant: !patient.isPregnant })
                }
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                  patient.isPregnant
                    ? 'bg-[#9b2c5a] text-white border-[#9b2c5a]'
                    : 'bg-white text-[#41534e] border-[#dce5df] hover:border-[#9b2c5a]'
                }`}
              >
                {patient.isPregnant ? 'Pregnant: Yes (High Care)' : 'Pregnant?'}
              </button>

              <button
                type="button"
                onClick={() => setShowRiskVault((prev) => !prev)}
                className="px-3 py-1.5 rounded-full text-xs font-semibold border border-[#b7dccd] bg-[#ecfdf5] text-[#059669] cursor-pointer"
              >
                {showRiskVault
                  ? 'Hide Conditions & Allergies'
                  : `Conditions / Allergies (${patient.chronicConditions.length + (patient.allergies?.length ?? 0)})`}
              </button>

              <button
                type="button"
                onClick={onOpenAuth}
                className="px-3 py-1.5 rounded-full text-xs font-semibold border border-[#dce5df] bg-white text-[#0F172A] hover:border-[#059669] cursor-pointer"
              >
                Google / Apple / Phone Vault
              </button>
            </div>

            {showRiskVault && (
              <div className="pt-2 border-t border-[#e5ede8] space-y-2.5">
                <div>
                  <p className="text-[11px] font-semibold text-[#52635e] mb-1">
                    Existing Conditions (escalates safety checks automatically):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {CHRONIC_CONDITION_OPTIONS.map((cond) => {
                      const active = patient.chronicConditions.includes(cond);
                      return (
                        <button
                          key={cond}
                          type="button"
                          onClick={() => {
                            const next = active
                              ? patient.chronicConditions.filter((c) => c !== cond)
                              : [...patient.chronicConditions, cond];
                            onChangePatient({ ...patient, chronicConditions: next });
                          }}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${
                            active
                              ? 'bg-[#0F172A] text-white border-[#0F172A]'
                              : 'bg-white text-[#41534e] border-[#dce5df]'
                          }`}
                        >
                          {cond}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <p className="text-[11px] font-semibold text-[#52635e] mb-1">
                    Known Drug / Food Allergies:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {COMMON_ALLERGY_OPTIONS.map((allergy) => {
                      const currentAllergies = patient.allergies ?? [];
                      const active = currentAllergies.includes(allergy);
                      return (
                        <button
                          key={allergy}
                          type="button"
                          onClick={() => {
                            const next = active
                              ? currentAllergies.filter((a) => a !== allergy)
                              : [...currentAllergies, allergy];
                            onChangePatient({ ...patient, allergies: next });
                          }}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-medium border cursor-pointer ${
                            active
                              ? 'bg-[#DC2626] text-white border-[#DC2626]'
                              : 'bg-white text-[#41534e] border-[#dce5df]'
                          }`}
                        >
                          {allergy}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Big Microphone (128px) & Text Entry Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-5 pt-1">
            <div className="relative flex flex-col items-center self-center sm:self-auto">
              {isListening && (
                <span className="mic-pulse-ring absolute inset-0 rounded-full bg-[#DC2626]/30" />
              )}
              <button
                type="button"
                onClick={handleToggleMic}
                aria-label="Speak your symptoms"
                className={`relative z-10 w-32 h-32 rounded-full flex flex-col items-center justify-center shadow-lg transition-transform active:scale-95 cursor-pointer ${
                  isListening
                    ? 'bg-[#DC2626] text-white'
                    : 'bg-[#059669] hover:bg-[#047857] text-white'
                }`}
              >
                {isListening ? <MicOff className="w-9 h-9" /> : <Mic className="w-9 h-9" />}
                <span className="text-xs font-semibold mt-1.5 uppercase tracking-wide">
                  {isListening ? 'Listening' : 'Tap to Speak'}
                </span>
              </button>
            </div>

            <form onSubmit={handleSubmitForm} className="flex-1 space-y-2">
              <div className="flex items-center gap-2 rounded-2xl border-2 border-[#c8d8cf] focus-within:border-[#0f5c4d] bg-white p-2 shadow-xs">
                <input
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={
                    language === 'en'
                      ? 'Type or speak symptoms (e.g., fever with chills for 2 days)...'
                      : 'बीमारी बताएं (जैसे: कल रात से तेज बुखार और ठंड लग रही है)...'
                  }
                  className="flex-1 px-2.5 py-2 text-sm sm:text-base text-[#15221f] placeholder-[#7e8f8a] bg-transparent focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={!inputText.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#0f5c4d] hover:bg-[#0b4a3e] disabled:bg-[#c5d4cd] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  <span>Check</span>
                  <Send className="w-4 h-4" />
                </button>
              </div>
              <div className="flex items-center justify-between text-xs text-[#52635e] px-1">
                <span>
                  {isListening
                    ? `Listening in ${greeting.speechLocale}... speak clearly`
                    : isVoiceInputSupported()
                      ? 'Bimari batane ke liye mic dabayen ya likhen'
                      : 'Voice mic unavailable in this browser — type or tap symptom cards below'}
                </span>
              </div>
              {voiceError && (
                <p className="text-xs text-[#b85d19] bg-[#fff8ee] border border-[#f1d5a8] rounded-lg px-3 py-1.5">
                  {voiceError}
                </p>
              )}
            </form>
          </div>
        </div>
      </motion.section>

      {/* Quick Symptom / Body-Area Tap Grid */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Stethoscope className="w-4 h-4 text-[#0f5c4d]" />
            <h2 className="font-display text-xl text-[#15221f]">
              {language === 'hi'
                ? 'या नीचे दिए लक्षणों पर टैप करें'
                : 'Or tap a common symptom area to begin'}
            </h2>
          </div>
          <span className="text-xs text-[#52635e] hidden sm:inline">
            Includes multi-question safety screening
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {QUICK_BODY_CARDS.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onStartConsultation(card.samplePrompt, card.id)}
                className="clinic-card p-4 text-left hover:border-[#0f5c4d] hover:bg-[#fbfdfb] transition-all group cursor-pointer flex items-start gap-3.5"
              >
                <span className="w-11 h-11 rounded-xl bg-[#e6f3ee] text-[#0f5c4d] flex items-center justify-center shrink-0 group-hover:bg-[#0f5c4d] group-hover:text-white transition-colors">
                  <Icon className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="font-semibold text-sm sm:text-base text-[#15221f]">
                    {card.titleEn}
                  </h3>
                  <p className="text-xs text-[#52635e] mt-0.5">{card.titleHi}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Safety Pledge & Android App Download */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-4">
        <div className="md:col-span-8 rounded-2xl border border-[#dce5df] bg-white p-4 sm:p-5 flex items-start gap-3">
          <span className="w-9 h-9 rounded-xl bg-[#fef6e7] text-[#b85d19] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </span>
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-[#15221f] flex items-center gap-2">
              Zero-Misdiagnosis Safety Principle
              <Activity className="w-3.5 h-3.5 text-[#0f5c4d]" />
            </h3>
            <p className="text-xs text-[#52635e] leading-relaxed">
              Aarogya Mitra asks clarifying follow-up questions first, checks deterministic red-flag danger signs before any suggestion, shows which blood or clinic test is needed to confirm, and never guesses a prescription.
            </p>
          </div>
        </div>

        <div className="md:col-span-4 rounded-2xl border border-[#b7dccd] bg-[#ecfdf5] p-4 sm:p-5 flex flex-col justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-[#059669] text-white flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4" />
            </span>
            <div>
              <h3 className="text-sm font-semibold text-[#0F172A]">Android App (APK)</h3>
              <p className="text-xs text-[#394a45] mt-0.5">
                Offline-ready rural triage & voice app for Android phones.
              </p>
            </div>
          </div>
          <a
            href="./downloads/aarogya-mitra.apk"
            download="AarogyaMitra.apk"
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-xs font-semibold transition-colors"
          >
            <Download className="w-4 h-4" />
            <span>Download Android APK</span>
          </a>
        </div>
      </section>
    </main>
  );
};
