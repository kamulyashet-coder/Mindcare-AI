'use client';

import { useState } from 'react';
import { ArrowLeft, Clock, PlusCircle, Save, X } from 'lucide-react';
import { useApp } from './AppProvider';
import { Btn, Card, Field, PageHeader, inputCls } from './ui';
import {
  INSTRUCTION_OPTIONS,
  MEDICINE_TYPES,
  isValidDateStr,
  parseTimeList,
  sortTimes,
  todayStr,
} from '@/lib/helpers';

const PRESET_TIMES = [
  { label: 'Morning 08:00', value: '08:00' },
  { label: 'Afternoon 14:00', value: '14:00' },
  { label: 'Night 20:00', value: '20:00' },
];

function initialForm(editing, draft) {
  if (editing) {
    return {
      name: editing.name,
      dosage: editing.dosage,
      type: editing.type,
      quantity: editing.quantity,
      instructions: editing.instructions,
      instructionsOther: editing.instructionsOther,
      startDate: editing.startDate,
      endDate: editing.endDate,
      expiryDate: editing.expiryDate,
      notes: editing.notes,
      times: [...editing.times],
    };
  }
  return {
    name: draft?.name || '',
    dosage: '',
    type: 'Tablet',
    quantity: '',
    instructions: '',
    instructionsOther: '',
    startDate: todayStr(),
    endDate: '',
    expiryDate: '',
    notes: '',
    times: draft?.times ? sortTimes(draft.times) : [],
  };
}

function validate(f) {
  const e = {};
  const name = f.name.trim();
  if (!name) e.name = 'Enter the medicine name.';
  else if (name.length < 2) e.name = 'The name must be at least 2 characters.';
  else if (name.length > 100) e.name = 'The name must be 100 characters or fewer.';

  const dosage = f.dosage.trim();
  if (!dosage) e.dosage = 'Enter the dosage or strength, for example 500 mg.';
  else if (dosage.length > 100) e.dosage = 'Dosage must be 100 characters or fewer.';

  if (!MEDICINE_TYPES.includes(f.type)) e.type = 'Choose a medicine type.';

  const qty = String(f.quantity).trim();
  if (!qty) e.quantity = 'Enter how many units you have.';
  else if (!/^\d+$/.test(qty) || Number(qty) < 1 || Number(qty) > 100000)
    e.quantity = 'Quantity must be a whole number from 1 to 100000.';

  if (!f.instructions) e.instructions = 'Choose when to take this medicine.';
  else if (f.instructions === 'other' && !f.instructionsOther.trim())
    e.instructionsOther = 'Write the instructions.';
  else if (f.instructionsOther.length > 200) e.instructionsOther = 'Keep instructions under 200 characters.';

  if (!f.startDate) e.startDate = 'Choose a start date.';
  else if (!isValidDateStr(f.startDate)) e.startDate = 'Enter a valid start date.';

  if (f.endDate) {
    if (!isValidDateStr(f.endDate)) e.endDate = 'Enter a valid end date.';
    else if (isValidDateStr(f.startDate) && f.endDate < f.startDate)
      e.endDate = 'The end date cannot be before the start date.';
  }

  if (!f.expiryDate) e.expiryDate = 'Enter the expiry date printed on the pack.';
  else if (!isValidDateStr(f.expiryDate)) e.expiryDate = 'Enter a valid expiry date.';

  if (f.times.length === 0) e.times = 'Add at least one reminder time, for example 08:00.';
  else if (f.times.length > 12) e.times = 'You can add up to 12 reminder times.';

  if (f.notes.length > 500) e.notes = 'Notes must be 500 characters or fewer.';
  return e;
}

