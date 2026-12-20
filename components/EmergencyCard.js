'use client';

import { HeartPulse, Printer, ShieldPlus, UserRound } from 'lucide-react';
import { useApp } from './AppProvider';
import { Btn, EmptyState, PageHeader } from './ui';

function Row({ label, value }) {
  return (
    <div className="border-b border-slate-200 py-2 last:border-0">
      <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">{label}</dt>
      <dd className="mt-0.5 whitespace-pre-wrap break-words text-lg font-semibold text-slate-900">
        {value || 'Not provided'}
      </dd>
    </div>
  );
}

export default function EmergencyCard() {
  const { profile, navigate, toast } = useApp();
  const hasName = Boolean(profile.fullName.trim());

  const printCard = () => {
    try {
      window.print();
    } catch {
      toast('Printing is not available in this browser.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader icon={ShieldPlus} title="Emergency health card" subtitle="Print it and keep it in your wallet or bag.">
        {hasName && (
          <Btn onClick={printCard}>
            <Printer className="h-5 w-5" aria-hidden="true" /> Print Health Card
          </Btn>
        )}
      </PageHeader>

      {!hasName ? (
        <EmptyState
          icon={UserRound}
          title="Your card is empty"
          text="Fill in your health profile first. The card is built from your saved profile."
        >
          <Btn onClick={() => navigate('profile')}>
            <UserRound className="h-5 w-5" aria-hidden="true" /> Go to Health Profile
          </Btn>
        </EmptyState>
      ) : (
        <div
          id="print-area"
          className="mx-auto max-w-2xl rounded-3xl border-4 border-rose-300 bg-white p-6 shadow-lg"
        >
          <div className="mb-4 flex items-center gap-3 border-b-2 border-rose-200 pb-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
              <HeartPulse className="h-7 w-7" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-2xl font-extrabold text-slate-900">Emergency Health Card</h2>
              <p className="text-sm text-slate-600">Information provided by the card holder</p>
            </div>
          </div>
          <dl className="grid gap-x-8 sm:grid-cols-2">
            <Row label="Patient name" value={profile.fullName} />
            <Row label="Age" value={profile.age} />
            <Row label="Blood group" value={profile.bloodGroup} />
            <Row label="Known allergies" value={profile.allergies} />
            <div className="sm:col-span-2">
              <Row label="Existing health conditions" value={profile.conditions} />
            </div>
            <Row label="Emergency contact name" value={profile.emergencyName} />
            <Row label="Emergency contact phone" value={profile.emergencyPhone} />
          </dl>
          <p className="mt-4 text-xs text-slate-500">
            This card is a personal record entered by the card holder. It is not a medical device and
            does not provide emergency medical services. In an emergency, call your local emergency number.
          </p>
        </div>
      )}
    </div>
  );
}
