import { findGreeting } from './regions';
import type {
  ClarifyingQuestion,
  DifferentialPossibility,
  HandoffSummary,
  HomeCareStep,
  RedFlagMatch,
  SymptomSignal,
  TriageLevel,
  TriageRequest,
  TriageResponse,
} from './types';

export const SAFETY_DISCLAIMER_EN =
  'Medical Disclaimer: Aarogya Mitra is an AI triage & health navigation tool, not a doctor. It does not provide a medical diagnosis or prescribe medicines. Always confirm with an MBBS doctor, CHO, or ASHA worker, and call 108 / 112 immediately for emergencies.';

export const SAFETY_DISCLAIMER_HI =
  'चिकित्सीय अस्वीकरण: आरोग्य मित्र केवल प्रारंभिक स्वास्थ्य मार्गदर्शन और ट्रायज के लिए है, यह डॉक्टर का विकल्प नहीं है। यह किसी बीमारी की पक्की पुष्टि या दवा की पर्ची नहीं देता। किसी भी गंभीर लक्षण में तुरंत 108 / 112 पर कॉल करें या नजदीकी डॉक्टर से मिलें।';

const NEGATION_TOKENS = [
  'no ',
  'not ',
  'never ',
  'without ',
  'none',
  'nahi',
  'nhi',
  'na ',
  'नहीं',
  'नही',
  'बिना',
  'कोई नहीं',
];

function splitClauses(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[\n.!?;,|]+|\bbut\b|\band\b|\baur\b|और|लेकिन/u)
    .map((s) => s.trim())
    .filter(Boolean);
}

function clauseHasPositiveMatch(text: string, patterns: RegExp[]): string | null {
  const clauses = splitClauses(text);
  for (const clause of clauses) {
    for (const pat of patterns) {
      const m = clause.match(pat);
      if (!m || m.index === undefined) continue;
      const before = clause.slice(Math.max(0, m.index - 28), m.index);
      const after = clause.slice(m.index, Math.min(clause.length, m.index + m[0].length + 24));
      const isNegatedBefore = NEGATION_TOKENS.some((tok) => before.includes(tok));
      const isNegatedAfter = /(?:nahi|nhi|नहीं|नही|absent|normal|fine|thik|ठीक)\b/u.test(after);
      if (!isNegatedBefore && !isNegatedAfter) {
        return m[0];
      }
    }
  }
  return null;
}

export function extractDurationDays(text: string): number | null {
  const lower = text.toLowerCase();
  const numericDays = lower.match(/(\d+)\s*(?:day|days|din|दिन)/u);
  if (numericDays) return Number(numericDays[1]);

  const weeks = lower.match(/(\d+)\s*(?:week|weeks|hafta|hafte|सप्ताह|हफ्ता)/u);
  if (weeks) return Number(weeks[1]) * 7;

  if (/(3\+\s*days|more than 3|teen din se zyada|3 से अधिक दिन)/u.test(lower)) return 4;
  if (/(1-2\s*days|1 to 2 days|ek do din|1 से 2 दिन)/u.test(lower)) return 2;
  if (/(kal raat|kal se|since yesterday|yesterday|कल रात|कल से)/u.test(lower)) return 1;
  if (/(today|aaj subah|aaj se|few hours|subah se|आज)/u.test(lower)) return 0.5;
  return null;
}

interface RedFlagRule {
  id: string;
  titleEn: string;
  titleHi: string;
  patterns: RegExp[];
  immediateActionEn: string;
  immediateActionHi: string;
  requiresPregnancy?: boolean;
  requiresFever?: boolean;
}

