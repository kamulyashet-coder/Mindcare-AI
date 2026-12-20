'use client';

import { useEffect } from 'react';
import { AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';

export function Card({ children, className = '' }) {
  return (
    <section className={`rounded-2xl bg-white p-5 shadow-md shadow-sky-100/60 ring-1 ring-slate-100 ${className}`}>
      {children}
    </section>
  );
}

export function PageHeader({ icon: Icon, title, subtitle, children }) {
  return (
    <div className="no-print flex flex-wrap items-center justify-between gap-4">
      <div className="flex items-center gap-4">
        {Icon && (
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-100 text-sky-700">
            <Icon className="h-6 w-6" aria-hidden="true" />
          </span>
        )}
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
          {subtitle && <p className="text-slate-600">{subtitle}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

const BTN_VARIANTS = {
  primary: 'bg-sky-600 text-white hover:bg-sky-700 shadow-sm',
  success: 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-sm',
  danger: 'bg-rose-600 text-white hover:bg-rose-700 shadow-sm',
  secondary: 'bg-white text-slate-700 ring-1 ring-slate-300 hover:bg-slate-50',
  soft: 'bg-violet-100 text-violet-800 hover:bg-violet-200',
  ghost: 'text-slate-600 hover:bg-slate-100',
};

export function Btn({ variant = 'primary', size = 'md', className = '', children, ...props }) {
  const sizes = size === 'sm' ? 'px-3 py-2 text-sm' : 'px-5 py-3 text-base';
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${sizes} ${BTN_VARIANTS[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function inputCls(error) {
  return `w-full rounded-xl border bg-white px-4 py-3 text-base shadow-sm outline-none transition focus:ring-2 ${
    error
      ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
      : 'border-slate-300 focus:border-sky-500 focus:ring-sky-200'
  }`;
}

export function Field({ label, htmlFor, error, hint, required, children, className = '' }) {
  return (
    <div className={className}>
      <label htmlFor={htmlFor} className="mb-1.5 block font-semibold text-slate-700">
        {label}
        {required && <span className="text-rose-600"> *</span>}
      </label>
      {children}
      {hint && !error && <p className="mt-1 text-sm text-slate-500">{hint}</p>}
      {error && (
        <p className="mt-1 text-sm font-medium text-rose-700" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

const BADGE_TONES = {
  green: 'bg-emerald-100 text-emerald-800',
  red: 'bg-rose-100 text-rose-800',
  amber: 'bg-amber-100 text-amber-800',
  blue: 'bg-sky-100 text-sky-800',
  purple: 'bg-violet-100 text-violet-800',
  gray: 'bg-slate-100 text-slate-700',
};

export function Badge({ tone = 'gray', children }) {
  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-sm font-semibold ${BADGE_TONES[tone]}`}>
      {children}
    </span>
  );
}

export const STATUS_TONES = {
  taken: 'green',
  skipped: 'gray',
  missed: 'red',
  due: 'amber',
  upcoming: 'blue',
  snoozed: 'purple',
};

export function EmptyState({ icon: Icon, title, text, children }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-2xl border-2 border-dashed border-slate-200 bg-white/60 px-6 py-10 text-center">
      {Icon && (
        <span className="flex h-14 w-14 items-center justify-center rounded-full bg-violet-100 text-violet-700">
          <Icon className="h-7 w-7" aria-hidden="true" />
        </span>
      )}
      <h2 className="text-lg font-bold text-slate-800">{title}</h2>
      {text && <p className="max-w-md text-slate-600">{text}</p>}
      {children}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  danger = false,
  onConfirm,
  onCancel,
}) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onCancel]);

  if (!open) return null;
  return (
    <div className="no-print fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4">
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-message"
        className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 id="confirm-title" className="text-xl font-bold text-slate-900">
          {title}
        </h2>
        <p id="confirm-message" className="mt-2 text-slate-600">
          {message}
        </p>
        <div className="mt-6 flex flex-wrap justify-end gap-3">
          <Btn variant="secondary" onClick={onCancel} autoFocus>
            {cancelLabel}
          </Btn>
          <Btn variant={danger ? 'danger' : 'primary'} onClick={onConfirm}>
            {confirmLabel}
          </Btn>
        </div>
      </div>
    </div>
  );
}

export function ToastStack({ toasts, onDismiss }) {
  const icons = { success: CheckCircle2, error: AlertTriangle, info: Info };
  const tones = {
    success: 'border-emerald-300 bg-emerald-50 text-emerald-900',
    error: 'border-rose-300 bg-rose-50 text-rose-900',
    info: 'border-sky-300 bg-sky-50 text-sky-900',
  };
  return (
    <div
      className="no-print pointer-events-none fixed inset-x-0 bottom-4 z-[70] flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6"
      aria-live="polite"
    >
      {toasts.map((t) => {
        const Icon = icons[t.type] || Info;
        return (
          <div
            key={t.id}
            role={t.type === 'error' ? 'alert' : 'status'}
            className={`pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border p-4 shadow-lg ${tones[t.type] || tones.info}`}
          >
            <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
            <p className="flex-1 font-medium">{t.message}</p>
            <button
              type="button"
              onClick={() => onDismiss(t.id)}
              aria-label="Dismiss message"
              className="rounded-md p-1 hover:bg-black/5"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

export function ProgressRing({ percent = 0, size = 128, stroke = 12 }) {
  const value = Math.min(100, Math.max(0, percent));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      className="relative inline-flex items-center justify-center"
      style={{ width: size, height: size }}
      role="img"
      aria-label={`${value}% of today's scheduled doses taken`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#e0f2fe" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke="#10b981"
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c - (value / 100) * c}
          className="transition-all duration-700"
        />
      </svg>
      <span className="absolute text-2xl font-bold text-slate-800">{value}%</span>
    </div>
  );
}

export function Toggle({ id, checked, onChange, label, description }) {
  return (
    <div className="flex items-center justify-between gap-4 py-3">
      <div>
        <p id={`${id}-label`} className="font-semibold text-slate-800">
          {label}
        </p>
        {description && <p className="text-sm text-slate-500">{description}</p>}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-label`}
        onClick={() => onChange(!checked)}
        className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${
          checked ? 'bg-emerald-500' : 'bg-slate-300'
        }`}
      >
        <span
          className={`absolute top-1 h-6 w-6 rounded-full bg-white shadow transition-all ${
            checked ? 'left-7' : 'left-1'
          }`}
        />
      </button>
    </div>
  );
}
