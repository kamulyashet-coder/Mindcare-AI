// Web Speech API helpers (speech synthesis + speech recognition).

export const SPEECH_LANGUAGES = {
  en: { label: 'English', code: 'en-US' },
  kn: { label: 'Kannada (ಕನ್ನಡ)', code: 'kn-IN' },
  hi: { label: 'Hindi (हिन्दी)', code: 'hi-IN' },
};

export function speechSynthesisSupported() {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined'
  );
}

export function recognitionSupported() {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition)
  );
}

function getVoices() {
  try {
    return window.speechSynthesis.getVoices() || [];
  } catch {
    return [];
  }
}

function findVoice(code) {
  const voices = getVoices();
  const prefix = code.slice(0, 2).toLowerCase();
  return (
    voices.find((v) => v.lang.toLowerCase().replace('_', '-') === code.toLowerCase()) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ||
    null
  );
}

// true when a voice for the language is installed (or when the voice list is not loaded yet).
export function hasVoiceFor(langKey) {
  if (!speechSynthesisSupported()) return false;
  const voices = getVoices();
  if (voices.length === 0) return true;
  return Boolean(findVoice((SPEECH_LANGUAGES[langKey] || SPEECH_LANGUAGES.en).code));
}

// Speaks text aloud. Returns false if speech is not available.
export function speak(text, langKey = 'en', { interrupt = false } = {}) {
  if (!speechSynthesisSupported() || !text) return false;
  try {
    const synth = window.speechSynthesis;
    if (interrupt) synth.cancel();
    const utterance = new window.SpeechSynthesisUtterance(text);
    const code = (SPEECH_LANGUAGES[langKey] || SPEECH_LANGUAGES.en).code;
    utterance.lang = code;
    const voice = findVoice(code);
    if (voice) utterance.voice = voice;
    utterance.rate = 0.95;
    synth.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

export function stopSpeaking() {
  try {
    if (speechSynthesisSupported()) window.speechSynthesis.cancel();
  } catch {
    /* ignore */
  }
}

export function createRecognition(langKey = 'en') {
  if (typeof window === 'undefined') return null;
  const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SR) return null;
  const rec = new SR();
  rec.lang = (SPEECH_LANGUAGES[langKey] || SPEECH_LANGUAGES.en).code;
  rec.interimResults = false;
  rec.maxAlternatives = 1;
  rec.continuous = false;
  return rec;
}

/* ---------------- Spoken reminder text ---------------- */

const INSTRUCTION_SPEECH = {
  en: {
    before_food: 'before food',
    after_food: 'after food',
    with_food: 'with food',
    empty_stomach: 'on an empty stomach',
    bedtime: 'at bedtime',
  },
  hi: {
    before_food: 'खाने से पहले',
    after_food: 'खाने के बाद',
    with_food: 'खाने के साथ',
    empty_stomach: 'खाली पेट',
    bedtime: 'सोने से पहले',
  },
  kn: {
    before_food: 'ಊಟಕ್ಕೆ ಮೊದಲು',
    after_food: 'ಊಟದ ನಂತರ',
    with_food: 'ಊಟದ ಜೊತೆ',
    empty_stomach: 'ಖಾಲಿ ಹೊಟ್ಟೆಯಲ್ಲಿ',
    bedtime: 'ಮಲಗುವ ಮೊದಲು',
  },
};

// Builds the sentence that is read aloud for a reminder.
export function reminderSpeech(dose, langKey = 'en') {
  const lang = INSTRUCTION_SPEECH[langKey] ? langKey : 'en';
  const med = dose.medicine || {};
  const instr =
    med.instructions === 'other'
      ? med.instructionsOther || ''
      : INSTRUCTION_SPEECH[lang][med.instructions] || '';
  const { name, dosage, time, early } = dose;
  if (lang === 'hi') {
    return early
      ? `याद दिलाना: ${name}, ${dosage}, ${time} बजे लेना है। ${instr}।`
      : `दवा लेने का समय हो गया है: ${name}, ${dosage}। ${instr}।`;
  }
  if (lang === 'kn') {
    return early
      ? `ಜ್ಞಾಪನೆ: ${name}, ${dosage}, ${time} ಕ್ಕೆ ತೆಗೆದುಕೊಳ್ಳಬೇಕು. ${instr}.`
      : `ಔಷಧಿ ತೆಗೆದುಕೊಳ್ಳುವ ಸಮಯವಾಗಿದೆ: ${name}, ${dosage}. ${instr}.`;
  }
  return early
    ? `Reminder: ${name}, ${dosage}, is due at ${time}. ${instr}.`
    : `It is time to take ${name}, ${dosage}. ${instr}.`;
}
