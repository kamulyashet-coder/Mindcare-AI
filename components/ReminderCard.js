'use client';

import { BellRing, Check, Clock, SkipForward, Undo2 } from 'lucide-react';
import { useApp } from './AppProvider';
import { Badge, Btn, STATUS_TONES } from './ui';
import { STATUS_LABELS, formatDateTime } from '@/lib/helpers';

// variant="alert": big in-app reminder with Taken / Skip / Remind me later
// variant="row": compact line in a schedule list
export default function ReminderCard({ dose, variant = 'row' }) {
  const { recordDose, remindLater, undoDose } = useApp();

  if (variant === 'alert') {
    return (
      <div
        role="alert"
        className="rounded-2xl border-2 border-amber-300 bg-amber-50 p-5 shadow-md"
      >
        <div className="flex items-start gap-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-amber-200 text-amber-900">
            <BellRing className="h-6 w-6" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-amber-900">
              {dose.early ? `Coming up at ${dose.time}` : `It is ${dose.time} – time for your medicine`}
            </p>
            <p className="break-words text-2xl font-bold text-slate-900">{dose.name}</p>
            <p className="text-lg text-slate-800">
              {dose.dosage} · {dose.medicine.type}
            </p>
            <p className="text-slate-700">Instructions: {dose.instructions}</p>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-3">
          <Btn variant="success" onClick={() => recordDose(dose, 'taken')}>
            <Check className="h-5 w-5" aria-hidden="true" /> Mark as Taken
          </Btn>
          <Btn variant="secondary" onClick={() => recordDose(dose, 'skipped')}>
            <SkipForward className="h-5 w-5" aria-hidden="true" /> Skip Dose
          </Btn>
          <Btn variant="soft" onClick={() => remindLater(dose, 10)}>
            <Clock className="h-5 w-5" aria-hidden="true" /> Remind Me Later
          </Btn>
        </div>
      </div>
    );
  }

  const done = dose.status === 'taken' || dose.status === 'skipped';
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3">
      <span className="w-16 shrink-0 text-xl font-bold text-sky-800">{dose.time}</span>
      <div className="min-w-0 flex-1 basis-40">
        <p className="break-words font-semibold text-slate-900">{dose.name}</p>
        <p className="text-sm text-slate-600">
          {dose.dosage} · {dose.instructions}
        </p>
        {done && dose.record && (
          <p className="text-xs text-slate-500">
            {STATUS_LABELS[dose.status]} on {formatDateTime(dose.record.actionAt)}
          </p>
        )}
      </div>
      <Badge tone={STATUS_TONES[dose.status]}>{STATUS_LABELS[dose.status]}</Badge>
      <div className="flex gap-2">
        {done ? (
          <Btn size="sm" variant="ghost" onClick={() => undoDose(dose.key)} aria-label={`Undo ${dose.name} ${dose.time}`}>
            <Undo2 className="h-4 w-4" aria-hidden="true" /> Undo
          </Btn>
        ) : (
          <>
            <Btn size="sm" variant="success" onClick={() => recordDose(dose, 'taken')} aria-label={`Mark ${dose.name} at ${dose.time} as taken`}>
              <Check className="h-4 w-4" aria-hidden="true" /> Taken
            </Btn>
            <Btn size="sm" variant="secondary" onClick={() => recordDose(dose, 'skipped')} aria-label={`Skip ${dose.name} at ${dose.time}`}>
              <SkipForward className="h-4 w-4" aria-hidden="true" /> Skip
            </Btn>
          </>
        )}
      </div>
    </div>
  );
}
