'use client';

import { useState } from 'react';
import { CalendarClock, Pencil, ShieldAlert, Trash2 } from 'lucide-react';
import { useApp } from './AppProvider';
import { Badge, Btn, Card, ConfirmDialog } from './ui';
import { expiryLabel, formatDate, getExpiryInfo } from '@/lib/helpers';

export default function ExpiryAlerts() {
  const { medicines, todayDate, startEdit, deleteMedicine } = useApp();
  const [toDelete, setToDelete] = useState(null);

  const items = medicines
    .map((m) => ({ med: m, info: getExpiryInfo(m, todayDate) }))
    .filter((x) => x.info && x.info.state !== 'ok')
    .sort((a, b) => a.info.days - b.info.days);

  return (
    <Card>
      <h2 className="mb-1 flex items-center gap-2 text-lg font-bold text-slate-900">
        <CalendarClock className="h-5 w-5 text-violet-600" aria-hidden="true" /> Medicine expiry alerts
      </h2>
      {items.length === 0 ? (
        <p className="text-slate-600">No medicines are expired or expiring in the next 30 days.</p>
      ) : (
        <>
          <p className="mb-3 flex items-start gap-2 text-sm text-slate-600">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
            Do not use expired medicines. Ask your pharmacist how to dispose of them safely.
          </p>
          <ul className="space-y-3">
            {items.map(({ med, info }) => (
              <li
                key={med.id}
                className={`rounded-xl border p-3 ${
                  info.state === 'expired' ? 'border-rose-200 bg-rose-50' : 'border-amber-200 bg-amber-50'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold text-slate-900">{med.name}</p>
                    <p className="text-sm text-slate-700">Expiry date: {formatDate(med.expiryDate)}</p>
                  </div>
                  <Badge tone={info.state === 'expired' ? 'red' : 'amber'}>{expiryLabel(info)}</Badge>
                </div>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Btn size="sm" variant="secondary" onClick={() => startEdit(med.id)}>
                    <Pencil className="h-4 w-4" aria-hidden="true" /> Update record
                  </Btn>
                  <Btn size="sm" variant="danger" onClick={() => setToDelete(med)}>
                    <Trash2 className="h-4 w-4" aria-hidden="true" /> Remove
                  </Btn>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Remove this medicine?"
        message={toDelete ? `“${toDelete.name}” will be removed from your medicine list. Past history is kept.` : ''}
        confirmLabel="Remove"
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          deleteMedicine(toDelete.id);
          setToDelete(null);
        }}
      />
    </Card>
  );
}
