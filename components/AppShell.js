'use client';

import { useState } from 'react';
import { AlertTriangle, HeartPulse, Menu } from 'lucide-react';
import { useApp } from './AppProvider';
import Sidebar from './Sidebar';
import Dashboard from './Dashboard';
import MedicineList from './MedicineList';
import MedicineForm from './MedicineForm';
import PrescriptionScanner from './PrescriptionScanner';
import MedicineHistory from './MedicineHistory';
import HealthProfile from './HealthProfile';
import EmergencyCard from './EmergencyCard';
import Settings from './Settings';
import ReminderCard from './ReminderCard';
import { ToastStack } from './ui';

const VIEWS = {
  dashboard: Dashboard,
  medicines: MedicineList,
  add: MedicineForm,
  scanner: PrescriptionScanner,
  history: MedicineHistory,
  profile: HealthProfile,
  emergency: EmergencyCard,
  settings: Settings,
};

export const DISCLAIMER =
  'MindCare AI is designed to help users organise their medicine schedules and personal health information. It does not diagnose diseases, prescribe medicines, or replace advice from qualified healthcare professionals.';

export default function AppShell() {
  const { view, formVersion, toasts, dismissToast, activeReminders, storageOk, navigate } = useApp();
  const [menuOpen, setMenuOpen] = useState(false);
  const View = VIEWS[view] || Dashboard;

  return (
    <div>
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />

      <div className="lg:pl-64">
        <header className="no-print sticky top-0 z-20 flex items-center gap-3 bg-white/95 px-4 py-3 shadow-sm lg:hidden">
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Open menu"
            className="rounded-xl bg-sky-50 p-2.5 text-sky-700 hover:bg-sky-100"
          >
            <Menu className="h-6 w-6" />
          </button>
          <button
            type="button"
            onClick={() => navigate('dashboard')}
            className="flex items-center gap-2 text-lg font-bold text-slate-900"
          >
            <HeartPulse className="h-5 w-5 text-sky-600" aria-hidden="true" />
            MindCare AI
          </button>
        </header>

        <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6 lg:p-8">
          {!storageOk && (
            <div role="alert" className="no-print flex items-start gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <p>
                Your browser is blocking local storage (for example in private mode), so your data
                cannot be saved and will be lost when you close this page.
              </p>
            </div>
          )}

          {activeReminders.length > 0 && (
            <div className="no-print space-y-3" aria-live="assertive">
              {activeReminders.map((r) => (
                <ReminderCard key={r.key} dose={r} variant="alert" />
              ))}
            </div>
          )}

          <View key={view === 'add' ? `add-${formVersion}` : view} />

          <p className="no-print rounded-2xl bg-violet-50 p-4 text-sm leading-relaxed text-violet-900 ring-1 ring-violet-100">
            <strong>Disclaimer: </strong>
            {DISCLAIMER}
          </p>
        </main>
      </div>

      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