export default function MedicineForm() {
  const { medicines, editingId, formDraft, saveMedicine, navigate } = useApp();
  const editing = editingId ? medicines.find((m) => m.id === editingId) : null;

  const [form, setForm] = useState(() => initialForm(editing, formDraft));
  const [timeInput, setTimeInput] = useState('');
  const [errors, setErrors] = useState({});

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const addTimes = (text) => {
    const { valid, invalid } = parseTimeList(text);
    if (invalid.length > 0) {
      setErrors((er) => ({
        ...er,
        times: `“${invalid[0]}” is not a valid time. Use 24-hour format, for example 08:00 or 20:30.`,
      }));
      return;
    }
    if (valid.length === 0) {
      setErrors((er) => ({ ...er, times: 'Type a time such as 08:00, then press Add time.' }));
      return;
    }
    setForm((f) => ({ ...f, times: sortTimes([...f.times, ...valid]) }));
    setTimeInput('');
    setErrors((er) => {
      const { times, ...rest } = er;
      return rest;
    });
  };

  const togglePreset = (value) => {
    setForm((f) => ({
      ...f,
      times: f.times.includes(value) ? f.times.filter((t) => t !== value) : sortTimes([...f.times, value]),
    }));
    setErrors((er) => {
      const { times, ...rest } = er;
      return rest;
    });
  };

  const removeTime = (t) => setForm((f) => ({ ...f, times: f.times.filter((x) => x !== t) }));

  const onSubmit = (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      requestAnimationFrame(() => document.getElementById('form-errors')?.focus());
      return;
    }
    saveMedicine(
      {
        name: form.name.trim(),
        dosage: form.dosage.trim(),
        type: form.type,
        quantity: String(form.quantity).trim(),
        instructions: form.instructions,
        instructionsOther: form.instructions === 'other' ? form.instructionsOther.trim() : '',
        startDate: form.startDate,
        endDate: form.endDate,
        expiryDate: form.expiryDate,
        times: sortTimes(form.times),
        notes: form.notes.trim(),
      },
      editing ? editing.id : null
    );
    navigate('medicines');
  };

  const errorCount = Object.keys(errors).length;
  const alreadyExpired = form.expiryDate && isValidDateStr(form.expiryDate) && form.expiryDate < todayStr();

  return (
    <div className="space-y-6">
      <PageHeader
        icon={PlusCircle}
        title={editing ? 'Edit medicine' : 'Add medicine'}
        subtitle="Enter the details exactly as written on your prescription or pack."
      />

      <form onSubmit={onSubmit} noValidate className="space-y-6">
        {errorCount > 0 && (
          <div
            id="form-errors"
            tabIndex={-1}
            role="alert"
            className="rounded-2xl border border-rose-300 bg-rose-50 p-4 font-medium text-rose-900"
          >
            Please fix the {errorCount} highlighted field{errorCount === 1 ? '' : 's'} below.
          </div>
        )}

        <Card className="grid gap-5 md:grid-cols-2">
          <Field label="Medicine name" htmlFor="name" error={errors.name} required className="md:col-span-2">
            <input id="name" value={form.name} onChange={set('name')} className={inputCls(errors.name)} placeholder="e.g. Paracetamol" maxLength={100} aria-invalid={Boolean(errors.name)} />
          </Field>
          <Field label="Dosage or strength" htmlFor="dosage" error={errors.dosage} required hint="Copy it from your prescription. MindCare AI never suggests doses.">
            <input id="dosage" value={form.dosage} onChange={set('dosage')} className={inputCls(errors.dosage)} placeholder="e.g. 500 mg, 1 tablet, 5 ml" maxLength={100} aria-invalid={Boolean(errors.dosage)} />
          </Field>
          <Field label="Medicine type" htmlFor="type" error={errors.type} required>
            <select id="type" value={form.type} onChange={set('type')} className={inputCls(errors.type)}>
              {MEDICINE_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Quantity in stock" htmlFor="quantity" error={errors.quantity} required>
            <input id="quantity" inputMode="numeric" value={form.quantity} onChange={set('quantity')} className={inputCls(errors.quantity)} placeholder="e.g. 30" aria-invalid={Boolean(errors.quantity)} />
          </Field>
          <Field label="When to take it" htmlFor="instructions" error={errors.instructions} required>
            <select id="instructions" value={form.instructions} onChange={set('instructions')} className={inputCls(errors.instructions)} aria-invalid={Boolean(errors.instructions)}>
              <option value="">Choose…</option>
              {INSTRUCTION_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Field>
          {form.instructions === 'other' && (
            <Field label="Write the instructions" htmlFor="instructionsOther" error={errors.instructionsOther} required className="md:col-span-2">
              <input id="instructionsOther" value={form.instructionsOther} onChange={set('instructionsOther')} className={inputCls(errors.instructionsOther)} maxLength={200} placeholder="As written by your doctor" />
            </Field>
          )}
        </Card>

        <Card className="grid gap-5 md:grid-cols-3">
          <Field label="Start date" htmlFor="startDate" error={errors.startDate} required>
            <input id="startDate" type="date" value={form.startDate} onChange={set('startDate')} className={inputCls(errors.startDate)} />
          </Field>
          <Field label="End date" htmlFor="endDate" error={errors.endDate} hint="Leave empty if there is no end date.">
            <input id="endDate" type="date" value={form.endDate} min={form.startDate || undefined} onChange={set('endDate')} className={inputCls(errors.endDate)} />
          </Field>
          <Field label="Expiry date" htmlFor="expiryDate" error={errors.expiryDate} required hint="Printed on the pack.">
            <input id="expiryDate" type="date" value={form.expiryDate} onChange={set('expiryDate')} className={inputCls(errors.expiryDate)} />
          </Field>
          {alreadyExpired && (
            <p className="rounded-xl bg-amber-50 p-3 text-sm font-medium text-amber-900 md:col-span-3">
              This expiry date has passed. The medicine will be saved as expired and no reminders will
              be created for it. Do not use expired medicines.
            </p>
          )}
        </Card>

        <Card>
          <h2 className="mb-1 flex items-center gap-2 text-lg font-bold text-slate-900">
            <Clock className="h-5 w-5 text-sky-600" aria-hidden="true" /> Reminder times
          </h2>
          <p className="mb-3 text-sm text-slate-600">
            Use 24-hour format, for example 08:00, 14:00 and 20:00. You can type several times
            separated by commas.
          </p>
          <div className="flex flex-wrap gap-2">
            {PRESET_TIMES.map((p) => {
              const on = form.times.includes(p.value);
              return (
                <button
                  key={p.value}
                  type="button"
                  aria-pressed={on}
                  onClick={() => togglePreset(p.value)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold ring-1 transition ${
                    on ? 'bg-sky-600 text-white ring-sky-600' : 'bg-white text-slate-700 ring-slate-300 hover:bg-sky-50'
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <label htmlFor="timeInput" className="sr-only">
              Reminder time in 24-hour format
            </label>
            <input
              id="timeInput"
              value={timeInput}
              onChange={(e) => setTimeInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addTimes(timeInput);
                }
              }}
              placeholder="08:00"
              inputMode="numeric"
              className={`${inputCls(errors.times)} max-w-xs`}
              aria-invalid={Boolean(errors.times)}
            />
            <Btn variant="soft" onClick={() => addTimes(timeInput)}>
              <PlusCircle className="h-5 w-5" aria-hidden="true" /> Add time
            </Btn>
          </div>
          {errors.times && (
            <p className="mt-2 text-sm font-medium text-rose-700" role="alert">
              {errors.times}
            </p>
          )}
          {form.times.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2" aria-label="Chosen reminder times">
              {form.times.map((t) => (
                <li key={t} className="flex items-center gap-1 rounded-full bg-emerald-100 py-1.5 pl-4 pr-2 font-semibold text-emerald-900">
                  {t}
                  <button type="button" onClick={() => removeTime(t)} aria-label={`Remove ${t}`} className="rounded-full p-1 hover:bg-emerald-200">
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card>
          <Field label="Additional notes" htmlFor="notes" error={errors.notes} hint="Optional. For example the doctor’s name or the reason for the medicine.">
            <textarea id="notes" rows={3} value={form.notes} onChange={set('notes')} className={inputCls(errors.notes)} maxLength={500} />
          </Field>
        </Card>

        <div className="flex flex-wrap gap-3">
          <Btn type="submit">
            <Save className="h-5 w-5" aria-hidden="true" /> {editing ? 'Save changes' : 'Save medicine'}
          </Btn>
          <Btn variant="secondary" onClick={() => navigate('medicines')}>
            <ArrowLeft className="h-5 w-5" aria-hidden="true" /> Cancel
          </Btn>
        </div>
      </form>
    </div>
  );
}
