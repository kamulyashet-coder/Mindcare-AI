'use client';

import { useMemo, useState } from 'react';
import { Check, History, Search, SkipForward, Undo2 } from 'lucide-react';
import { useApp } from './AppProvider';
import { Badge, Btn, Card, EmptyState, PageHeader, STATUS_TONES, inputCls } from './ui';
import {
  STATUS_LABELS,
  addDays,
  buildDoses,
  formatDate,
  formatDateTime,
  summarizeDoses,
} from '@/lib/helpers';

const PRESETS = [
  { id: 'today', label: 'Today' },
  { id: '7', label: 'Last 7 days' },
  { id: '30', label: 'Last 30 days' },
  { id: 'all', label: 'All time' },
];

const STATUS_FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'taken', label: 'Taken' },
  { id: 'skipped', label: 'Skipped' },
  { id: 'missed', label: 'Missed' },
  { id: 'upcoming', label: 'Upcoming' },
  { id: 'snoozed', label: 'Reminded later' },
];

const MAX_RANGE_DAYS = 366;

function recordToRow(h) {
  return {
    rowId: h.id,
    key: h.key,
    date: h.date,
    time: h.time,
    name: h.medicineName,
    dosage: h.dosage,
    status: h.status,
    record: h,
    dose: null,
  };
}

