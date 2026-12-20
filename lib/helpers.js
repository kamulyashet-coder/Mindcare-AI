// Shared constants and pure helper functions (no React, no browser APIs).

export const MEDICINE_TYPES = [
  'Tablet',
  'Capsule',
  'Syrup',
  'Injection',
  'Drops',
  'Ointment / Cream',
  'Inhaler',
  'Powder',
  'Other',
];

export const INSTRUCTION_OPTIONS = [
  { value: 'before_food', label: 'Before food' },
  { value: 'after_food', label: 'After food' },
  { value: 'with_food', label: 'With food' },
  { value: 'empty_stomach', label: 'On an empty stomach' },
  { value: 'bedtime', label: 'At bedtime' },
  { value: 'other', label: 'Other instructions' },
];

export const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
export const GENDERS = ['Male', 'Female', 'Other', 'Prefer not to say'];

export const STATUS_LABELS = {
  taken: 'Taken',
  skipped: 'Skipped',
  missed: 'Missed',
  due: 'Due now',
  upcoming: 'Upcoming',
  snoozed: 'Reminded later',
};

// A dose that is overdue by more than this many minutes counts as "missed".
export const DUE_GRACE_MINUTES = 120;

/* ---------------- Dates and times ---------------- */

export function pad(n) {
  return String(n).padStart(2, '0');
}

export function toDateStr(d) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function todayStr(now = new Date()) {
  return toDateStr(now);
}

// Parses "YYYY-MM-DD" into a local Date. Returns null when invalid.
export function parseDate(str) {
  if (typeof str !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const da = Number(m[3]);
  const d = new Date(y, mo - 1, da);
  if (d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== da) return null;
  return d;
}

export function isValidDateStr(str) {
  return parseDate(str) !== null;
}

export function addDays(str, n) {
  const d = parseDate(str);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}

// Number of days from a to b (b - a).
export function daysBetween(a, b) {
  return Math.round((parseDate(b) - parseDate(a)) / 86400000);
}

export function formatDate(str) {
  const d = parseDate(str);
  if (!d) return '—';
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatWeekday(str) {
  const d = parseDate(str);
  if (!d) return '';
  return d.toLocaleDateString(undefined, { weekday: 'short' });
}

export function formatDateTime(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

export function getGreeting(now = new Date()) {
  const h = now.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

// 24-hour time such as 08:00 or 8:00 (normalised to 08:00).
const TIME_RE = /^([01]?\d|2[0-3]):([0-5]\d)$/;

export function normalizeTime(value) {
  const m = TIME_RE.exec(String(value).trim());
  return m ? `${pad(Number(m[1]))}:${m[2]}` : null;
}

// Turns "08:00, 14:00 20:30" into { valid: [...], invalid: [...] }.
export function parseTimeList(text) {
  const tokens = String(text).split(/[,\s;]+/).filter(Boolean);
  const valid = [];
  const invalid = [];
  for (const token of tokens) {
    const t = normalizeTime(token);
    if (t) valid.push(t);
    else invalid.push(token);
  }
  return { valid, invalid };
}

export function sortTimes(times) {
  return [...new Set(times)].sort();
}

/* ---------------- Misc ---------------- */

export function uid() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export function isValidPhone(value) {
  const v = String(value).trim();
  if (!/^\+?[0-9\s\-()]{7,20}$/.test(v)) return false;
  const digits = v.replace(/\D/g, '');
  return digits.length >= 7 && digits.length <= 15;
}

export function instructionText(med) {
  if (med.instructions === 'other') return med.instructionsOther || 'Other instructions';
  const o = INSTRUCTION_OPTIONS.find((i) => i.value === med.instructions);
  return o ? o.label : 'No special instructions';
}

/* ---------------- Medicine status and expiry ---------------- */

// 'expired' (past expiry date) | 'completed' (past end date) | 'active'
export function getMedicineStatus(med, today) {
  if (med.expiryDate && med.expiryDate < today) return 'expired';
  if (med.endDate && med.endDate < today) return 'completed';
  return 'active';
}

// Returns null when there is no expiry date.
export function getExpiryInfo(med, today) {
  if (!med.expiryDate) return null;
  const days = daysBetween(today, med.expiryDate);
  let state = 'ok';
  if (days < 0) state = 'expired';
  else if (days <= 30) state = 'soon';
  return { days, state };
}

export function expiryLabel(info) {
  if (!info) return '';
  if (info.days < 0) {
    const n = Math.abs(info.days);
    return `Expired ${n} day${n === 1 ? '' : 's'} ago`;
  }
  if (info.days === 0) return 'Expires today';
  return `Expires in ${info.days} day${info.days === 1 ? '' : 's'}`;
}

/* ---------------- Doses ---------------- */

export function doseKey(medicineId, date, time) {
  return `${medicineId}|${date}|${time}`;
}

export function dateTimeFromParts(dateStr, time) {
  const d = parseDate(dateStr);
  const [h, m] = time.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return d;
}

// Is this medicine scheduled on the given day? No doses are scheduled after the expiry date.
export function isScheduledOn(med, dateStr) {
  if (!med.startDate || dateStr < med.startDate) return false;
  if (med.endDate && dateStr > med.endDate) return false;
  if (med.expiryDate && dateStr > med.expiryDate) return false;
  return true;
}

// Builds every scheduled dose for one day, with a status:
// taken | skipped (from a saved record) or upcoming | due | missed (calculated).
export function buildDoses(medicines, historyMap, dateStr, now = new Date()) {
  const doses = [];
  for (const med of medicines) {
    if (!isScheduledOn(med, dateStr)) continue;
    for (const time of med.times) {
      const key = doseKey(med.id, dateStr, time);
      const record = historyMap.get(key) || null;
      const scheduledAt = dateTimeFromParts(dateStr, time);
      let status;
      if (record) {
        status = record.status;
      } else {
        const diffMinutes = (now.getTime() - scheduledAt.getTime()) / 60000;
        if (diffMinutes < 0) status = 'upcoming';
        else if (diffMinutes <= DUE_GRACE_MINUTES) status = 'due';
        else status = 'missed';
      }
      doses.push({
        key,
        medicineId: med.id,
        medicine: med,
        name: med.name,
        dosage: med.dosage,
        instructions: instructionText(med),
        date: dateStr,
        time,
        status,
        record,
        scheduledAt,
      });
    }
  }
  doses.sort((a, b) => a.scheduledAt - b.scheduledAt || a.name.localeCompare(b.name));
  return doses;
}

export function summarizeDoses(doses) {
  const s = { total: doses.length, taken: 0, skipped: 0, missed: 0, due: 0, upcoming: 0 };
  for (const d of doses) {
    if (d.status in s) s[d.status] += 1;
  }
  s.pending = s.due + s.upcoming;
  s.percent = s.total ? Math.round((s.taken / s.total) * 100) : 0;
  return s;
}
