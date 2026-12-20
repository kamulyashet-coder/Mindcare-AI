// Browser Notification API helpers and reminder selection logic.

export function notificationsSupported() {
  return typeof window !== 'undefined' && 'Notification' in window;
}

// 'granted' | 'denied' | 'default' | 'unsupported'
export function getPermission() {
  return notificationsSupported() ? Notification.permission : 'unsupported';
}

export async function requestPermission() {
  if (!notificationsSupported()) return 'unsupported';
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

// Shows a system notification. Returns false if it could not be shown
// (no permission, or the browser does not allow it, e.g. some mobile browsers).
export function showNotification(title, body, tag) {
  if (getPermission() !== 'granted') return false;
  try {
    const n = new Notification(title, { body, tag, requireInteraction: true });
    n.onclick = () => {
      window.focus();
      n.close();
    };
    return true;
  } catch {
    return false;
  }
}

// Picks the doses that should currently show a reminder:
// - reminders are enabled
// - the dose has no taken/skipped record
// - the reminder lead time (0 / 15 / 30 minutes before) has been reached
// - the dose is not overdue by more than the "missed" limit
// - the dose is not snoozed ("Remind me later")
export function getActiveReminders(doses, settings, now, snoozes) {
  if (!settings.remindersEnabled) return [];
  const lead = Number(settings.reminderLead) || 0;
  const nowMs = now.getTime();
  return doses
    .filter((d) => {
      if (d.status !== 'upcoming' && d.status !== 'due') return false;
      const until = snoozes[d.key];
      if (until && nowMs < until) return false;
      return nowMs >= d.scheduledAt.getTime() - lead * 60000;
    })
    .map((d) => ({ ...d, early: d.status === 'upcoming' }));
}
