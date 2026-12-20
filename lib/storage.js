// LocalStorage helpers. Everything is wrapped in try/catch so a blocked, full or
// corrupted LocalStorage never crashes the app.
import {
  doseKey,
  isValidDateStr,
  normalizeTime,
  sortTimes,
  todayStr,
  uid,
} from './helpers';

export const KEYS = {
  profile: 'mindcare.profile',
  medicines: 'mindcare.medicines',
  history: 'mindcare.history',
  settings: 'mindcare.settings',
  notified: 'mindcare.notified',
};

export const DEFAULT_PROFILE = {
  fullName: '',
  age: '',
  gender: '',
  phone: '',
  bloodGroup: '',
  allergies: '',
  conditions: '',
  notes: '',
  emergencyName: '',
  emergencyPhone: '',
};

export const DEFAULT_SETTINGS = {
  remindersEnabled: true,
  reminderLead: 0, // minutes before the scheduled time: 0, 15 or 30
  speechLanguage: 'en', // en | kn | hi
  largeText: false,
  spokenReminders: false,
};

function storageAvailable() {
  try {
    const k = '__mindcare_test__';
    window.localStorage.setItem(k, '1');
    window.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

function readJSON(key) {
  try {
    const raw = window.localStorage.getItem(key);
    if (raw === null) return null;
    return JSON.parse(raw);
  } catch {
    return null; // missing or invalid JSON
  }
}

export function writeJSON(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

/* ---------------- Sanitizers (protect against invalid saved data) ---------------- */

function str(value, max = 500) {
  if (typeof value === 'string') return value.slice(0, max);
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  return '';
}

export function sanitizeProfile(raw) {
  const result = { ...DEFAULT_PROFILE };
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const key of Object.keys(DEFAULT_PROFILE)) {
      result[key] = str(raw[key], 1000);
    }
  }
  return result;
}

export function sanitizeSettings(raw) {
  const s = { ...DEFAULT_SETTINGS };
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    if (typeof raw.remindersEnabled === 'boolean') s.remindersEnabled = raw.remindersEnabled;
    if ([0, 15, 30].includes(Number(raw.reminderLead))) s.reminderLead = Number(raw.reminderLead);
    if (['en', 'kn', 'hi'].includes(raw.speechLanguage)) s.speechLanguage = raw.speechLanguage;
    if (typeof raw.largeText === 'boolean') s.largeText = raw.largeText;
    if (typeof raw.spokenReminders === 'boolean') s.spokenReminders = raw.spokenReminders;
  }
  return s;
}

export function sanitizeMedicine(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const name = str(raw.name, 100).trim();
  if (!name) return null;
  const times = Array.isArray(raw.times)
    ? sortTimes(raw.times.map((t) => normalizeTime(t)).filter(Boolean))
    : [];
  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : uid(),
    name,
    dosage: str(raw.dosage, 100),
    type: str(raw.type, 40) || 'Other',
    quantity: str(raw.quantity, 10),
    instructions: str(raw.instructions, 30),
    instructionsOther: str(raw.instructionsOther, 200),
    startDate: isValidDateStr(raw.startDate) ? raw.startDate : todayStr(),
    endDate: isValidDateStr(raw.endDate) ? raw.endDate : '',
    expiryDate: isValidDateStr(raw.expiryDate) ? raw.expiryDate : '',
    times,
    notes: str(raw.notes, 1000),
    createdAt: str(raw.createdAt, 40) || new Date().toISOString(),
  };
}

export function sanitizeHistoryItem(raw) {
  if (!raw || typeof raw !== 'object') return null;
  if (!['taken', 'skipped', 'snoozed'].includes(raw.status)) return null;
  if (!isValidDateStr(raw.date) || !normalizeTime(raw.time)) return null;
  if (typeof raw.medicineId !== 'string' || !raw.medicineId) return null;
  const time = normalizeTime(raw.time);
  const actionAt = new Date(raw.actionAt);
  const item = {
    id: typeof raw.id === 'string' && raw.id ? raw.id : uid(),
    medicineId: raw.medicineId,
    medicineName: str(raw.medicineName, 100) || 'Unknown medicine',
    dosage: str(raw.dosage, 100),
    instructions: str(raw.instructions, 200),
    date: raw.date,
    time,
    status: raw.status,
    actionAt: Number.isNaN(actionAt.getTime()) ? new Date().toISOString() : actionAt.toISOString(),
  };
  // Taken/skipped records are identified by their dose; "snoozed" entries are just a log.
  item.key =
    raw.status === 'snoozed' && typeof raw.key === 'string' && raw.key
      ? raw.key
      : doseKey(item.medicineId, item.date, item.time);
  return item;
}

/* ---------------- Load / clear ---------------- */

export function loadAll() {
  if (typeof window === 'undefined' || !storageAvailable()) {
    return {
      storageOk: false,
      profile: { ...DEFAULT_PROFILE },
      medicines: [],
      history: [],
      settings: { ...DEFAULT_SETTINGS },
      notified: [],
    };
  }
  const medsRaw = readJSON(KEYS.medicines);
  const histRaw = readJSON(KEYS.history);
  const notifiedRaw = readJSON(KEYS.notified);
  return {
    storageOk: true,
    profile: sanitizeProfile(readJSON(KEYS.profile)),
    medicines: Array.isArray(medsRaw) ? medsRaw.map(sanitizeMedicine).filter(Boolean) : [],
    history: Array.isArray(histRaw) ? histRaw.map(sanitizeHistoryItem).filter(Boolean) : [],
    settings: sanitizeSettings(readJSON(KEYS.settings)),
    notified: Array.isArray(notifiedRaw) ? notifiedRaw.filter((k) => typeof k === 'string') : [],
  };
}

export function clearStorage() {
  try {
    Object.values(KEYS).forEach((k) => window.localStorage.removeItem(k));
    return true;
  } catch {
    return false;
  }
}
