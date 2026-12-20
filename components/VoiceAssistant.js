'use client';

import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Send, Volume2 } from 'lucide-react';
import { useApp } from './AppProvider';
import { Btn, Card, inputCls } from './ui';
import {
  SPEECH_LANGUAGES,
  createRecognition,
  recognitionSupported,
  speak,
  speechSynthesisSupported,
  stopSpeaking,
} from '@/lib/speech';
import { pad } from '@/lib/helpers';

const EXAMPLES = [
  'Show my medicines',
  'What medicines are due today?',
  'Add a reminder for my medicine',
  'Show my medicine history',
];

const GENERIC_NAMES = ['medicine', 'medicines', 'medication', 'tablet', 'tablets', 'pill', 'pills'];

// Pulls a medicine name and a time out of "add a reminder for paracetamol at 8 pm".
// Only the name and the time are pre-filled. The user checks and completes the form.
function parseAddRequest(text) {
  const draft = {};
  const nameMatch =
    /(?:reminder|medicine|medication)\s+for\s+(?:my\s+|the\s+)?([a-z][a-z0-9 -]{1,40}?)(?:\s+(?:at|every|daily|in|on)\b|$)/i.exec(
      text.trim()
    );
  if (nameMatch) {
    const name = nameMatch[1].trim();
    if (name && !GENERIC_NAMES.includes(name.toLowerCase())) {
      draft.name = name.charAt(0).toUpperCase() + name.slice(1);
    }
  }
  const ampm = /\bat\s+(\d{1,2})(?::(\d{2}))?\s*([ap])\.?\s*m\b\.?/i.exec(text);
  if (ampm) {
    let h = Number(ampm[1]) % 12;
    if (ampm[3].toLowerCase() === 'p') h += 12;
    const min = ampm[2] ? Number(ampm[2]) : 0;
    if (Number(ampm[1]) >= 1 && Number(ampm[1]) <= 12 && min < 60) {
      draft.times = [`${pad(h)}:${pad(min)}`];
    }
  } else {
    const h24 = /\bat\s+([01]?\d|2[0-3]):([0-5]\d)\b/.exec(text);
    if (h24) draft.times = [`${pad(Number(h24[1]))}:${h24[2]}`];
  }
  return draft;
}

function interpret(raw) {
  const t = raw.toLowerCase().trim();
  const has = (...words) => words.some((w) => t.includes(w));

  // Safety: voice commands never change doses or medical instructions.
  if (
    (has('change', 'increase', 'decrease', 'reduce', 'modify', 'edit', 'update') &&
      has('dose', 'dosage', 'instruction')) ||
    has('double')
  ) {
    return { type: 'refuse' };
  }
  if (has('history', 'इतिहास', 'ಇತಿಹಾಸ')) return { type: 'history' };
  if (
    has('add', 'create', 'new reminder', 'set a reminder', 'set reminder', 'जोड़', 'ಸೇರಿಸ') &&
    has('reminder', 'medicine', 'medication', 'tablet', 'दवा', 'ಔಷಧ', 'याद', 'ನೆನಪು')
  ) {
    return { type: 'add', draft: parseAddRequest(raw) };
  }
  if (has('due', 'today', 'schedule', 'pending', 'आज', 'ಇಂದು')) return { type: 'due' };
  if (has('medicine', 'medication', 'pills', 'tablets', 'दवा', 'ಔಷಧ')) return { type: 'medicines' };
  if (has('dashboard', 'home')) return { type: 'nav', view: 'dashboard', label: 'the dashboard' };
  if (has('profile')) return { type: 'nav', view: 'profile', label: 'your health profile' };
  if (has('emergency')) return { type: 'nav', view: 'emergency', label: 'your emergency health card' };
  if (has('setting')) return { type: 'nav', view: 'settings', label: 'settings' };
  if (has('scan', 'prescription')) return { type: 'nav', view: 'scanner', label: 'the prescription scanner' };
  return { type: 'unknown' };
}

