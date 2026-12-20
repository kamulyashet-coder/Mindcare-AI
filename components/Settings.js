'use client';

import { useEffect, useState } from 'react';
import { Bell, BellOff, Settings as SettingsIcon, Trash2, Volume2 } from 'lucide-react';
import { useApp } from './AppProvider';
import { Btn, Card, ConfirmDialog, PageHeader, Toggle, inputCls } from './ui';
import { notificationsSupported, showNotification } from '@/lib/reminders';
import {
  SPEECH_LANGUAGES,
  hasVoiceFor,
  recognitionSupported,
  reminderSpeech,
  speak,
  speechSynthesisSupported,
} from '@/lib/speech';

const LEAD_OPTIONS = [
  { value: 0, label: 'At the scheduled time' },
  { value: 15, label: '15 minutes before' },
  { value: 30, label: '30 minutes before' },
];

export default function Settings() {
  const { settings, updateSettings, permission, enableNotifications, clearAllData, toast } = useApp();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [voice, setVoice] = useState({ synthesis: true, recognition: true, hasVoice: true });

  useEffect(() => {
    const update = () =>
      setVoice({
        synthesis: speechSynthesisSupported(),
        recognition: recognitionSupported(),
        hasVoice: hasVoiceFor(settings.speechLanguage),
      });
    update();
    if (!speechSynthesisSupported()) return undefined;
    window.speechSynthesis.addEventListener('voiceschanged', update);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', update);
  }, [settings.speechLanguage]);

  const testNotification = () => {
    const ok = showNotification('MindCare AI test', 'Notifications are working. Keep this page open for reminders.', 'mindcare-test');
    if (ok) toast('Test notification sent.');
    else toast('A system notification could not be shown. In-app reminder alerts still work.', 'error');
  };

  const testVoice = () => {
    const sample = {
      name: 'Paracetamol',
      dosage: '500 mg',
      time: '08:00',
      early: false,
      medicine: { instructions: 'after_food' },
    };
    if (!speak(reminderSpeech(sample, settings.speechLanguage), settings.speechLanguage, { interrupt: true })) {
      toast('Spoken reminders are not supported in this browser.', 'error');
    }
  };

  const permissionText = !notificationsSupported() || permission === 'unsupported'
    ? 'This browser does not support notifications. In-app alerts will still appear.'
    : permission === 'granted'
    ? 'Notifications are allowed.'
    : permission === 'denied'
    ? 'Notifications are blocked. To allow them, open your browser’s site settings for this page and set Notifications to Allow, then reload.'
    : 'Notifications have not been allowed yet.';

  return (
    <div className="space-y-6">
      <PageHeader icon={SettingsIcon} title="Settings" subtitle="Reminders, voice, accessibility and your data." />

      <Card>
        <h2 className="text-lg font-bold text-slate-900">Reminders</h2>
        <Toggle id="reminders" checked={settings.remindersEnabled} onChange={(v) => { updateSettings({ remindersEnabled: v }); toast(v ? 'Reminders turned on.' : 'Reminders turned off.', 'info'); }} label="Medicine reminders" description="Show alerts and notifications when a dose is due." />
        <fieldset className="border-t border-slate-100 py-3">
          <legend className="font-semibold text-slate-800">Remind me</legend>
          <div className="mt-2 space-y-2">
            {LEAD_OPTIONS.map((o) => (
              <label key={o.value} className="flex cursor-pointer items-center gap-3 rounded-xl p-2 hover:bg-sky-50">
                <input type="radio" name="lead" className="h-5 w-5 accent-sky-600" checked={settings.reminderLead === o.value} onChange={() => { updateSettings({ reminderLead: o.value }); toast('Reminder timing saved.'); }} />
                <span>{o.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <p className="rounded-xl bg-sky-50 p-3 text-sm text-sky-900">
          Reminders only work while MindCare AI is open in a supported browser tab. They will not
          work if the browser is closed or the device is switched off. Browser notifications also
          need your permission.
        </p>
      </Card>

      <Card>
        <h2 className="mb-2 flex items-center gap-2 text-lg font-bold text-slate-900">
          {permission === 'granted' ? <Bell className="h-5 w-5 text-emerald-600" aria-hidden="true" /> : <BellOff className="h-5 w-5 text-slate-500" aria-hidden="true" />}
          Notification permission
        </h2>
        <p className="mb-3 text-slate-700">{permissionText}</p>
        <div className="flex flex-wrap gap-3">
          {permission === 'default' && (
            <Btn onClick={enableNotifications}>
              <Bell className="h-5 w-5" aria-hidden="true" /> Allow notifications
            </Btn>
          )}
          {permission === 'granted' && (
            <Btn variant="secondary" onClick={testNotification}>
              Send test notification
            </Btn>
          )}
        </div>
      </Card>

      <Card>
        <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
          <Volume2 className="h-5 w-5 text-violet-600" aria-hidden="true" /> Voice
        </h2>
        <div className="py-3">
          <label htmlFor="speech-lang" className="mb-1.5 block font-semibold text-slate-800">
            Speech language
          </label>
          <select id="speech-lang" value={settings.speechLanguage} onChange={(e) => { updateSettings({ speechLanguage: e.target.value }); toast('Speech language saved.'); }} className={`${inputCls(false)} max-w-sm`}>
            {Object.entries(SPEECH_LANGUAGES).map(([key, l]) => (
              <option key={key} value={key}>{l.label}</option>
            ))}
          </select>
          {voice.synthesis && !voice.hasVoice && (
            <p className="mt-2 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">
              No voice for this language was found on this device, so spoken text may be silent or
              read in another voice. Install a voice in your device’s text-to-speech settings.
            </p>
          )}
          {!voice.recognition && (
            <p className="mt-2 text-sm text-slate-600">Voice input is not supported in this browser. Typing and buttons work as usual.</p>
          )}
        </div>
        <Toggle id="spoken" checked={settings.spokenReminders} onChange={(v) => { updateSettings({ spokenReminders: v }); toast(v ? 'Spoken reminders turned on.' : 'Spoken reminders turned off.', 'info'); }} label="Spoken reminders" description={voice.synthesis ? 'Read each reminder aloud. Some browsers only allow sound after you have used the page.' : 'Not supported in this browser.'} />
        <Btn variant="secondary" onClick={testVoice} disabled={!voice.synthesis}>
          <Volume2 className="h-5 w-5" aria-hidden="true" /> Play a sample reminder
        </Btn>
      </Card>

      <Card>
        <h2 className="text-lg font-bold text-slate-900">Accessibility</h2>
        <Toggle id="large" checked={settings.largeText} onChange={(v) => { updateSettings({ largeText: v }); toast(v ? 'Larger text turned on.' : 'Larger text turned off.', 'info'); }} label="Larger text" description="Makes text and buttons bigger across the app." />
      </Card>

      <Card className="border border-rose-100">
        <h2 className="text-lg font-bold text-slate-900">Your data</h2>
        <p className="mb-3 text-slate-700">
          Everything is saved only in this browser. Clearing it removes your profile, medicines,
          history and settings from this device. This cannot be undone.
        </p>
        <Btn variant="danger" onClick={() => setConfirmOpen(true)}>
          <Trash2 className="h-5 w-5" aria-hidden="true" /> Clear all data
        </Btn>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        title="Clear all data?"
        message="This permanently deletes your health profile, medicines, history and settings from this browser."
        confirmLabel="Yes, clear everything"
        danger
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          setConfirmOpen(false);
          clearAllData();
        }}
      />
    </div>
  );
}
