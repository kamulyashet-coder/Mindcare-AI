'use client';

import {
  HeartPulse,
  History,
  LayoutDashboard,
  Pill,
  PlusCircle,
  ScanLine,
  Settings as SettingsIcon,
  ShieldPlus,
  UserRound,
  X,
} from 'lucide-react';
import { useApp } from './AppProvider';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'medicines', label: 'My Medicines', icon: Pill },
  { id: 'add', label: 'Add Medicine', icon: PlusCircle },
  { id: 'scanner', label: 'Prescription Scanner', icon: ScanLine },
  { id: 'history', label: 'Medicine History', icon: History },
  { id: 'profile', label: 'Health Profile', icon: UserRound },
  { id: 'emergency', label: 'Emergency Health Card', icon: ShieldPlus },
  { id: 'settings', label: 'Settings', icon: SettingsIcon },
];

function NavList({ onPick }) {
  const { view, navigate } = useApp();
  return (
    <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
      {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
        const active = view === id;
        return (
          <button
            key={id}
            type="button"
            onClick={() => {
              navigate(id);
              onPick?.();
            }}
            aria-current={active ? 'page' : undefined}
            className={`flex w-full items-center gap-3 rounded-xl px-4 py-3 text-left text-base font-semibold transition ${
              active
                ? 'bg-sky-600 text-white shadow'
                : 'text-slate-700 hover:bg-sky-50 hover:text-sky-800'
            }`}
          >
            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </nav>
  );
}

function Brand() {
  return (
    <div className="flex items-center gap-3 px-5 py-5">
      <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-sky-500 to-violet-500 text-white shadow">
        <HeartPulse className="h-6 w-6" aria-hidden="true" />
      </span>
      <div>
        <p className="text-lg font-bold leading-tight text-slate-900">MindCare AI</p>
        <p className="text-xs text-slate-500">Medicine Reminder & Health Companion</p>
      </div>
    </div>
  );
}

export default function Sidebar({ open, onClose }) {
  return (
    <>
      {/* Desktop sidebar */}
      <aside className="no-print fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-slate-200 bg-white/95 lg:flex">
        <Brand />
        <NavList />
      </aside>

      {/* Mobile drawer */}
      {open && (
        <div className="no-print fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menu">
          <div className="absolute inset-0 bg-slate-900/50" onClick={onClose} aria-hidden="true" />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85%] flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between pr-3">
              <Brand />
              <button
                type="button"
                onClick={onClose}
                aria-label="Close menu"
                className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              >
                <X className="h-6 w-6" />
              </button>
            </div>
            <NavList onPick={onClose} />
          </aside>
        </div>
      )}
    </>
  );
}
