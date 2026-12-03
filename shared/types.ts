export type LanguageMode = 'hinglish' | 'hi' | 'en' | 'bn' | 'mr' | 'ta' | 'te';

export interface LanguageOption {
  id: LanguageMode;
  label: string;
  speechLocale: string;
  localizedGreeting: string;
  suneinLabel: string;
}

export type AgeGroup =
  | 'infant_under_1'
  | 'child_1_12'
  | 'teen_13_17'
  | 'adult'
  | 'older_adult_60_plus'
  | 'unknown';

export type TriageLevel =
  | 'collecting'
  | 'emergency'
  | 'urgent_clinic'
  | 'primary_care_24h'
  | 'self_care_monitor';

export type BodyAreaId =
  | 'fever_general'
  | 'chest_breathing'
  | 'stomach_digestion'
  | 'head_neuro'
  | 'skin_wound'
  | 'urinary_maternal';

export type SymptomCategory =
  | 'fever'
  | 'respiratory'
  | 'gastro'
  | 'neuro'
  | 'cardiac'
  | 'urinary'
  | 'skin'
  | 'injury'
  | 'maternal'
  | 'ent_eye'
  | 'toxin';

export interface PatientProfile {
  ageGroup: AgeGroup;
  isPregnant: boolean;
  chronicConditions: string[];
  allergies?: string[];
  profileLabel?: string;
}

export type AuthProviderKind = 'google' | 'apple' | 'phone' | 'guest';

export interface AuthUser {
  id: string;
  provider: AuthProviderKind;
  displayName: string;
  contact: string;
  mode: 'preview' | 'oauth';
  signedInAtIso: string;
}

export interface FamilyMemberProfile {
  id: string;
  name: string;
  relation: string;
  ageGroup: AgeGroup;
  isPregnant: boolean;
  chronicConditions: string[];
  allergies: string[];
}

export interface StateGreeting {
  id: string;
  state: string;
  language: string;
  greetingLocal: string;
  greetingRoman: string;
  subtitleHi: string;
  subtitleEn: string;
  speechLocale: string;
}

export interface ChatTurnMessage {
  role: 'user' | 'assistant';
  text: string;
  timestampIso: string;
}

export interface SymptomSignal {
  id: string;
  labelEn: string;
  labelHi: string;
  category: SymptomCategory;
}

export interface RedFlagMatch {
  id: string;
  titleEn: string;
  titleHi: string;
  triggerEvidence: string;
  immediateActionEn: string;
  immediateActionHi: string;
}

export interface QuickOption {
  labelEn: string;
  labelHi: string;
  valueText: string;
}

export interface ClarifyingQuestion {
  id: string;
  questionEn: string;
  questionHi: string;
  quickOptions: QuickOption[];
}

export interface DifferentialPossibility {
  id: string;
  nameEn: string;
  nameHi: string;
  confidenceBand: 'More Consistent With' | 'Also Possible' | 'Must Rule Out';
  matchingCues: string[];
  requiredTestOrExam: string;
  whyNotDefinitive: string;
}

export interface HomeCareStep {
  id: string;
  titleEn: string;
  titleHi: string;
  detailEn: string;
  detailHi: string;
}

export interface HandoffSummary {
  generatedAtIso: string;
  regionLabel: string;
  ageGroup: AgeGroup;
  isPregnant: boolean;
  chronicConditions: string[];
  reportedSymptomsText: string;
  detectedSignals: string[];
  durationDays: number | null;
  redFlagsTriggered: string[];
  triageLevel: TriageLevel;
  plainTextSummary: string;
}

export interface LlmConfigInput {
  provider: 'none' | 'gemini' | 'openai' | 'ollama';
  apiKey?: string;
  model?: string;
  endpointUrl?: string;
}

export interface TriageRequest {
  sessionId?: string;
  regionId: string;
  language: LanguageMode;
  patient: PatientProfile;
  messages: ChatTurnMessage[];
  selectedBodyArea?: BodyAreaId | null;
  forceAssessment?: boolean;
  llmConfig?: LlmConfigInput;
}

export interface TriageResponse {
  sessionId: string;
  phase: 'clarifying' | 'result';
  triageLevel: TriageLevel;
  recommendedFacilityLevel:
    | 'collecting'
    | 'emergency_108'
    | 'chc_hospital_today'
    | 'phc_hwc_24h'
    | 'asha_home_monitor';
  assistantReplyEn: string;
  assistantReplyHi: string;
  clarifyingQuestions: ClarifyingQuestion[];
  detectedSignals: SymptomSignal[];
  durationDays: number | null;
  redFlags: RedFlagMatch[];
  differentials: DifferentialPossibility[];
  homeCareSteps: HomeCareStep[];
  avoidActions: Array<{ en: string; hi: string }>;
  whenToEscalate: Array<{ en: string; hi: string }>;
  safetyDisclaimerEn: string;
  safetyDisclaimerHi: string;
  handoffSummary: HandoffSummary;
  aiProviderUsed: string;
  safetyOverriddenByGuardrail: boolean;
}

export interface HelplineEntry {
  number: string;
  titleEn: string;
  titleHi: string;
  descriptionEn: string;
  descriptionHi: string;
  category: 'emergency' | 'asha' | 'mental_health' | 'women_child';
}

export interface CareCenterEntry {
  id: string;
  name: string;
  level: 'Medical College / District Hospital' | 'CHC / Referral Hospital' | 'Ayushman Arogya Mandir (HWC / PHC)';
  district: string;
  state: string;
  services: string[];
  notes: string;
}

export interface PartnerClinicEntry {
  id: string;
  city: string;
  state: string;
  name: string;
  type: string;
  address: string;
  services: string[];
  hours: string;
  phone: string;
  lat: number;
  lng: number;
}
