interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  0: SpeechRecognitionAlternativeLike;
  isFinal: boolean;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function isVoiceInputSupported(): boolean {
  return getSpeechConstructor() !== null;
}

export function startVoiceCapture(options: {
  locale: string;
  onInterim: (text: string) => void;
  onFinal: (text: string) => void;
  onError: (reason: string) => void;
  onEnd: () => void;
}): () => void {
  const Recognition = getSpeechConstructor();
  if (!Recognition) {
    options.onError('Voice input is not supported in this browser. Please type or tap symptom cards.');
    options.onEnd();
    return () => {};
  }

  const recognition = new Recognition();
  recognition.lang = options.locale || 'hi-IN';
  recognition.interimResults = true;
  recognition.maxAlternatives = 1;
  recognition.continuous = false;

  let latestTranscript = '';

  recognition.onresult = (event) => {
    const parts: string[] = [];
    let hasFinal = false;
    for (let i = 0; i < event.results.length; i++) {
      const result = event.results[i];
      parts.push(result[0]?.transcript || '');
      if (result.isFinal) hasFinal = true;
    }
    latestTranscript = parts.join(' ').trim();
    if (latestTranscript) {
      if (hasFinal) {
        options.onFinal(latestTranscript);
      } else {
        options.onInterim(latestTranscript);
      }
    }
  };

  recognition.onerror = (event) => {
    options.onError(
      event.error === 'not-allowed'
        ? 'Microphone permission was denied. You can type or tap symptom options instead.'
        : `Voice capture paused (${event.error}). Please try again or type.`,
    );
  };

  recognition.onend = () => {
    options.onEnd();
  };

  try {
    recognition.start();
  } catch {
    options.onError('Could not activate microphone right now.');
    options.onEnd();
  }

  return () => {
    try {
      recognition.stop();
    } catch {
      // Ignore already-stopped instance
    }
  };
}

export function speakAloud(
  text: string,
  locale: string,
  onDone?: () => void,
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onDone?.();
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = locale || 'hi-IN';
  utterance.rate = 0.94;

  const voices = window.speechSynthesis.getVoices();
  const matchedVoice =
    voices.find((v) => v.lang.toLowerCase() === utterance.lang.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(utterance.lang.split('-')[0].toLowerCase()));
  if (matchedVoice) {
    utterance.voice = matchedVoice;
  }

  utterance.onend = () => onDone?.();
  utterance.onerror = () => onDone?.();
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}
