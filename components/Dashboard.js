'use client';

import { useMemo } from 'react';
import {
  Bell,
  BellRing,
  CalendarCheck,
  CalendarClock,
  CheckCircle2,
  Pill,
  PlusCircle,
  SkipForward,
} from 'lucide-react';
import { useApp } from './AppProvider';
import { Btn, Card, EmptyState, ProgressRing } from './ui';
import ReminderCard from './ReminderCard';
import VoiceAssistant from './VoiceAssistant';
import ExpiryAlerts from './ExpiryAlerts';
import {
  addDays,
  buildDoses,
  formatWeekday,
  getExpiryInfo,
  getGreeting,
  getMedicineStatus,
  summarizeDoses,
} from '@/lib/helpers';
import { notificationsSupported } from '@/lib/reminders';

function StatCard({ icon: Icon, label, value, tone }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-md shadow-sky-100/60 ring-1 ring-slate-100">
      <span className={`mb-2 flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}>
        <Icon className="h-5 w-5" aria-hidden="true" />
      </span>
      <p className="text-3xl font-bold text-slate-900">{value}</p>
      <p className="text-sm font-medium text-slate-600">{label}</p>
    </div>
  );
}

export default function Dashboard() {
  const {
    profile,
    medicines,
    historyMap,
    todayDoses,
    todayDate,
    now,
    navigate,
    permission,
    enableNotifications,
    settings,
  } = useApp();

  const summary = summarizeDoses(todayDoses);
  const activeCount = medicines.filter((m) => getMedicineStatus(m, todayDate) === 'active').length;
  const expiringSoon = medicines.filter((m) => getExpiryInfo(m, todayDate)?.state === 'soon').length;
  const firstName = profile.fullName.trim().split(/\s+/)[0];

  // Last 7 days of completion, calculated from saved records.
  const week = useMemo(() => {
    const days = [];
    for (let i = 6; i >= 0; i -= 1) {
      const date = addDays(todayDate, -i);
      const s = summarizeDoses(buildDoses(medicines, historyMap, date, now));
      days.push({ date, ...s });
    }
    return days;
  }, [medicines, historyMap, todayDate, now]);

  return (
    <div className="space-y-6">
      <div className="rounded-3xl bg-gradient-to-r from-sky-500 via-sky-500 to-violet-500 p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div>
            <p className="text-sky-50">
              {now.toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <h1 className="mt-1 text-3xl font-bold">
              {getGreeting(now)}
              {firstName ? `, ${firstName}` : ''}
            </h1>
            <p className="mt-2 max-w-md text-sky-50">
              {summary.total === 0
                ? 'No doses are scheduled for today.'
                : `You have taken ${summary.taken} of ${summary.total} scheduled doses today${
                    summary.missed ? ` (${summary.missed} missed)` : ''
                  }.`}
            </p>
          </div>
          <div className="rounded-2xl bg-white p-3 text-slate-800">
            <ProgressRing percent={summary.percent} />
            <p className="mt-1 text-center text-sm font-semibold">Today’s completion</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <StatCard icon={Pill} label="Active medicines" value={activeCount} tone="bg-sky-100 text-sky-700" />
        <StatCard icon={CalendarCheck} label="Today’s doses" value={summary.total} tone="bg-violet-100 text-violet-700" />
        <StatCard icon={CheckCircle2} label="Taken" value={summary.taken} tone="bg-emerald-100 text-emerald-700" />
        <StatCard icon={SkipForward} label="Skipped" value={summary.skipped} tone="bg-slate-100 text-slate-700" />
        <StatCard icon={BellRing} label="Upcoming reminders" value={summary.pending} tone="bg-amber-100 text-amber-700" />
        <StatCard icon={CalendarClock} label="Expiring in 30 days" value={expiringSoon} tone="bg-rose-100 text-rose-700" />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <div className="space-y-6 lg:col-span-3">
          <Card>
            <h2 className="mb-3 text-lg font-bold text-slate-900">Today’s schedule</h2>
            {medicines.length === 0 ? (
              <EmptyState
                icon={Pill}
                title="No medicines yet"
                text="Add your first medicine and its reminder times to see your daily schedule here."
              >
                <Btn onClick={() => navigate('add')}>
                  <PlusCircle className="h-5 w-5" aria-hidden="true" /> Add Medicine
                </Btn>
              </EmptyState>
            ) : todayDoses.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-slate-600">
                None of your medicines are scheduled for today.
              </p>
            ) : (
              <div className="space-y-2">
                {todayDoses.map((d) => (
                  <ReminderCard key={d.key} dose={d} variant="row" />
                ))}
              </div>
            )}
            {summary.missed > 0 && (
              <p className="mt-3 text-sm text-slate-600">
                Missed doses are recorded as missed. If you are unsure what to do about a missed dose,
                ask your doctor or pharmacist.
              </p>
            )}
          </Card>

          <Card>
            <h2 className="mb-4 text-lg font-bold text-slate-900">Last 7 days</h2>
            <div className="flex h-40 items-end gap-2 sm:gap-4" role="img" aria-label="Bar chart of the percentage of doses taken in the last 7 days">
              {week.map((d) => (
                <div key={d.date} className="flex flex-1 flex-col items-center gap-1">
                  <span className="text-xs font-semibold text-slate-600">{d.total ? `${d.percent}%` : '–'}</span>
                  <div className="flex h-24 w-full items-end rounded-lg bg-sky-50">
                    <div
                      className="w-full rounded-lg bg-gradient-to-t from-emerald-500 to-emerald-300 transition-all"
                      style={{ height: `${d.total ? Math.max(d.percent, 4) : 0}%` }}
                      title={`${d.taken} of ${d.total} doses taken`}
                    />
                  </div>
                  <span className="text-xs text-slate-500">{formatWeekday(d.date)}</span>
                </div>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-6 lg:col-span-2">
          <VoiceAssistant />
          <ExpiryAlerts />
        </div>
      </div>

      <Card className="bg-sky-50/60">
        <h2 className="mb-2 flex items-center gap-2 text-lg font-bold text-slate-900">
          <Bell className="h-5 w-5 text-sky-600" aria-hidden="true" /> How reminders work
        </h2>
        <p className="text-slate-700">
          Reminders appear inside this app and, if you allow it, as browser notifications. Browser
          notifications need your permission, and <strong>this page must stay open in a supported
          browser</strong> for reminders to appear reliably. Reminders will not work if the browser is
          closed or the device is switched off.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          {!settings.remindersEnabled && (
            <span className="font-semibold text-amber-800">Reminders are turned off in Settings.</span>
          )}
          {!notificationsSupported() || permission === 'unsupported' ? (
            <span className="text-slate-700">This browser does not support notifications. In-app alerts still work.</span>
          ) : permission === 'granted' ? (
            <span className="font-semibold text-emerald-700">Browser notifications are enabled.</span>
          ) : permission === 'denied' ? (
            <span className="font-semibold text-rose-700">
              Notifications are blocked. Allow them in your browser’s site settings.
            </span>
          ) : (
            <Btn onClick={enableNotifications}>
              <Bell className="h-5 w-5" aria-hidden="true" /> Enable notifications
            </Btn>
          )}
        </div>
      </Card>
    </div>
  );
}
