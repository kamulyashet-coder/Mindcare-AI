'use client';

import { useState } from 'react';
import { Save, UserRound } from 'lucide-react';
import { useApp } from './AppProvider';
import { Btn, Card, Field, PageHeader, inputCls } from './ui';
import { BLOOD_GROUPS, GENDERS, isValidPhone } from '@/lib/helpers';

function validate(f) {
  const e = {};
  if (!f.fullName.trim()) e.fullName = 'Enter your full name.';
  else if (f.fullName.trim().length > 100) e.fullName = 'Name must be 100 characters or fewer.';
  if (f.age !== '') {
    if (!/^\d{1,3}$/.test(String(f.age).trim()) || Number(f.age) > 120)
      e.age = 'Age must be a whole number from 0 to 120.';
  }
  if (f.phone.trim() && !isValidPhone(f.phone)) e.phone = 'Enter a valid phone number (7 to 15 digits).';
  if (f.emergencyPhone.trim() && !isValidPhone(f.emergencyPhone))
    e.emergencyPhone = 'Enter a valid phone number (7 to 15 digits).';
  if (f.emergencyPhone.trim() && !f.emergencyName.trim())
    e.emergencyName = 'Enter the name of the emergency contact.';
  ['allergies', 'conditions', 'notes'].forEach((k) => {
    if (f[k].length > 1000) e[k] = 'Please keep this under 1000 characters.';
  });
  return e;
}

export default function HealthProfile() {
  const { profile, saveProfile, toast } = useApp();
  const [form, setForm] = useState({ ...profile });
  const [errors, setErrors] = useState({});

  const set = (field) => (e) => setForm((f) => ({ ...f, [field]: e.target.value }));

  const onSubmit = (e) => {
    e.preventDefault();
    const found = validate(form);
    setErrors(found);
    if (Object.keys(found).length > 0) {
      toast('Please fix the highlighted fields.', 'error');
      return;
    }
    saveProfile({
      ...form,
      fullName: form.fullName.trim(),
      age: String(form.age).trim(),
      phone: form.phone.trim(),
      emergencyName: form.emergencyName.trim(),
      emergencyPhone: form.emergencyPhone.trim(),
      allergies: form.allergies.trim(),
      conditions: form.conditions.trim(),
      notes: form.notes.trim(),
    });
  };

  return (
    <div className="space-y-6">
      <PageHeader icon={UserRound} title="Health profile" subtitle="Your details are stored only in this browser." />
      <form onSubmit={onSubmit} noValidate className="space-y-6">
        <Card className="grid gap-5 md:grid-cols-2">
          <Field label="Full name" htmlFor="fullName" error={errors.fullName} required className="md:col-span-2">
            <input id="fullName" value={form.fullName} onChange={set('fullName')} className={inputCls(errors.fullName)} maxLength={100} autoComplete="name" />
          </Field>
          <Field label="Age" htmlFor="age" error={errors.age}>
            <input id="age" inputMode="numeric" value={form.age} onChange={set('age')} className={inputCls(errors.age)} maxLength={3} />
          </Field>
          <Field label="Gender (optional)" htmlFor="gender">
            <select id="gender" value={form.gender} onChange={set('gender')} className={inputCls(false)}>
              <option value="">Not specified</option>
              {GENDERS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </Field>
          <Field label="Phone number" htmlFor="phone" error={errors.phone}>
            <input id="phone" type="tel" value={form.phone} onChange={set('phone')} className={inputCls(errors.phone)} autoComplete="tel" />
          </Field>
          <Field label="Blood group (optional)" htmlFor="bloodGroup">
            <select id="bloodGroup" value={form.bloodGroup} onChange={set('bloodGroup')} className={inputCls(false)}>
              <option value="">Not specified</option>
              {BLOOD_GROUPS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </Field>
        </Card>

        <Card className="grid gap-5">
          <Field label="Known allergies" htmlFor="allergies" error={errors.allergies} hint="For example: penicillin, peanuts. Write “None” if you have none.">
            <textarea id="allergies" rows={2} value={form.allergies} onChange={set('allergies')} className={inputCls(errors.allergies)} />
          </Field>
          <Field label="Existing health conditions" htmlFor="conditions" error={errors.conditions}>
            <textarea id="conditions" rows={2} value={form.conditions} onChange={set('conditions')} className={inputCls(errors.conditions)} />
          </Field>
          <Field label="Additional medical notes" htmlFor="notes" error={errors.notes}>
            <textarea id="notes" rows={3} value={form.notes} onChange={set('notes')} className={inputCls(errors.notes)} />
          </Field>
        </Card>

        <Card className="grid gap-5 md:grid-cols-2">
          <h2 className="text-lg font-bold text-slate-900 md:col-span-2">Emergency contact</h2>
          <Field label="Contact name" htmlFor="emergencyName" error={errors.emergencyName}>
            <input id="emergencyName" value={form.emergencyName} onChange={set('emergencyName')} className={inputCls(errors.emergencyName)} maxLength={100} />
          </Field>
          <Field label="Contact phone number" htmlFor="emergencyPhone" error={errors.emergencyPhone}>
            <input id="emergencyPhone" type="tel" value={form.emergencyPhone} onChange={set('emergencyPhone')} className={inputCls(errors.emergencyPhone)} />
          </Field>
        </Card>

        <Btn type="submit">
          <Save className="h-5 w-5" aria-hidden="true" /> Save profile
        </Btn>
      </form>
    </div>
  );
}