export default function VoiceAssistant() {
  const { medicines, todayDoses, settings, navigate, openAddMedicine, todayDate } = useApp();
  const [support, setSupport] = useState({ checked: false, recognition: false, speech: false });
  const [listening, setListening] = useState(false);
  const [typed, setTyped] = useState('');
  const [heard, setHeard] = useState('');
  const [reply, setReply] = useState('');
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const recRef = useRef(null);

  useEffect(() => {
    setSupport({ checked: true, recognition: recognitionSupported(), speech: speechSynthesisSupported() });
    return () => {
      try {
        recRef.current?.abort();
      } catch {
        /* ignore */
      }
      stopSpeaking();
    };
  }, []);

  const respond = (text, list = []) => {
    setReply(text);
    setItems(list);
    speak(text, 'en', { interrupt: true });
  };

  const runCommand = (raw) => {
    const text = raw.trim();
    if (!text) return;
    setHeard(text);
    setError('');
    const cmd = interpret(text);

    if (cmd.type === 'refuse') {
      respond(
        'I cannot change doses or medical instructions by voice. Please follow your doctor’s advice, and edit a medicine yourself in My Medicines if your prescription changed.'
      );
    } else if (cmd.type === 'history') {
      respond('Opening your medicine history.');
      navigate('history');
    } else if (cmd.type === 'add') {
      const filled = [cmd.draft.name && 'the medicine name', cmd.draft.times && 'the time'].filter(Boolean);
      respond(
        filled.length
          ? `Opening the Add Medicine form. I filled in ${filled.join(' and ')}. Please check it and enter the dosage and other details yourself.`
          : 'Opening the Add Medicine form. Please enter the details yourself.'
      );
      openAddMedicine(Object.keys(cmd.draft).length ? cmd.draft : null);
    } else if (cmd.type === 'due') {
      const pending = todayDoses.filter((d) => d.status === 'due' || d.status === 'upcoming');
      const missed = todayDoses.filter((d) => d.status === 'missed').length;
      if (todayDoses.length === 0) {
        respond('No doses are scheduled for today.');
      } else if (pending.length === 0) {
        respond(
          missed
            ? `You have no more doses due today. ${missed} earlier dose${missed === 1 ? ' was' : 's were'} not marked.`
            : 'All of today’s doses are done.'
        );
      } else {
        const lines = pending.map((d) => `${d.name}, ${d.dosage}, at ${d.time}`);
        respond(`You have ${pending.length} dose${pending.length === 1 ? '' : 's'} left today. ${lines.join('. ')}.`, lines);
      }
    } else if (cmd.type === 'medicines') {
      const active = medicines.filter((m) => !m.expiryDate || m.expiryDate >= todayDate);
      respond(
        medicines.length === 0
          ? 'You have not added any medicines yet. Opening My Medicines.'
          : `You have ${medicines.length} saved medicine${medicines.length === 1 ? '' : 's'}${
              active.length !== medicines.length ? `, ${medicines.length - active.length} of them expired` : ''
            }. Opening My Medicines.`,
        medicines.map((m) => `${m.name} – ${m.dosage}`)
      );
      navigate('medicines');
    } else if (cmd.type === 'nav') {
      respond(`Opening ${cmd.label}.`);
      navigate(cmd.view);
    } else {
      respond('Sorry, I did not understand. You can ask: show my medicines, what is due today, add a reminder, or show my history.');
    }
  };

  const friendlyError = (code) => {
    if (code === 'not-allowed' || code === 'service-not-allowed')
      return 'Microphone access was blocked. Allow the microphone in your browser, or type your command below.';
    if (code === 'no-speech') return 'I did not hear anything. Please try again.';
    if (code === 'network') return 'Speech recognition needs an internet connection in this browser. You can type your command instead.';
    if (code === 'language-not-supported') return 'This browser does not support recognition for the selected language.';
    return 'Voice input did not work. You can type your command instead.';
  };

  const toggleListening = () => {
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {
        /* ignore */
      }
      return;
    }
    setError('');
    const rec = createRecognition(settings.speechLanguage);
    if (!rec) {
      setError('Voice input is not supported in this browser.');
      return;
    }
    recRef.current = rec;
    rec.onresult = (e) => {
      const text = e.results?.[0]?.[0]?.transcript || '';
      runCommand(text);
    };
    rec.onerror = (e) => {
      setListening(false);
      setError(friendlyError(e.error));
    };
    rec.onend = () => setListening(false);
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
      setError('Could not start the microphone. Please try again.');
    }
  };

  const submitTyped = (e) => {
    e.preventDefault();
    runCommand(typed);
    setTyped('');
  };

  return (
    <Card>
      <h2 className="mb-1 flex items-center gap-2 text-lg font-bold text-slate-900">
        <Volume2 className="h-5 w-5 text-violet-600" aria-hidden="true" /> Voice assistant
      </h2>
      <p className="mb-3 text-sm text-slate-600">
        Language: {SPEECH_LANGUAGES[settings.speechLanguage].label}. Change it in Settings. Voice
        commands can open pages and read your schedule. They never change doses or instructions.
      </p>

      {support.checked && !support.recognition && (
        <p className="mb-3 rounded-xl bg-sky-50 p-3 text-sm text-sky-900">
          Voice input is not available in this browser (Chrome or Edge usually work). You can still
          tap a command below or type it, and every normal button works as usual.
        </p>
      )}

      {support.recognition && (
        <Btn variant={listening ? 'danger' : 'primary'} onClick={toggleListening} className="w-full" aria-pressed={listening}>
          {listening ? <MicOff className="h-5 w-5" aria-hidden="true" /> : <Mic className="h-5 w-5" aria-hidden="true" />}
          {listening ? 'Listening… tap to stop' : 'Tap and speak'}
        </Btn>
      )}

      <form onSubmit={submitTyped} className="mt-3 flex gap-2">
        <label htmlFor="voice-typed" className="sr-only">
          Type a command
        </label>
        <input
          id="voice-typed"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder="Or type a command"
          className={inputCls(false)}
        />
        <Btn type="submit" variant="secondary" aria-label="Send command">
          <Send className="h-5 w-5" aria-hidden="true" />
        </Btn>
      </form>

      <div className="mt-3 flex flex-wrap gap-2">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => runCommand(ex)}
            className="rounded-full bg-violet-50 px-3 py-1.5 text-sm font-medium text-violet-800 hover:bg-violet-100"
          >
            {ex}
          </button>
        ))}
      </div>

      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-rose-50 p-3 text-sm font-medium text-rose-800">
          {error}
        </p>
      )}
      {(heard || reply) && (
        <div className="mt-3 space-y-2 rounded-xl bg-slate-50 p-3 text-sm" aria-live="polite">
          {heard && (
            <p>
              <span className="font-semibold text-slate-700">You said: </span>
              {heard}
            </p>
          )}
          {reply && (
            <p>
              <span className="font-semibold text-slate-700">Assistant: </span>
              {reply}
            </p>
          )}
          {items.length > 0 && (
            <ul className="list-disc pl-5 text-slate-700">
              {items.map((i) => (
                <li key={i}>{i}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      {support.checked && !support.speech && (
        <p className="mt-2 text-xs text-slate-500">Spoken answers are not supported in this browser, so replies are shown as text.</p>
      )}
    </Card>
  );
}
