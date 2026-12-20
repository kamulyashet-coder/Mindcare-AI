'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  DEFAULT_PROFILE,
  DEFAULT_SETTINGS,
  KEYS,
  clearStorage,
  loadAll,
  writeJSON,
} from '@/lib/storage';
import { buildDoses, todayStr, uid } from '@/lib/helpers';
import {
  getActiveReminders,
  getPermission,
  requestPermission,
  showNotification,
} from '@/lib/reminders';
import { reminderSpeech, speak } from '@/lib/speech';

const AppContext = createContext(null);

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>');
  return ctx;
}

export default function AppProvider({ children }) {
  const [loaded, setLoaded] = useState(false);
  const [storageOk, setStorageOk] = useState(true);
  const [profile, setProfile] = useState(DEFAULT_PROFILE);
  const [medicines, setMedicines] = useState([]);
  const [history, setHistory] = useState([]);
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);

  const [view, setView] = useState('dashboard');
  const [editingId, setEditingId] = useState(null);
  const [formDraft, setFormDraft] = useState(null);
  const [formVersion, setFormVersion] = useState(0);

  const [now, setNow] = useState(() => new Date());
  const [snoozes, setSnoozes] = useState({});
  const [toasts, setToasts] = useState([]);
  const [permission, setPermission] = useState('default');

  const notifiedRef = useRef(new Set());
  const saveErrorShown = useRef(false);

  /* ---------- Toasts ---------- */
  const dismissToast = useCallback((id) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const toast = useCallback(
    (message, type = 'success') => {
      const id = uid();
      setToasts((t) => [...t.slice(-3), { id, message, type }]);
      setTimeout(() => dismissToast(id), type === 'error' ? 7000 : 4000);
    },
    [dismissToast]
  );

  /* ---------- Load saved data once (after the first render) ---------- */
  useEffect(() => {
    const data = loadAll();
    const today = todayStr();
    setProfile(data.profile);
    setMedicines(data.medicines);
    setHistory(data.history);
    setSettings(data.settings);
    setStorageOk(data.storageOk);
    // Only keep "already notified" keys for today.
    notifiedRef.current = new Set(data.notified.filter((k) => k.split('|')[1] === today));
    setPermission(getPermission());
    setNow(new Date());
    setLoaded(true);
  }, []);

  /* ---------- Save data (never before the initial load has finished) ---------- */
  const persist = useCallback(
    (key, value) => {
      if (!writeJSON(key, value) && !saveErrorShown.current) {
        saveErrorShown.current = true;
        toast(
          'Your changes could not be saved in this browser (storage is blocked or full).',
          'error'
        );
      }
    },
    [toast]
  );

  useEffect(() => {
    if (loaded) persist(KEYS.profile, profile);
  }, [loaded, profile, persist]);
  useEffect(() => {
    if (loaded) persist(KEYS.medicines, medicines);
  }, [loaded, medicines, persist]);
  useEffect(() => {
    if (loaded) persist(KEYS.history, history);
  }, [loaded, history, persist]);
  useEffect(() => {
    if (loaded) persist(KEYS.settings, settings);
  }, [loaded, settings, persist]);

  /* ---------- Larger text mode ---------- */
  useEffect(() => {
    document.documentElement.classList.toggle('large-text', settings.largeText);
  }, [settings.largeText]);

  /* ---------- Clock: refresh "now" every 15 seconds ---------- */
  useEffect(() => {
    if (!loaded) return undefined;
    const tick = () => setNow(new Date());
    const id = setInterval(tick, 15000);
    const onVisible = () => {
      if (document.visibilityState === 'visible') tick();
    };
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', tick);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', tick);
    };
  }, [loaded]);

  /* ---------- Derived data ---------- */
  const historyMap = useMemo(() => {
    const map = new Map();
    for (const h of history) {
      if (h.status === 'taken' || h.status === 'skipped') map.set(h.key, h);
    }
    return map;
  }, [history]);

  const todayDate = todayStr(now);

  const todayDoses = useMemo(
    () => buildDoses(medicines, historyMap, todayDate, now),
    [medicines, historyMap, todayDate, now]
  );

  const activeReminders = useMemo(
    () => getActiveReminders(todayDoses, settings, now, snoozes),
    [todayDoses, settings, now, snoozes]
  );

  /* ---------- Fire notification / spoken reminder once per dose ---------- */
  useEffect(() => {
    if (!loaded) return;
    let changed = false;
    for (const r of activeReminders) {
      if (notifiedRef.current.has(r.key)) continue;
      notifiedRef.current.add(r.key);
      changed = true;
      const title = r.early ? `Coming up at ${r.time}: ${r.name}` : `Time to take ${r.name}`;
      showNotification(title, `${r.dosage} • ${r.instructions}`, r.key);
      if (settings.spokenReminders) {
        speak(reminderSpeech(r, settings.speechLanguage), settings.speechLanguage);
      }
    }
    if (changed) writeJSON(KEYS.notified, [...notifiedRef.current]);
  }, [loaded, activeReminders, settings.spokenReminders, settings.speechLanguage]);

  /* ---------- Navigation ---------- */
  const scrollTop = () => {
    if (typeof window !== 'undefined') window.scrollTo({ top: 0 });
  };

  const openAddMedicine = useCallback((draft = null) => {
    setEditingId(null);
    setFormDraft(draft);
    setFormVersion((v) => v + 1);
    setView('add');
    scrollTop();
  }, []);

  const startEdit = useCallback((id) => {
    setEditingId(id);
    setFormDraft(null);
    setFormVersion((v) => v + 1);
    setView('add');
    scrollTop();
  }, []);

  const navigate = useCallback(
    (next) => {
      if (next === 'add') {
        openAddMedicine();
        return;
      }
      setEditingId(null);
      setView(next);
      scrollTop();
    },
    [openAddMedicine]
  );

  /* ---------- Profile and settings ---------- */
  const saveProfile = useCallback(
    (data) => {
      setProfile(data);
      toast('Health profile saved.');
    },
    [toast]
  );

  const updateSettings = useCallback((patch) => {
    setSettings((s) => ({ ...s, ...patch }));
  }, []);

  /* ---------- Medicines ---------- */
  const saveMedicine = useCallback(
    (data, id) => {
      if (id) {
        setMedicines((list) => list.map((m) => (m.id === id ? { ...m, ...data, id } : m)));
        toast('Medicine updated.');
      } else {
        setMedicines((list) => [
          ...list,
          { ...data, id: uid(), createdAt: new Date().toISOString() },
        ]);
        toast('Medicine added.');
      }
    },
    [toast]
  );

  const deleteMedicine = useCallback(
    (id) => {
      setMedicines((list) => list.filter((m) => m.id !== id));
      toast('Medicine deleted. Past history records were kept.');
    },
    [toast]
  );

  /* ---------- Dose actions ---------- */
  const recordDose = useCallback(
    (dose, status) => {
      const record = {
        id: uid(),
        key: dose.key,
        medicineId: dose.medicineId,
        medicineName: dose.name,
        dosage: dose.dosage,
        instructions: dose.instructions,
        date: dose.date,
        time: dose.time,
        status,
        actionAt: new Date().toISOString(),
      };
      setHistory((h) => [record, ...h.filter((x) => x.key !== dose.key)]);
      setSnoozes((s) => {
        const next = { ...s };
        delete next[dose.key];
        return next;
      });
      toast(
        status === 'taken' ? `${dose.name} marked as taken.` : `${dose.name} dose skipped.`
      );
    },
    [toast]
  );

  const undoDose = useCallback(
    (key) => {
      setHistory((h) => h.filter((x) => x.key !== key));
      toast('Record removed. The dose is pending again.', 'info');
    },
    [toast]
  );

  const remindLater = useCallback(
    (dose, minutes = 10) => {
      setSnoozes((s) => ({ ...s, [dose.key]: Date.now() + minutes * 60000 }));
      notifiedRef.current.delete(dose.key);
      writeJSON(KEYS.notified, [...notifiedRef.current]);
      const now2 = new Date();
      setHistory((h) => [
        {
          id: uid(),
          key: `snooze:${dose.key}:${now2.getTime()}`,
          medicineId: dose.medicineId,
          medicineName: dose.name,
          dosage: dose.dosage,
          instructions: dose.instructions,
          date: dose.date,
          time: dose.time,
          status: 'snoozed',
          actionAt: now2.toISOString(),
        },
        ...h,
      ]);
      toast(`OK. We will remind you about ${dose.name} again in ${minutes} minutes.`, 'info');
    },
    [toast]
  );

  /* ---------- Notifications ---------- */
  const enableNotifications = useCallback(async () => {
    const result = await requestPermission();
    setPermission(result);
    if (result === 'granted') toast('Notifications enabled.');
    else if (result === 'denied')
      toast('Notifications are blocked. Allow them in your browser’s site settings.', 'error');
    else if (result === 'unsupported')
      toast('This browser does not support notifications. In-app alerts still work.', 'error');
    return result;
  }, [toast]);

  /* ---------- Clear everything ---------- */
  const clearAllData = useCallback(() => {
    clearStorage();
    notifiedRef.current = new Set();
    setProfile(DEFAULT_PROFILE);
    setMedicines([]);
    setHistory([]);
    setSettings(DEFAULT_SETTINGS);
    setSnoozes({});
    toast('All locally stored MindCare AI data was cleared.');
  }, [toast]);

  const value = {
    loaded,
    storageOk,
    profile,
    saveProfile,
    medicines,
    history,
    historyMap,
    settings,
    updateSettings,
    view,
    navigate,
    editingId,
    startEdit,
    openAddMedicine,
    formDraft,
    formVersion,
    now,
    todayDate,
    todayDoses,
    activeReminders,
    saveMedicine,
    deleteMedicine,
    recordDose,
    undoDose,
    remindLater,
    permission,
    enableNotifications,
    clearAllData,
    toast,
    toasts,
    dismissToast,
  };

  if (!loaded) {
    return (
      <div className="flex min-h-screen items-center justify-center text-lg text-slate-500">
        Loading MindCare AI…
      </div>
    );
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}