export default function MedicineHistory() {
  const { medicines, history, historyMap, todayDate, now, recordDose, undoDose } = useApp();
  const [preset, setPreset] = useState('7');
  const [from, setFrom] = useState(addDays(todayDate, -6));
  const [to, setTo] = useState(todayDate);
  const [status, setStatus] = useState('all');
  const [query, setQuery] = useState('');

  const applyPreset = (id) => {
    setPreset(id);
    setTo(todayDate);
    if (id === 'today') setFrom(todayDate);
    else if (id === '7') setFrom(addDays(todayDate, -6));
    else if (id === '30') setFrom(addDays(todayDate, -29));
    else {
      const dates = [...medicines.map((m) => m.startDate), ...history.map((h) => h.date)].filter(Boolean);
      const earliest = dates.length ? dates.sort()[0] : todayDate;
      const limit = addDays(todayDate, -(MAX_RANGE_DAYS - 1));
      setFrom(earliest < limit ? limit : earliest);
    }
  };

  const rangeError = useMemo(() => {
    if (!from || !to) return 'Choose both a start and an end date.';
    if (from > to) return 'The start date must be on or before the end date.';
    const span = Math.round((new Date(`${to}T00:00:00`) - new Date(`${from}T00:00:00`)) / 86400000) + 1;
    if (span > MAX_RANGE_DAYS) return `Please choose a range of up to ${MAX_RANGE_DAYS} days.`;
    return '';
  }, [from, to]);

  const rows = useMemo(() => {
    if (rangeError) return [];
    const out = [];
    const seen = new Set();
    for (let d = from; d <= to; d = addDays(d, 1)) {
      for (const dose of buildDoses(medicines, historyMap, d, now)) {
        seen.add(dose.key);
        out.push({
          rowId: dose.key,
          key: dose.key,
          date: dose.date,
          time: dose.time,
          name: dose.name,
          dosage: dose.dosage,
          status: dose.status,
          record: dose.record,
          dose,
        });
      }
    }
    // Records whose medicine or time no longer exists, and "remind me later" entries.
    for (const h of history) {
      if (h.date < from || h.date > to) continue;
      if (h.status !== 'snoozed' && seen.has(h.key)) continue;
      out.push(recordToRow(h));
    }
    out.sort((a, b) => (a.date === b.date ? b.time.localeCompare(a.time) : b.date.localeCompare(a.date)));
    return out;
  }, [rangeError, from, to, medicines, historyMap, history, now]);

  const searched = rows.filter((r) => r.name.toLowerCase().includes(query.trim().toLowerCase()));
  const summary = summarizeDoses(searched.filter((r) => r.status !== 'snoozed'));
  const visible = searched.filter((r) => {
    if (status === 'all') return true;
    if (status === 'upcoming') return r.status === 'upcoming' || r.status === 'due';
    return r.status === status;
  });

  return (
    <div className="space-y-6">
      <PageHeader icon={History} title="Medicine history" subtitle="See what you took, skipped or missed." />

      <Card className="space-y-4">
        <div className="flex flex-wrap gap-2" role="group" aria-label="Date presets">
          {PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              aria-pressed={preset === p.id}
              onClick={() => applyPreset(p.id)}
              className={`rounded-full px-4 py-2 font-semibold ring-1 transition ${
                preset === p.id ? 'bg-sky-600 text-white ring-sky-600' : 'bg-white text-slate-700 ring-slate-300 hover:bg-sky-50'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-4">
          <div>
            <label htmlFor="h-from" className="mb-1.5 block font-semibold text-slate-700">From</label>
            <input id="h-from" type="date" value={from} max={to || undefined} onChange={(e) => { setPreset('custom'); setFrom(e.target.value); }} className={inputCls(rangeError)} />
          </div>
          <div>
            <label htmlFor="h-to" className="mb-1.5 block font-semibold text-slate-700">To</label>
            <input id="h-to" type="date" value={to} min={from || undefined} onChange={(e) => { setPreset('custom'); setTo(e.target.value); }} className={inputCls(rangeError)} />
          </div>
          <div>
            <label htmlFor="h-status" className="mb-1.5 block font-semibold text-slate-700">Status</label>
            <select id="h-status" value={status} onChange={(e) => setStatus(e.target.value)} className={inputCls(false)}>
              {STATUS_FILTERS.map((s) => (
                <option key={s.id} value={s.id}>{s.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="h-query" className="mb-1.5 block font-semibold text-slate-700">Medicine</label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input id="h-query" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name" className={`${inputCls(false)} pl-10`} />
            </div>
          </div>
        </div>
        {rangeError && (
          <p role="alert" className="font-medium text-rose-700">{rangeError}</p>
        )}
      </Card>

      {!rangeError && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            ['Taken', summary.taken, 'text-emerald-700'],
            ['Skipped', summary.skipped, 'text-slate-700'],
            ['Missed', summary.missed, 'text-rose-700'],
            ['Taken (of scheduled)', `${summary.percent}%`, 'text-sky-700'],
          ].map(([label, value, tone]) => (
            <div key={label} className="rounded-2xl bg-white p-4 shadow-md shadow-sky-100/60 ring-1 ring-slate-100">
              <p className={`text-3xl font-bold ${tone}`}>{value}</p>
              <p className="text-sm font-medium text-slate-600">{label}</p>
            </div>
          ))}
        </div>
      )}

      {!rangeError && visible.length === 0 ? (
        <EmptyState
          icon={History}
          title="No records for these filters"
          text={medicines.length === 0 && history.length === 0 ? 'Add a medicine and mark doses as taken or skipped to build your history.' : 'Try a wider date range or another status.'}
        />
      ) : (
        !rangeError && (
          <ul className="space-y-2">
            {visible.map((r) => {
              const pending = r.dose && !r.record && r.status !== 'snoozed';
              return (
                <li key={r.rowId} className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
                  <div className="w-36 shrink-0">
                    <p className="font-semibold text-slate-900">{formatDate(r.date)}</p>
                    <p className="text-sm text-slate-600">Scheduled {r.time}</p>
                  </div>
                  <div className="min-w-0 flex-1 basis-40">
                    <p className="break-words font-semibold text-slate-900">{r.name}</p>
                    <p className="text-sm text-slate-600">{r.dosage}</p>
                    {r.record && (
                      <p className="text-xs text-slate-500">
                        {r.status === 'snoozed' ? 'Reminder postponed on' : 'Marked on'} {formatDateTime(r.record.actionAt)}
                      </p>
                    )}
                  </div>
                  <Badge tone={STATUS_TONES[r.status]}>{STATUS_LABELS[r.status]}</Badge>
                  <div className="flex gap-2">
                    {pending && (
                      <>
                        <Btn size="sm" variant="success" onClick={() => recordDose(r.dose, 'taken')} aria-label={`Mark ${r.name} on ${r.date} at ${r.time} as taken`}>
                          <Check className="h-4 w-4" aria-hidden="true" /> Taken
                        </Btn>
                        <Btn size="sm" variant="secondary" onClick={() => recordDose(r.dose, 'skipped')} aria-label={`Skip ${r.name} on ${r.date} at ${r.time}`}>
                          <SkipForward className="h-4 w-4" aria-hidden="true" /> Skip
                        </Btn>
                      </>
                    )}
                    {r.record && r.status !== 'snoozed' && (
                      <Btn size="sm" variant="ghost" onClick={() => undoDose(r.key)} aria-label={`Undo record for ${r.name} on ${r.date} at ${r.time}`}>
                        <Undo2 className="h-4 w-4" aria-hidden="true" /> Undo
                      </Btn>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )
      )}
      <p className="text-sm text-slate-600">
        Missed doses are only recorded. MindCare AI does not suggest replacement or double doses. If
        you miss a dose, ask your doctor or pharmacist what to do.
      </p>
    </div>
  );
}
