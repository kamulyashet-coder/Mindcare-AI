'use client';

import { useMemo, useState } from 'react';
import { Pencil, Pill, PlusCircle, Search, Trash2 } from 'lucide-react';
import { useApp } from './AppProvider';
import { Badge, Btn, Card, ConfirmDialog, EmptyState, PageHeader, inputCls } from './ui';
import { expiryLabel, formatDate, getExpiryInfo, getMedicineStatus, instructionText } from '@/lib/helpers';

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'active', label: 'Active' },
  { id: 'completed', label: 'Completed' },
  { id: 'expired', label: 'Expired' },
];

const STATUS_BADGE = {
  active: ['green', 'Active'],
  completed: ['gray', 'Completed'],
  expired: ['red', 'Expired'],
};

export default function MedicineList() {
  const { medicines, todayDate, startEdit, deleteMedicine, navigate } = useApp();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [toDelete, setToDelete] = useState(null);

  const withStatus = useMemo(
    () => medicines.map((m) => ({ med: m, status: getMedicineStatus(m, todayDate) })),
    [medicines, todayDate]
  );

  const counts = useMemo(() => {
    const c = { all: withStatus.length, active: 0, completed: 0, expired: 0 };
    withStatus.forEach((x) => {
      c[x.status] += 1;
    });
    return c;
  }, [withStatus]);

  const visible = withStatus
    .filter((x) => filter === 'all' || x.status === filter)
    .filter((x) => x.med.name.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => a.med.name.localeCompare(b.med.name));

  return (
    <div className="space-y-6">
      <PageHeader icon={Pill} title="My medicines" subtitle="All the medicines you have saved.">
        <Btn onClick={() => navigate('add')}>
          <PlusCircle className="h-5 w-5" aria-hidden="true" /> Add Medicine
        </Btn>
      </PageHeader>

      {medicines.length === 0 ? (
        <EmptyState icon={Pill} title="No medicines saved yet" text="Add a medicine to start getting reminders and tracking your doses.">
          <Btn onClick={() => navigate('add')}>
            <PlusCircle className="h-5 w-5" aria-hidden="true" /> Add your first medicine
          </Btn>
        </EmptyState>
      ) : (
        <>
          <Card className="space-y-4">
            <div className="relative">
              <label htmlFor="med-search" className="sr-only">
                Search medicines by name
              </label>
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" aria-hidden="true" />
              <input id="med-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search medicines by name" className={`${inputCls(false)} pl-12`} />
            </div>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Filter medicines by status">
              {FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={filter === f.id}
                  onClick={() => setFilter(f.id)}
                  className={`rounded-full px-4 py-2 font-semibold ring-1 transition ${
                    filter === f.id ? 'bg-sky-600 text-white ring-sky-600' : 'bg-white text-slate-700 ring-slate-300 hover:bg-sky-50'
                  }`}
                >
                  {f.label} ({counts[f.id]})
                </button>
              ))}
            </div>
          </Card>

          {visible.length === 0 ? (
            <EmptyState icon={Search} title="No medicines match" text="Try a different name or choose another filter.">
              <Btn
                variant="secondary"
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                }}
              >
                Clear search and filter
              </Btn>
            </EmptyState>
          ) : (
            <div className="grid gap-4 md:grid-cols-2">
              {visible.map(({ med, status }) => {
                const info = getExpiryInfo(med, todayDate);
                const [tone, label] = STATUS_BADGE[status];
                return (
                  <Card key={med.id} className={status === 'expired' ? 'ring-2 ring-rose-200' : ''}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <h2 className="break-words text-xl font-bold text-slate-900">{med.name}</h2>
                        <p className="text-slate-700">
                          {med.dosage} · {med.type} · Qty {med.quantity}
                        </p>
                      </div>
                      <Badge tone={tone}>{label}</Badge>
                    </div>

                    <dl className="mt-3 space-y-1 text-sm text-slate-700">
                      <div className="flex gap-2">
                        <dt className="font-semibold">Instructions:</dt>
                        <dd>{instructionText(med)}</dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="font-semibold">Dates:</dt>
                        <dd>
                          {formatDate(med.startDate)} to {med.endDate ? formatDate(med.endDate) : 'no end date'}
                        </dd>
                      </div>
                      <div className="flex gap-2">
                        <dt className="font-semibold">Expiry:</dt>
                        <dd>{formatDate(med.expiryDate)}</dd>
                      </div>
                      {med.notes && (
                        <div className="flex gap-2">
                          <dt className="font-semibold">Notes:</dt>
                          <dd className="break-words">{med.notes}</dd>
                        </div>
                      )}
                    </dl>

                    <div className="mt-3 flex flex-wrap gap-2">
                      {med.times.map((t) => (
                        <span key={t} className="rounded-full bg-sky-100 px-3 py-1 text-sm font-bold text-sky-900">
                          {t}
                        </span>
                      ))}
                    </div>

                    {info && info.state !== 'ok' && (
                      <p
                        className={`mt-3 rounded-xl p-3 text-sm font-semibold ${
                          info.state === 'expired' ? 'bg-rose-50 text-rose-800' : 'bg-amber-50 text-amber-900'
                        }`}
                      >
                        {expiryLabel(info)}.{' '}
                        {info.state === 'expired'
                          ? 'Do not use this medicine. No reminders are created for it.'
                          : 'Check the date before using it.'}
                      </p>
                    )}

                    <div className="mt-4 flex flex-wrap gap-2">
                      <Btn size="sm" variant="secondary" onClick={() => startEdit(med.id)}>
                        <Pencil className="h-4 w-4" aria-hidden="true" /> Edit
                      </Btn>
                      <Btn size="sm" variant="danger" onClick={() => setToDelete(med)}>
                        <Trash2 className="h-4 w-4" aria-hidden="true" /> Delete
                      </Btn>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="Delete this medicine?"
        message={toDelete ? `“${toDelete.name}” and its reminders will be deleted. Past history records are kept.` : ''}
        confirmLabel="Delete"
        danger
        onCancel={() => setToDelete(null)}
        onConfirm={() => {
          deleteMedicine(toDelete.id);
          setToDelete(null);
        }}
      />
    </div>
  );
}