const RED_FLAG_RULES: RedFlagRule[] = [
  {
    id: 'rf_self_harm',
    titleEn: 'Acute Mental Health / Self-Harm Crisis',
    titleHi: 'तत्काल मानसिक संकट सहायता',
    patterns: [
      /\b(suicide|kill myself|end my life|self[- ]harm|want to die)\b/u,
      /(खुद को नुकसान|मरने का मन|आत्महत्या)/u,
    ],
    immediateActionEn: 'Call Tele-MANAS at 14416 or emergency services at 112 right away and stay with a trusted adult or family member.',
    immediateActionHi: 'तुरंत टेली-मानस (14416) या 112 पर कॉल करें और परिवार के किसी भरोसेमंद सदस्य के पास रहें।',
  },
  {
    id: 'rf_chest_cardiac',
    titleEn: 'Severe Chest Pain or Cardiac Warning',
    titleHi: 'सीने में तेज दर्द या हृदय संबंधी चेतावनी',
    patterns: [
      /\b(chest pain|chest tightness|chest pressure|pain in (?:the )?chest|heart attack)\b/u,
      /\b(seene mein (?:\w+\s+)?dard|chhati mein (?:\w+\s+)?dard|sine me (?:\w+\s+)?dard)\b/u,
      /(सीने में (?:\S+\s+)?दर्द|छाती में (?:\S+\s+)?दर्द|सीने में भारीपन|दिल में दर्द)/u,
    ],
    immediateActionEn: 'Call 108 / 112 immediately. Have the person sit upright calmly and avoid walking or exertion.',
    immediateActionHi: 'तुरंत 108 / 112 पर कॉल करें। मरीज को शांत बैठाएं और बिल्कुल चलने या मेहनत न करने दें।',
  },
  {
    id: 'rf_breathing',
    titleEn: 'Difficulty Breathing or Respiratory Distress',
    titleHi: 'सांस लेने में गंभीर तकलीफ',
    patterns: [
      /\b(can't breathe|cannot breathe|trouble breathing|difficulty breathing|shortness of breath|gasping|blue lips)\b/u,
      /\b(saans lene mein dikkat|saans phool|sans ful|saans nahi aa)\b/u,
      /(सांस लेने में तकलीफ|सांस फूलना|सांस अटकना|दम घुटना)/u,
    ],
    immediateActionEn: 'Call 108 / 112 immediately. Keep the person sitting upright in fresh air and loosen tight clothing.',
    immediateActionHi: 'तुरंत 108 / 112 पर कॉल करें। मरीज को सीधी स्थिति में ताजी हवा में बैठाएं और कपड़े ढीले करें।',
  },
  {
    id: 'rf_neuro_seizure',
    titleEn: 'Unconsciousness, Seizures, or Stroke Warning',
    titleHi: 'बेहोशी, झटके (मिर्गी) या लकवा जैसे लक्षण',
    patterns: [
      /\b(unconscious|not waking|fainted|passed out|seizure|convulsion|fits|slurred speech|face droop|one[- ]sided weakness)\b/u,
      /\b(behosh|daura|jhatke|mirgi|muh tedha|lakwa)\b/u,
      /(बेहोश|बेहोशी|दौरे|झटके|मिर्गी|लकवा|जुबान लड़खड़ाना)/u,
    ],
    immediateActionEn: 'Call 108 / 112 immediately. Gently turn the person onto their left side if unconscious; do NOT force water or objects into the mouth.',
    immediateActionHi: 'तुरंत 108 / 112 पर कॉल करें। बेहोश होने पर व्यक्ति को करवट से लिटाएं; मुंह में पानी या कोई चीज न डालें।',
  },
  {
    id: 'rf_meningitis',
    titleEn: 'Fever with Stiff Neck or Severe Confusion',
    titleHi: 'तेज बुखार के साथ गर्दन में अकड़न या भ्रम',
    requiresFever: true,
    patterns: [
      /\b(stiff neck|neck stiffness|confused|confusion|delirious|disoriented|unable to wake)\b/u,
      /\b(gardan mein akad|gardan akdi|behki baatein|bhram)\b/u,
      /(गर्दन में अकड़न|गर्दन अकड़|दिमाग काम न करना|भ्रम|सुध न रहना)/u,
    ],
    immediateActionEn: 'Call 108 or go to the nearest District / Referral Hospital immediately for urgent neurological and infection evaluation.',
    immediateActionHi: 'तुरंत 108 पर कॉल करें या नजदीकी बड़े अस्पताल (CHC/सदर अस्पताल) ले जाएं।',
  },
  {
    id: 'rf_bleeding',
    titleEn: 'Heavy Bleeding or Blood in Vomit / Stool',
    titleHi: 'अधिक खून बहना या उल्टी / मल में खून',
    patterns: [
      /\b(heavy bleeding|uncontrolled bleeding|vomiting blood|coughing up blood|black tarry stool|blood in stool)\b/u,
      /\b(bahut khoon|khoon ki ulti|latrine mein khoon|ulti mein khoon)\b/u,
      /(बहुत खून|लगातार खून|खून की उल्टी|मल में खून|खांसी में खून)/u,
    ],
    immediateActionEn: 'Apply firm clean cloth pressure to external wounds and rush to emergency care (call 108 / 112).',
    immediateActionHi: 'बाहरी घाव पर साफ कपड़े से दबाब बनाएं और तुरंत 108 / नजदीकी इमरजेंसी अस्पताल जाएं।',
  },
  {
    id: 'rf_toxin_snake',
    titleEn: 'Snakebite, Poisoning, or Severe Burn',
    titleHi: 'सांप काटना, जहर या गंभीर जलन',
    patterns: [
      /\b(snakebite|snake bite|poison|swallowed chemical|pesticide|severe burn|electric shock)\b/u,
      /\b(saamp ne kata|saamp kata|zahar|jahar|bichhoo|severe jal)\b/u,
      /(सांप ने काटा|सांप काटना|जहर|कीटनाशक|गंभीर जलना)/u,
    ],
    immediateActionEn: 'Call 108 immediately. Keep the bitten limb completely still and lower than the heart. Do NOT cut, suck the wound, or tie a tight tourniquet.',
    immediateActionHi: 'तुरंत 108 पर कॉल करें। काटे हुए हिस्से को हिलाएं नहीं। घाव पर चीरा न लगाएं, मुंह से न चूसें और टाइट रस्सी न बांधें।',
  },
  {
    id: 'rf_anaphylaxis',
    titleEn: 'Severe Allergic Swelling (Lips / Throat / Face)',
    titleHi: 'गंभीर एलर्जी से चेहरे, होंठ या गले में सूजन',
    patterns: [
      /\b(swollen lips|swollen tongue|throat swelling|throat closing|anaphylaxis)\b/u,
      /\b(hoth sujan|gala band|jeebh suj)\b/u,
      /(होंठ सूज|गले में सूजन|जीभ सूज|सांस की नली बंद)/u,
    ],
    immediateActionEn: 'Call 108 / 112 immediately for emergency anaphylaxis treatment.',
    immediateActionHi: 'तुरंत 108 / 112 पर कॉल करें, यह गंभीर एलर्जी रिएक्शन हो सकता है।',
  },
  {
    id: 'rf_severe_dehydration',
    titleEn: 'Severe Dehydration or Unable to Keep Liquids Down',
    titleHi: 'गंभीर पानी की कमी या लगातार उल्टी से कुछ भी न टिकना',
    patterns: [
      /\b(no urine|unable to drink|can't keep fluids down|sunken eyes|severe dehydration|passing out from diarrhea)\b/u,
      /\b(peshab band|paani nahi pee|bahut kamzori aur behoshi|sunken eyes)\b/u,
      /(पेशाब बंद|पेशाब न आना|पानी न टिकना|आंखें धंसना|गंभीर डिहाइड्रेशन)/u,
    ],
    immediateActionEn: 'Visit the nearest CHC / hospital immediately for medical rehydration (IV fluids if unable to drink). Sip small spoons of ORS if awake.',
    immediateActionHi: 'तुरंत नजदीकी CHC या सदर अस्पताल जाएं। यदि व्यक्ति होश में है तो चम्मच से थोड़ा-थोड़ा ORS देते रहें।',
  },
  {
    id: 'rf_pregnancy_danger',
    titleEn: 'Pregnancy Danger Sign (Bleeding / Severe Pain / Vision Blur)',
    titleHi: 'गर्भावस्था में खतरे का लक्षण',
    requiresPregnancy: true,
    patterns: [
      /\b(bleeding|spotting|severe pain|severe headache|blurred vision|baby stopped moving|high bp|swelling)\b/u,
      /\b(khoon|tez dard|dhundhla|chakar|bachcha nahi hil)\b/u,
      /(खून|ब्लीडिंग|तेज दर्द|आंखों के सामने धुंधला|सूजन|बच्चा न हिलना)/u,
    ],
    immediateActionEn: 'Call 108 / 104 immediately and inform your ASHA didi for urgent obstetric evaluation.',
    immediateActionHi: 'तुरंत 108 / 104 पर कॉल करें और आशा दीदी को सूचित कर तुरंत अस्पताल जाएं।',
  },
];

interface SignalRule {
  signal: SymptomSignal;
  patterns: RegExp[];
}

const SIGNAL_RULES: SignalRule[] = [
  {
    signal: { id: 'fever', labelEn: 'Fever / High Temperature', labelHi: 'बुखार', category: 'fever' },
    patterns: [/\b(fever|high temp|temperature|pyrexia|bukhar|bukhaar|taap)\b/u, /(बुखार|ज्वर|बदन गर्म)/u],
  },
  {
    signal: { id: 'chills', labelEn: 'Chills / Rigors', labelHi: 'ठंड लगना / कंपकंपी', category: 'fever' },
    patterns: [/\b(chills|shivering|rigors|cold sweat|thand|kampkampi)\b/u, /(ठंड लग|कंपकंपी|थरथराहट)/u],
  },
  {
    signal: { id: 'body_ache', labelEn: 'Body / Joint Ache', labelHi: 'बदन या जोड़ों में दर्द', category: 'fever' },
    patterns: [/\b(body ache|body pain|joint pain|muscle pain|badan dard|jodon mein dard|harees)\b/u, /(बदन दर्द|शरीर में दर्द|जोड़ों में दर्द)/u],
  },
  {
    signal: { id: 'cough', labelEn: 'Cough / Throat Irritation', labelHi: 'खांसी / गले में खराश', category: 'respiratory' },
    patterns: [/\b(cough|sore throat|throat pain|khansi|khasi|kharaash|khans)\b/u, /(खांसी|ख़ांसी|कफ|गले में खराश|गला दर्द)/u],
  },
  {
    signal: { id: 'cold_runny', labelEn: 'Runny Nose / Cold', labelHi: 'जुकाम / बहती नाक', category: 'respiratory' },
    patterns: [/\b(runny nose|nasal|blocked nose|cold|sardi|jukam|zukam|naak behna)\b/u, /(जुकाम|सर्दी|नाक बहना|छींक)/u],
  },
  {
    signal: { id: 'stomach_pain', labelEn: 'Abdominal / Stomach Pain', labelHi: 'पेट में दर्द / ऐंठन', category: 'gastro' },
    patterns: [/\b(stomach pain|abdominal pain|belly pain|cramps|tummy|pet (?:mein\s+)?(?:\w+\s+)?dard|marod)\b/u, /(पेट (?:में\s+)?(?:\S+\s+)?दर्द|पेट मरोड़)/u],
  },
  {
    signal: { id: 'vomiting', labelEn: 'Nausea / Vomiting', labelHi: 'उल्टी / मतली', category: 'gastro' },
    patterns: [/\b(vomit|vomiting|nausea|throwing up|ulti|matli|ji machalna)\b/u, /(उल्टी|मतली|जी मिचलाना|उबकाई)/u],
  },
  {
    signal: { id: 'diarrhea', labelEn: 'Diarrhea / Loose Stools', labelHi: 'दस्त / पतला मल', category: 'gastro' },
    patterns: [/\b(diarrhea|diarrhoea|loose motion|loose stools|watery stool|dast|patla paikhana)\b/u, /(दस्त|पेचिश|लूज मोशन)/u],
  },
  {
    signal: { id: 'headache', labelEn: 'Headache', labelHi: 'सिर दर्द', category: 'neuro' },
    patterns: [/\b(headache|migraine|head pain|sir (?:mein\s+)?(?:\w+\s+)?dard|sar (?:mein\s+)?(?:\w+\s+)?dard|sirdard)\b/u, /(सिर (?:में\s+)?(?:\S+\s+)?दर्द|सर (?:में\s+)?(?:\S+\s+)?दर्द|सिरदर्द)/u],
  },
  {
    signal: { id: 'dizziness', labelEn: 'Dizziness / Weakness', labelHi: 'चक्कर या कमजोरी', category: 'neuro' },
    patterns: [/\b(dizzy|dizziness|vertigo|weakness|fatigue|chakkar|kamzori)\b/u, /(चक्कर|कमजोरी|थकान)/u],
  },
  {
    signal: { id: 'burning_urine', labelEn: 'Burning / Painful Urination', labelHi: 'पेशाब में जलन या दर्द', category: 'urinary' },
    patterns: [/\b(burning urine|painful urination|uti|urine pain|peshab (?:mein\s+)?(?:\w+\s+)?(?:jalan|dard))\b/u, /(पेशाब (?:में\s+)?(?:\S+\s+)?(?:जलन|दर्द))/u],
  },
  {
    signal: { id: 'rash_skin', labelEn: 'Skin Rash / Itching', labelHi: 'त्वचा पर दाने या खुजली', category: 'skin' },
    patterns: [/\b(rash|itching|itchy|hives|skin red|spots|khujli|daane|chad|chakatte)\b/u, /(दाने|खुजली|चकत्ते|लाल निशान)/u],
  },
  {
    signal: { id: 'wound_injury', labelEn: 'Cut / Wound / Sprain', labelHi: 'चोट / घाव / मोच', category: 'injury' },
    patterns: [/\b(wound|cut|injury|sprain|swelling|fall|chot|ghav|moch)\b/u, /(चोट|घाव|मोच|सूजन)/u],
  },
  {
    signal: { id: 'animal_bite', labelEn: 'Dog / Animal Bite', labelHi: 'कुत्ते या जानवर का काटना', category: 'toxin' },
    patterns: [/\b(dog bite|animal bite|monkey bite|cat scratch|kutta kata|kutte ne kata)\b/u, /(कुत्ते ने काटा|जानवर ने काटा)/u],
  },
  {
    signal: { id: 'eye_ear', labelEn: 'Eye Redness or Ear Pain', labelHi: 'आंख लाल होना या कान दर्द', category: 'ent_eye' },
    patterns: [/\b(red eye|eye pain|ear pain|earache|aankh laal|kaan dard)\b/u, /(आंख लाल|आंख में दर्द|कान दर्द)/u],
  },
];

export function detectSignals(text: string): SymptomSignal[] {
  const found: SymptomSignal[] = [];
  for (const rule of SIGNAL_RULES) {
    if (clauseHasPositiveMatch(text, rule.patterns)) {
      found.push(rule.signal);
    }
  }
  return found;
}

export function detectRedFlags(text: string, req: TriageRequest, signals: SymptomSignal[]): RedFlagMatch[] {
  const matches: RedFlagMatch[] = [];
  const hasFever = signals.some((s) => s.id === 'fever');
  const infantSignals =
    req.patient.ageGroup === 'infant_under_1' &&
    signals.some((s) => ['fever', 'vomiting', 'diarrhea', 'cough'].includes(s.id));

  for (const rule of RED_FLAG_RULES) {
    if (rule.requiresPregnancy && !req.patient.isPregnant) continue;
    if (rule.requiresFever && !hasFever) continue;
    const matchedPhrase = clauseHasPositiveMatch(text, rule.patterns);
    if (matchedPhrase) {
      matches.push({
        id: rule.id,
        titleEn: rule.titleEn,
        titleHi: rule.titleHi,
        triggerEvidence: matchedPhrase,
        immediateActionEn: rule.immediateActionEn,
        immediateActionHi: rule.immediateActionHi,
      });
    }
  }

  if (infantSignals && !matches.some((m) => m.id === 'rf_infant_fever')) {
    matches.push({
      id: 'rf_infant_fever',
      titleEn: 'Acute Symptoms in Infant (Under 1 Year)',
      titleHi: '1 वर्ष से छोटे शिशु में बीमारी के लक्षण',
      triggerEvidence: 'Infant age group with acute fever/gastro/respiratory signal',
      immediateActionEn: 'Infants can worsen rapidly. Have a pediatrician or PHC Medical Officer examine the baby today (or call 108 if drowsy/not feeding).',
      immediateActionHi: 'छोटे शिशुओं की स्थिति तेजी से बदल सकती है। आज ही नजदीकी डॉक्टर / PHC को दिखाएं (दूध न पीने या सुस्ती पर 108 बुलाएं)।',
    });
  }

  return matches;
}

function buildClarifyingQuestions(
  signals: SymptomSignal[],
  bodyArea: TriageRequest['selectedBodyArea'],
  durationDays: number | null,
): ClarifyingQuestion[] {
  const questions: ClarifyingQuestion[] = [];

  if (durationDays === null) {
    questions.push({
      id: 'q_duration',
      questionEn: 'How long have these symptoms been present?',
      questionHi: 'यह तकलीफ कितने दिनों या घंटों से है?',
      quickOptions: [
        { labelEn: 'Started today / few hours', labelHi: 'आज से / कुछ घंटों से', valueText: 'Symptoms started today' },
        { labelEn: '1 to 2 days', labelHi: '1 से 2 दिन से', valueText: 'Symptoms for 1-2 days' },
        { labelEn: '3 or more days', labelHi: '3 या अधिक दिनों से', valueText: 'Symptoms for 3+ days' },
      ],
    });
  }

  const hasFever = signals.some((s) => s.id === 'fever') || bodyArea === 'fever_general';
  const hasGastro = signals.some((s) => s.category === 'gastro') || bodyArea === 'stomach_digestion';
  const hasResp = signals.some((s) => s.category === 'respiratory') || bodyArea === 'chest_breathing';

  if (hasFever) {
    questions.push({
      id: 'q_fever_pattern',
      questionEn: 'Along with fever, do you notice chills/shivering, joint pain, rash, or painful urination?',
      questionHi: 'बुखार के साथ क्या ठंड लगकर कंपकंपी, जोड़ों में दर्द, शरीर पर दाने या पेशाब में जलन है?',
      quickOptions: [
        { labelEn: 'Chills & shivering', labelHi: 'ठंड व कंपकंपी है', valueText: 'Yes I have chills and shivering' },
        { labelEn: 'Severe body / joint pain', labelHi: 'तेज बदन/जोड़ों में दर्द', valueText: 'I have severe body ache and joint pain' },
        { labelEn: 'Only mild fever', labelHi: 'केवल हल्का बुखार', valueText: 'Only mild fever, no rash or severe ache' },
      ],
    });
  }

  if (hasGastro) {
    questions.push({
      id: 'q_hydration_check',
      questionEn: 'Are you able to drink water / ORS without vomiting, and how many loose stools per day?',
      questionHi: 'क्या आप बिना उल्टी किए पानी/ORS पी पा रहे हैं, और दिन में कितनी बार दस्त हुए?',
      quickOptions: [
        { labelEn: 'Can drink fluids normally', labelHi: 'पानी/ORS आसानी से पी रहे हैं', valueText: 'I can drink fluids normally without vomiting' },
        { labelEn: 'Cannot keep water down', labelHi: 'पानी भी उल्टी हो रहा है', valueText: 'Unable to keep fluids down, repeated vomiting' },
        { labelEn: '5+ watery stools today', labelHi: 'आज 5+ बार पानी जैसे दस्त', valueText: 'More than 5 watery stools today with weakness' },
      ],
    });
  }

  if (hasResp) {
    questions.push({
      id: 'q_resp_safety',
      questionEn: 'Please confirm: Is breathing normal at rest, with no chest pain or blood in cough?',
      questionHi: 'कृपया बताएं: क्या आराम करते समय सांस बिल्कुल सामान्य है और सीने में कोई दर्द नहीं है?',
      quickOptions: [
        { labelEn: 'Breathing normal, no chest pain', labelHi: 'सांस सामान्य है, सीने में दर्द नहीं', valueText: 'No breathing trouble and no chest pain' },
        { labelEn: 'Having shortness of breath', labelHi: 'सांस लेने में दिक्कत है', valueText: 'I have shortness of breath' },
      ],
    });
  }

  questions.push({
    id: 'q_redflag_guard',
    questionEn: 'Safety Check: Any chest pain, breathing trouble, confusion, stiff neck, or severe weakness?',
    questionHi: 'सुरक्षा जांच: क्या सीने में दर्द, सांस फूलना, भ्रम, गर्दन में अकड़न या अत्यधिक कमजोरी है?',
    quickOptions: [
      { labelEn: 'None of these danger signs', labelHi: 'इनमें से कोई खतरे का लक्षण नहीं', valueText: 'No chest pain, no breathing trouble, no confusion' },
      { labelEn: 'Yes, breathing or chest issue', labelHi: 'हां, सांस या सीने की समस्या है', valueText: 'Yes, difficulty breathing or chest pain' },
    ],
  });

  return questions.slice(0, 3);
}

function buildDifferentials(
  signals: SymptomSignal[],
  durationDays: number | null,
  req: TriageRequest,
  redFlags: RedFlagMatch[],
): {
  triageLevel: TriageLevel;
  facility: TriageResponse['recommendedFacilityLevel'];
  differentials: DifferentialPossibility[];
  homeCare: HomeCareStep[];
  avoidActions: Array<{ en: string; hi: string }>;
  whenToEscalate: Array<{ en: string; hi: string }>;
} {
  const ids = new Set(signals.map((s) => s.id));
  const has = (id: string) => ids.has(id);

  // 1. Emergency override path
  if (redFlags.length > 0) {
    return {
      triageLevel: 'emergency',
      facility: 'emergency_108',
      differentials: [
        {
          id: 'diff_redflag',
          nameEn: 'Potentially Serious / Time-Sensitive Medical Condition',
          nameHi: 'तत्काल चिकित्सीय जांच की आवश्यकता वाली गंभीर स्थिति',
          confidenceBand: 'Must Rule Out',
          matchingCues: redFlags.map((rf) => rf.titleEn),
          requiredTestOrExam: 'Immediate in-person physician evaluation, vitals (BP, SpO2), ECG/blood tests as needed at emergency hospital.',
          whyNotDefinitive: 'Red-flag symptoms require immediate physical examination and hospital diagnostics—never wait for app predictions.',
        },
      ],
      homeCare: [],
      avoidActions: [
        {
          en: 'Do NOT wait at home for home remedies to work when danger signs are present.',
          hi: 'खतरे के लक्षण होने पर घरेलू उपाय के भरोसे घर पर बिल्कुल न रुकें।',
        },
        {
          en: 'Do NOT drive yourself if experiencing chest pain, dizziness, or breathing distress—call 108 / 112.',
          hi: 'सीने में दर्द, चक्कर या सांस की तकलीफ में खुद गाड़ी न चलाएं—108 / 112 पर कॉल करें।',
        },
      ],
      whenToEscalate: redFlags.map((rf) => ({ en: rf.immediateActionEn, hi: rf.immediateActionHi })),
    };
  }

  const differentials: DifferentialPossibility[] = [];
  const homeCare: HomeCareStep[] = [];
  const avoidActions: Array<{ en: string; hi: string }> = [
    {
      en: 'Do NOT self-prescribe antibiotics or leftover steroid tablets without a doctor exam.',
      hi: 'बिना डॉक्टर की सलाह के अपने मन से एंटीबायोटिक या स्टेरॉयड दवाइयां न लें।',
    },
  ];
  const whenToEscalate: Array<{ en: string; hi: string }> = [
    {
      en: 'Seek urgent hospital care immediately if breathing becomes difficult, confusion/drowsiness starts, rash spreads rapidly, or fluids cannot stay down.',
      hi: 'यदि सांस फूलने लगे, अत्यधिक सुस्ती/भ्रम हो, तेजी से दाने फैलें या पानी भी न टिके तो तुरंत अस्पताल जाएं।',
    },
  ];

  // 2. Animal / dog bite always urgent same-day
  if (has('animal_bite')) {
    differentials.push({
      id: 'diff_rabies_risk',
      nameEn: 'Animal Bite Wound & Rabies Exposure Risk',
      nameHi: 'जानवर के काटने का घाव और रेबीज जोखिम',
      confidenceBand: 'Must Rule Out',
      matchingCues: ['Animal / dog bite'],
      requiredTestOrExam: 'Same-day PHC/CHC physician wound assessment for Anti-Rabies Vaccine (ARV) & Tetanus.',
      whyNotDefinitive: 'Even minor scratches or licks on broken skin from unimmunized animals require professional rabies post-exposure evaluation.',
    });
    homeCare.push({
      id: 'hc_bite_wash',
      titleEn: 'Immediate 15-Minute Soap & Running Water Wash',
      titleHi: 'तुरंत 15 मिनट तक साबुन और बहते पानी से धोएं',
      detailEn: 'Gently wash the wound thoroughly under clean running water with soap for 15 minutes right away, then head to the clinic today.',
      detailHi: 'घाव को तुरंत साफ बहते पानी और साबुन से 15 मिनट तक अच्छे से धोएं और आज ही सरकारी अस्पताल/PHC जाकर टीका लगवाएं।',
    });
    avoidActions.push({
      en: 'Do NOT apply chilli powder, turmeric paste, lime, or tight bandages over an animal bite wound.',
      hi: 'काटने वाले घाव पर मिर्च, हल्दी, चूना या कसकर पट्टी बिल्कुल न बांधें।',
    });
    return {
      triageLevel: 'urgent_clinic',
      facility: 'chc_hospital_today',
      differentials,
      homeCare,
      avoidActions,
      whenToEscalate,
    };
  }

  // 3. Fever clusters
  if (has('fever')) {
    const duration = durationDays ?? 1;
    if (has('chills') || duration >= 2) {
      differentials.push({
        id: 'diff_malaria_typhoid',
        nameEn: 'Vector-Borne / Bacterial Fever (e.g., Malaria, Dengue, or Typhoid)',
        nameHi: 'मच्छर या संक्रमण से होने वाला बुखार (मलेरिया, डेंगू या टाइफाइड की संभावना)',
        confidenceBand: has('chills') ? 'More Consistent With' : 'Also Possible',
        matchingCues: [
          'Fever',
          ...(has('chills') ? ['Chills / Rigors'] : []),
          ...(has('body_ache') ? ['Body / Joint Ache'] : []),
        ],
        requiredTestOrExam: 'Malaria Rapid Diagnostic Test (RDT) / Blood smear, CBC & Dengue NS1 at PHC/Ayushman Arogya Mandir.',
        whyNotDefinitive: 'Malaria, Dengue, Typhoid, and viral fevers look very similar early on—only a blood test confirms which one it is.',
      });
    }
    differentials.push({
      id: 'diff_viral_febrile',
      nameEn: 'Self-Limiting Viral Fever / Upper Respiratory Infection',
      nameHi: 'सामान्य वायरल बुखार या मौसमी संक्रमण',
      confidenceBand: has('cough') || has('cold_runny') ? 'More Consistent With' : 'Also Possible',
      matchingCues: [
        'Fever',
        ...(has('cough') ? ['Cough / Throat'] : []),
        ...(has('cold_runny') ? ['Cold / Runny nose'] : []),
      ],
      requiredTestOrExam: 'Clinical check by CHO/doctor if fever persists past 48–72 hours.',
      whyNotDefinitive: 'A bacterial or parasitic cause must still be ruled out if fever lasts more than 2–3 days or spikes with chills.',
    });
    if (has('burning_urine')) {
      differentials.push({
        id: 'diff_uti_fever',
        nameEn: 'Urinary Tract Infection (UTI) / Pyelonephritis Check',
        nameHi: 'मूत्र मार्ग का संक्रमण (UTI)',
        confidenceBand: 'Must Rule Out',
        matchingCues: ['Fever', 'Burning / Painful urination'],
        requiredTestOrExam: 'Urine routine & microscopy test + kidney/flank tenderness exam.',
        whyNotDefinitive: 'Fever plus urinary burning needs urine testing so an infection does not spread to the kidneys.',
      });
    }

    homeCare.push(
      {
        id: 'hc_sponge',
        titleEn: 'Lukewarm Water Sponging & Hydration',
        titleHi: 'सामान्य पानी की पट्टी और भरपूर तरल पदार्थ',
        detailEn: 'Rest in a ventilated room, place lukewarm (not ice-cold) damp cloths on forehead/underarms, and sip clean water, dal water, or ORS frequently.',
        detailHi: 'हवादार कमरे में आराम करें, माथे पर सामान्य पानी की पट्टी रखें और बार-बार साफ पानी, दाल का पानी या ORS पिएं।',
      },
    );
    avoidActions.push({
      en: 'Never give Aspirin or Ibuprofen in suspected viral/dengue fever or to children without medical advice (risk of bleeding/complications).',
      hi: 'डेंगू/वायरल संदेह में या बच्चों को बिना डॉक्टर की सलाह के एस्पिरिन या दर्द की गोलियां न दें।',
    });

    const needsUrgent = req.patient.isPregnant || duration >= 4 || (req.patient.ageGroup === 'older_adult_60_plus' && duration >= 2);
    const level: TriageLevel = needsUrgent
      ? 'urgent_clinic'
      : duration >= 2 || has('chills') || has('burning_urine')
        ? 'primary_care_24h'
        : 'self_care_monitor';

    return {
      triageLevel: level,
      facility: level === 'urgent_clinic' ? 'chc_hospital_today' : level === 'primary_care_24h' ? 'phc_hwc_24h' : 'asha_home_monitor',
      differentials,
      homeCare,
      avoidActions,
      whenToEscalate,
    };
  }

  // 4. Gastro symptoms
  if (has('diarrhea') || has('vomiting') || has('stomach_pain')) {
    if (has('diarrhea') || has('vomiting')) {
      differentials.push({
        id: 'diff_age',
        nameEn: 'Acute Gastroenteritis / Food or Waterborne Stomach Infection',
        nameHi: 'पेट का संक्रमण / उल्टी-दस्त (गैस्ट्रोएंटेराइटिस)',
        confidenceBand: 'More Consistent With',
        matchingCues: [
          ...(has('diarrhea') ? ['Diarrhea'] : []),
          ...(has('vomiting') ? ['Vomiting'] : []),
          ...(has('stomach_pain') ? ['Stomach cramps'] : []),
        ],
        requiredTestOrExam: 'Hydration & abdominal exam by CHO/doctor; stool check if blood/mucus or > 2 days.',
        whyNotDefinitive: 'Appendicitis, biliary pain, or severe bacterial dysentery must be ruled out if pain localizes sharply to right lower belly or fever starts.',
      });
    }
    if (has('stomach_pain')) {
      differentials.push({
        id: 'diff_gastritis',
        nameEn: 'Gastritis / Acid Reflux or Abdominal Cramping',
        nameHi: 'गैस्ट्राइटिस / एसिडिटी या पेट में मरोड़',
        confidenceBand: has('diarrhea') ? 'Also Possible' : 'More Consistent With',
        matchingCues: ['Abdominal / stomach pain'],
        requiredTestOrExam: 'Physical abdominal tenderness & vitals exam at PHC if pain worsens or persists.',
        whyNotDefinitive: 'Gallbladder, ulcer, kidney stone, or appendicitis causes cannot be excluded without a hands-on abdominal examination.',
      });
    }
    differentials.push({
      id: 'diff_surgical_ruleout',
      nameEn: 'Acute Abdominal Causes (Must Rule Out if Pain Sharpens)',
      nameHi: 'अन्य पेट संबंधी कारण (दर्द बढ़ने पर जांच जरूरी)',
      confidenceBand: 'Must Rule Out',
      matchingCues: ['Abdominal complaint'],
      requiredTestOrExam: 'In-person doctor palpation exam + ultrasound if persistent severe pain.',
      whyNotDefinitive: 'Right-lower abdominal pain or persistent localized tenderness needs physical examination.',
    });

    homeCare.push({
      id: 'hc_ors',
      titleEn: 'WHO ORS Hydration (Small, Frequent Sips)',
      titleHi: 'WHO ORS घोल (थोड़ा-थोड़ा कर बार-बार पिएं)',
      detailEn: 'Mix 1 standard ORS packet in 1 litre of clean boiled-then-cooled water and sip every 10–15 minutes to prevent dehydration.',
      detailHi: '1 लीटर उबालकर ठंडे किए साफ पानी में 1 पैकेट ORS घोलें और हर 10–15 मिनट में थोड़ा-थोड़ा पिएं।',
    });

    const isUrgent =
      req.patient.isPregnant ||
      req.patient.ageGroup === 'infant_under_1' ||
      (durationDays !== null && durationDays >= 3);

    return {
      triageLevel: isUrgent ? 'urgent_clinic' : 'primary_care_24h',
      facility: isUrgent ? 'chc_hospital_today' : 'phc_hwc_24h',
      differentials,
      homeCare,
      avoidActions,
      whenToEscalate,
    };
  }

  // 5. Respiratory (without chest pain / breathlessness red flags)
  if (has('cough') || has('cold_runny')) {
    const duration = durationDays ?? 1;
    differentials.push({
      id: 'diff_urti',
      nameEn: 'Upper Respiratory Viral Infection / Bronchial Irritation',
      nameHi: 'सामान्य सर्दी-खांसी या श्वसन तंत्र का हल्का संक्रमण',
      confidenceBand: 'More Consistent With',
      matchingCues: [
        ...(has('cough') ? ['Cough / throat'] : []),
        ...(has('cold_runny') ? ['Runny nose / cold'] : []),
      ],
      requiredTestOrExam: 'Lung auscultation (stethoscope exam) if cough worsens or lasts > 1–2 weeks.',
      whyNotDefinitive: 'Prolonged cough (>= 14 days) requires TB sputum/CBNAAT screening & chest exam under national NTEP guidelines.',
    });
    if (duration >= 14) {
      differentials.push({
        id: 'diff_prolonged_cough',
        nameEn: 'Prolonged Cough Evaluation (Rule Out Tuberculosis / Chronic Bronchitis)',
        nameHi: 'लंबे समय की खांसी (TB या फेफड़ों की जांच जरूरी)',
        confidenceBand: 'Must Rule Out',
        matchingCues: [`Duration reported ~${duration} days`],
        requiredTestOrExam: 'Free government sputum microscopy / NAAT test and chest X-ray at nearest PHC/DMC.',
        whyNotDefinitive: 'Any cough lasting 2 weeks or more must undergo free sputum testing at a government health center.',
      });
    }
    homeCare.push({
      id: 'hc_warm_fluids',
      titleEn: 'Warm Fluids & Steam Comfort',
      titleHi: 'गुनगुना पानी और भाप से आराम',
      detailEn: 'Drink warm water, try warm salt-water gargles for throat comfort (adults/older children), and rest away from cooking smoke or dust.',
      detailHi: 'गुनगुना पानी पिएं, गले में खराश के लिए नमक के गुनगुने पानी से गरारे करें और धुएं/धूल से दूर रहें।',
    });
    return {
      triageLevel: duration >= 14 ? 'urgent_clinic' : duration >= 4 ? 'primary_care_24h' : 'self_care_monitor',
      facility: duration >= 14 ? 'chc_hospital_today' : duration >= 4 ? 'phc_hwc_24h' : 'asha_home_monitor',
      differentials,
      homeCare,
      avoidActions,
      whenToEscalate,
    };
  }

  // 6. General fallback covering urinary / skin / headache / vague complaints safely
  if (has('burning_urine')) {
    differentials.push({
      id: 'diff_uti',
      nameEn: 'Possible Urinary Tract Infection or Dehydration Irritation',
      nameHi: 'मूत्र मार्ग संक्रमण (UTI) या पानी की कमी की संभावना',
      confidenceBand: 'More Consistent With',
      matchingCues: ['Burning urination'],
      requiredTestOrExam: 'Urine routine test & blood sugar screening at Ayushman Arogya Mandir / PHC.',
      whyNotDefinitive: 'Urine culture/microscopy confirms bacterial infection and guides safe targeted treatment.',
    });
  }
  if (has('rash_skin') || has('wound_injury')) {
    differentials.push({
      id: 'diff_skin_wound',
      nameEn: 'Localized Skin Irritation / Fungal Rash or Minor Soft-Tissue Injury',
      nameHi: 'त्वचा पर एलर्जी/फंगल संक्रमण या हल्की चोट',
      confidenceBand: 'Also Possible',
      matchingCues: signals.map((s) => s.labelEn),
      requiredTestOrExam: 'Visual skin/wound check by doctor or CHO (plus tetanus status check if skin broken).',
      whyNotDefinitive: 'Fungal, allergic, and bacterial skin issues often look alike—unsupervised steroid creams worsen fungal infections.',
    });
  }
  if (differentials.length === 0) {
    differentials.push(
      {
        id: 'diff_nonspecific',
        nameEn: 'Non-Specific Viral, Fatigue, Nutritional, or Stress-Related Symptoms',
        nameHi: 'सामान्य थकान, वायरल लक्षण या कमजोरी से जुड़ी समस्या',
        confidenceBand: 'Also Possible',
        matchingCues: signals.length > 0 ? signals.map((s) => s.labelEn) : ['General reported discomfort'],
        requiredTestOrExam: 'Basic vitals check (temperature, blood pressure, hemoglobin/anemia check) at PHC or ASHA visit.',
        whyNotDefinitive: 'General symptoms like tiredness, headache, or mild ache overlap across many conditions and need basic vitals + physical exam.',
      },
      {
        id: 'diff_anemia_bp',
        nameEn: 'Blood Pressure Fluctuation or Anemia (Must Rule Out)',
        nameHi: 'ब्लड प्रेशर बदलाव या खून की कमी (हीमोग्लोबिन जांच)',
        confidenceBand: 'Must Rule Out',
        matchingCues: signals.length > 0 ? signals.map((s) => s.labelEn) : ['Dizziness / general symptom check'],
        requiredTestOrExam: 'BP cuff reading + hemoglobin test at Ayushman Arogya Mandir.',
        whyNotDefinitive: 'Only simple vitals measurement can rule out anemia, low blood sugar, or hypertension.',
      },
    );
  }

  homeCare.push({
    id: 'hc_hydrate_rest',
    titleEn: 'Clean Hydration, Rest & Symptom Log',
    titleHi: 'साफ पानी, आराम और लक्षणों का रिकॉर्ड',
    detailEn: 'Keep clean water nearby, rest well, note temperature/timing of symptoms twice a day, and check with your ASHA worker if symptoms do not improve within 24–48 hours.',
    detailHi: 'साफ पानी पिएं, आराम करें, दिन में दो बार लक्षण लिखें और 24–48 घंटे में सुधार न होने पर आशा दीदी या PHC को दिखाएं।',
  });

  const level: TriageLevel =
    req.patient.isPregnant || req.patient.ageGroup === 'infant_under_1'
      ? 'urgent_clinic'
      : has('burning_urine') || (durationDays !== null && durationDays >= 3)
        ? 'primary_care_24h'
        : 'self_care_monitor';

  return {
    triageLevel: level,
    facility: level === 'urgent_clinic' ? 'chc_hospital_today' : level === 'primary_care_24h' ? 'phc_hwc_24h' : 'asha_home_monitor',
    differentials,
    homeCare,
    avoidActions,
    whenToEscalate,
  };
}

export function evaluateClinicalTriage(req: TriageRequest): TriageResponse {
  const sessionId = req.sessionId || `am-${Date.now().toString(36)}`;
  const greeting = findGreeting(req.regionId);
  const userMessages = req.messages.filter((m) => m.role === 'user');
  const combinedUserText = userMessages.map((m) => m.text).join('\n');

  const signals = detectSignals(combinedUserText);
  const durationDays = extractDurationDays(combinedUserText);
  const redFlags = detectRedFlags(combinedUserText, req, signals);

  const hasExplicitRedFlagClearance =
    /no chest pain|no breathing trouble|none of these|no confusion|सांस सामान्य|खतरे का लक्षण नहीं/iu.test(
      combinedUserText,
    );

  // If no red flag, and user only gave 1 brief message without duration or explicit red-flag check,
  // enter 'clarifying' phase so we never guess prematurely.
  const shouldClarify =
    redFlags.length === 0 &&
    !req.forceAssessment &&
    (userMessages.length <= 1 && (durationDays === null || !hasExplicitRedFlagClearance));

  if (shouldClarify) {
    const clarifyingQuestions = buildClarifyingQuestions(signals, req.selectedBodyArea, durationDays);
    const detectedNames = signals.map((s) => s.labelEn).join(', ') || 'your reported discomfort';
    const detectedNamesHi = signals.map((s) => s.labelHi).join(', ') || 'आपकी बताई तकलीफ';

    const replyEn = `${greeting.greetingRoman}! Thank you for sharing (${detectedNames}). To avoid any wrong guess, please answer ${clarifyingQuestions.length} quick safety questions before I summarize the triage steps.`;
    const replyHi = `${greeting.greetingLocal}! आपकी जानकारी (${detectedNamesHi}) मिल गई है। किसी भी गलत अंदाज़े से बचने के लिए कृपया नीचे दिए ${clarifyingQuestions.length} आसान सवालों के जवाब दें:`;

    const handoff: HandoffSummary = {
      generatedAtIso: new Date().toISOString(),
      regionLabel: `${greeting.state} (${greeting.greetingRoman})`,
      ageGroup: req.patient.ageGroup,
      isPregnant: req.patient.isPregnant,
      chronicConditions: req.patient.chronicConditions,
      reportedSymptomsText: combinedUserText,
      detectedSignals: signals.map((s) => s.labelEn),
      durationDays,
      redFlagsTriggered: [],
      triageLevel: 'collecting',
      plainTextSummary: `Aarogya Mitra (Collecting Details)\nRegion: ${greeting.state}\nReported: ${combinedUserText}`,
    };

    return {
      sessionId,
      phase: 'clarifying',
      triageLevel: 'collecting',
      recommendedFacilityLevel: 'collecting',
      assistantReplyEn: replyEn,
      assistantReplyHi: replyHi,
      clarifyingQuestions,
      detectedSignals: signals,
      durationDays,
      redFlags: [],
      differentials: [],
      homeCareSteps: [],
      avoidActions: [],
      whenToEscalate: [],
      safetyDisclaimerEn: SAFETY_DISCLAIMER_EN,
      safetyDisclaimerHi: SAFETY_DISCLAIMER_HI,
      handoffSummary: handoff,
      aiProviderUsed: 'deterministic-clinical-engine',
      safetyOverriddenByGuardrail: false,
    };
  }

  const assessment = buildDifferentials(signals, durationDays, req, redFlags);

  // Universal Chronic Condition & Allergy Anti-Misdiagnosis Guardrails
  const chronic = req.patient.chronicConditions || [];
  const allergies = req.patient.allergies || [];
  const signalIds = new Set(signals.map((s) => s.id));
  const chronicLower = chronic.map((c) => c.toLowerCase());
  const hasDiabetesOrHeartOrBp = chronicLower.some(
    (c) => c.includes('diabetes') || c.includes('heart') || c.includes('bp') || c.includes('hypertension'),
  );
  const hasAsthma = chronicLower.some((c) => c.includes('asthma'));
  const hasSickleOrAnemia = chronicLower.some((c) => c.includes('sickle') || c.includes('anemia'));
  const hasKidney = chronicLower.some((c) => c.includes('kidney'));

  if (assessment.triageLevel !== 'emergency') {
    if (hasDiabetesOrHeartOrBp && (signalIds.has('dizziness') || signalIds.has('vomiting') || signalIds.has('cough'))) {
      assessment.triageLevel = 'urgent_clinic';
      assessment.facility = 'chc_hospital_today';
      assessment.differentials.unshift({
        id: 'diff_metabolic_cardiac_risk',
        nameEn: 'Blood Sugar / Blood Pressure Fluctuation or Silent Cardiac Check',
        nameHi: 'शुगर, ब्लड प्रेशर या हृदय संबंधी जांच जरूरी',
        confidenceBand: 'Must Rule Out',
        matchingCues: [...chronic, ...signals.map((s) => s.labelEn)],
        requiredTestOrExam: 'Immediate random blood glucose, BP check, and 12-lead ECG at CHC/hospital today.',
        whyNotDefinitive: 'Patients with diabetes, high BP, or heart history can have atypical or fast-changing symptoms.',
      });
    } else if (hasAsthma && (signalIds.has('cough') || signalIds.has('cold_runny'))) {
      assessment.triageLevel = 'urgent_clinic';
      assessment.facility = 'chc_hospital_today';
      assessment.differentials.unshift({
        id: 'diff_asthma_flare',
        nameEn: 'Asthma Airway Flare-Up Triggered by Respiratory Infection',
        nameHi: 'संक्रमण के कारण दमा / सांस नली की सूजन बढ़ने का जोखिम',
        confidenceBand: 'Must Rule Out',
        matchingCues: ['Asthma / Breathing', 'Cough / Cold'],
        requiredTestOrExam: 'Pulse oximeter (SpO2) and chest auscultation at clinic today.',
        whyNotDefinitive: 'Even a mild cough can trigger silent oxygen drops in asthma patients.',
      });
    } else if (hasSickleOrAnemia && (signalIds.has('fever') || signalIds.has('body_ache'))) {
      assessment.triageLevel = 'urgent_clinic';
      assessment.facility = 'chc_hospital_today';
      assessment.differentials.unshift({
        id: 'diff_sickle_crisis_check',
        nameEn: 'Anemia / Sickle Cell Fever & Pain Crisis Screening',
        nameHi: 'सिकल सेल / एनीमिया के साथ संक्रमण या दर्द संकट की जांच',
        confidenceBand: 'Must Rule Out',
        matchingCues: ['Sickle Cell / Anemia', 'Fever / Body Ache'],
        requiredTestOrExam: 'Same-day CBC hemoglobin check and physician hydration review at CHC.',
        whyNotDefinitive: 'Infections or dehydration with sickle cell trait/disease require prompt clinical supervision.',
      });
    } else if (hasKidney && (signalIds.has('burning_urine') || signalIds.has('diarrhea') || signalIds.has('vomiting'))) {
      assessment.triageLevel = 'urgent_clinic';
      assessment.facility = 'chc_hospital_today';
    }
  }

  if (allergies.length > 0) {
    assessment.avoidActions.unshift({
      en: `ALLERGY ALERT: Patient reports allergies to [${allergies.join(', ')}]. Inform the doctor/nurse BEFORE taking any tablet or injection.`,
      hi: `एलर्जी चेतावनी: मरीज को [${allergies.join(', ')}] से एलर्जी है। किसी भी गोली या इंजेक्शन से पहले डॉक्टर को जरूर बताएं।`,
    });
  }

  let replyEn = '';
  let replyHi = '';
  if (assessment.triageLevel === 'emergency') {
    replyEn = `URGENT SAFETY ALERT: Detected ${redFlags.map((r) => r.titleEn).join(', ')}. Call 108 or 112 immediately and visit an emergency hospital right away.`;
    replyHi = `तत्काल आपातकालीन चेतावनी: ${redFlags.map((r) => r.titleHi).join(', ')} के संकेत मिले हैं। घर पर न रुकें, तुरंत 108 या 112 पर कॉल करें।`;
  } else if (assessment.triageLevel === 'urgent_clinic') {
    replyEn = 'Please visit your nearest CHC / District Hospital or Medical Officer TODAY for an in-person check and lab screening. Do not rely solely on home rest.';
    replyHi = 'कृपया आज ही नजदीकी CHC, सदर अस्पताल या डॉक्टर से मिलकर जांच कराएं। केवल घरेलू आराम पर निर्भर न रहें।';
  } else if (assessment.triageLevel === 'primary_care_24h') {
    replyEn = 'Visit your nearest Ayushman Arogya Mandir (HWC) / PHC or consult your ASHA worker within 24 hours for basic vitals and diagnostic tests.';
    replyHi = 'अगले 24 घंटों के भीतर नजदीकी आयुष्मान आरोग्य मंदिर (PHC) जाएं या आशा दीदी से मिलकर जरूरी जांच कराएं।';
  } else {
    replyEn = 'No immediate danger signs detected right now. Follow safe hydration/comfort care, keep a symptom log, and contact an ASHA worker or PHC if symptoms persist beyond 48 hours.';
    replyHi = 'अभी कोई तत्काल खतरे का लक्षण नहीं दिख रहा है। सुरक्षित आराम व पानी का ध्यान रखें, और 48 घंटे में सुधार न होने पर आशा दीदी या PHC से मिलें।';
  }

  const handoffLines = [
    '=== AAROGYA MITRA — CLINICAL TRIAGE HANDOFF ===',
    `Triage Level: ${assessment.triageLevel.toUpperCase()}`,
    `Region: ${greeting.state} (${greeting.greetingRoman})`,
    `Age Group: ${req.patient.ageGroup} | Pregnant: ${req.patient.isPregnant ? 'Yes' : 'No'}`,
    `Chronic Conditions: ${chronic.length > 0 ? chronic.join(', ') : 'None reported'}`,
    `Known Allergies: ${allergies.length > 0 ? allergies.join(', ') : 'None reported'}`,
    `Duration: ${durationDays !== null ? `${durationDays} day(s)` : 'Not specified'}`,
    `Detected Signals: ${signals.map((s) => s.labelEn).join(', ') || 'General complaint'}`,
    `Red Flags: ${redFlags.length > 0 ? redFlags.map((r) => r.titleEn).join('; ') : 'None reported'}`,
    `Possibilities to Rule Out: ${assessment.differentials.map((d) => `${d.nameEn} (${d.requiredTestOrExam})`).join(' | ')}`,
    `Patient Notes: ${combinedUserText.replace(/\s+/g, ' ').slice(0, 320)}`,
    'Disclaimer: AI triage aid only — requires clinician confirmation.',
  ];

  const handoffSummary: HandoffSummary = {
    generatedAtIso: new Date().toISOString(),
    regionLabel: `${greeting.state} (${greeting.greetingRoman})`,
    ageGroup: req.patient.ageGroup,
    isPregnant: req.patient.isPregnant,
    chronicConditions: req.patient.chronicConditions,
    reportedSymptomsText: combinedUserText,
    detectedSignals: signals.map((s) => s.labelEn),
    durationDays,
    redFlagsTriggered: redFlags.map((r) => r.titleEn),
    triageLevel: assessment.triageLevel,
    plainTextSummary: handoffLines.join('\n'),
  };

  return {
    sessionId,
    phase: 'result',
    triageLevel: assessment.triageLevel,
    recommendedFacilityLevel: assessment.facility,
    assistantReplyEn: replyEn,
    assistantReplyHi: replyHi,
    clarifyingQuestions: [],
    detectedSignals: signals,
    durationDays,
    redFlags,
    differentials: assessment.differentials,
    homeCareSteps: assessment.homeCare,
    avoidActions: assessment.avoidActions,
    whenToEscalate: assessment.whenToEscalate,
    safetyDisclaimerEn: SAFETY_DISCLAIMER_EN,
    safetyDisclaimerHi: SAFETY_DISCLAIMER_HI,
    handoffSummary,
    aiProviderUsed: 'deterministic-clinical-engine',
    safetyOverriddenByGuardrail: false,
  };
}

/**
 * Safety wrapper when an external LLM (Gemini / OpenAI / Ollama) provides conversational enrichment.
 * Guarantees an LLM can NEVER override red-flag alerts or prescribe Rx medicines.
 */
export function mergeLlmReplySafely(
  deterministic: TriageResponse,
  llmText: string | null,
  providerLabel: string,
): TriageResponse {
  if (!llmText || !llmText.trim()) return deterministic;

  // Never allow LLM phrasing to mask a red-flag emergency
  if (deterministic.triageLevel === 'emergency') {
    return {
      ...deterministic,
      aiProviderUsed: `${providerLabel} (emergency-guardrail-locked)`,
      safetyOverriddenByGuardrail: true,
    };
  }

  // Strip unsafe prescription / definitive diagnosis language
  const bannedRxOrCertainty = /\b(you definitely have|100% certain|take azithromycin|take amoxicillin|take ciprofloxacin|take steroid|prednisolone|antibiotic course)\b/iu;
  if (bannedRxOrCertainty.test(llmText)) {
    return {
      ...deterministic,
      aiProviderUsed: `${providerLabel} (filtered-by-clinical-guardrail)`,
      safetyOverriddenByGuardrail: true,
    };
  }

  return {
    ...deterministic,
    assistantReplyEn: llmText.trim(),
    aiProviderUsed: providerLabel,
    safetyOverriddenByGuardrail: false,
  };
}
