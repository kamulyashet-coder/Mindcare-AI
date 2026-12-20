# MindCare AI – Smart Medicine Reminder & Health Companion

A frontend-only web app that helps you organise medicines, get reminders while the app is open,
track doses, watch expiry dates and keep a printable emergency health card.

- No backend, no database, no API key.
- All data is stored in your browser's **LocalStorage**.
- Built with Next.js 15 (App Router), React, JavaScript, Tailwind CSS, Lucide icons,
  Tesseract.js (OCR), the Browser Notification API and the Web Speech API.

> **Disclaimer:** MindCare AI is designed to help users organise their medicine schedules and
> personal health information. It does not diagnose diseases, prescribe medicines, or replace advice
> from qualified healthcare professionals.

---

## 1. Requirements

- **Node.js 18.18 or newer** (Node 20 or 22 LTS recommended). Download from https://nodejs.org
- A modern browser. **Chrome or Edge** give the best support for voice input.

Check your versions in PowerShell:

```powershell
node -v
npm -v
```

## 2. Open the project in VS Code

1. Unzip `mindcare-ai-reminder.zip` (right-click → *Extract All…*).
2. Open VS Code → **File → Open Folder…** → choose the `mindcare-ai-reminder` folder.
3. Open the built-in terminal: **Terminal → New Terminal** (it opens PowerShell in the project folder).

Or from PowerShell:

```powershell
cd C:\path\to\mindcare-ai-reminder
code .
```

## 3. Install and run (PowerShell)

```powershell
cd C:\path\to\mindcare-ai-reminder
npm install
npm run dev
```

Then open **http://localhost:3000** in your browser.

If PowerShell says *"running scripts is disabled on this system"* when you run `npm`, run this once
in the same window and try again:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

Production build (optional):

```powershell
npm run build
npm run start
```

## 4. Project structure

```
mindcare-ai-reminder/
├── app/
│   ├── layout.js            Root layout and page metadata
│   ├── page.js              Mounts the provider and the app shell
│   └── globals.css          Tailwind, large-text mode, print styles
├── components/
│   ├── AppProvider.js       Global state, LocalStorage saving, reminder engine
│   ├── AppShell.js          Layout, navigation, in-app reminder alerts, disclaimer
│   ├── Sidebar.js           Desktop sidebar and mobile menu
│   ├── Dashboard.js         Statistics, today's schedule, weekly chart
│   ├── MedicineForm.js      Add / edit medicine with validation
│   ├── MedicineList.js      List, search, filter, edit, delete
│   ├── ReminderCard.js      Reminder alert and schedule rows (Taken / Skip / Remind later)
│   ├── ExpiryAlerts.js      Expired and expiring-soon medicines
│   ├── PrescriptionScanner.js  OCR with Tesseract.js
│   ├── VoiceAssistant.js    Voice / typed commands
│   ├── MedicineHistory.js   Date-filtered history and adherence
│   ├── HealthProfile.js     Personal and emergency-contact details
│   ├── EmergencyCard.js     Printable emergency health card
│   ├── Settings.js          Reminders, voice, accessibility, clear data
│   └── ui.js                Shared buttons, cards, dialogs, toasts, toggle
├── lib/
│   ├── helpers.js           Dates, validation, dose and expiry calculations
│   ├── storage.js           Safe LocalStorage load/save and data sanitising
│   ├── reminders.js         Notification API and "which reminders are active"
│   └── speech.js            Speech synthesis, recognition and spoken text
├── public/
├── package.json, next.config.mjs, postcss.config.mjs, tailwind.config.js, jsconfig.json
└── README.md
```

## 5. Implemented features

**Dashboard** – active medicines, today's doses, taken, skipped, upcoming reminders, medicines
expiring within 30 days, daily completion ring, a 7-day completion chart and today's schedule. All
numbers are calculated from your saved medicines and dose records.

**My Medicines / Add Medicine** – add, view, edit, delete, search by name, filter by
Active / Completed / Expired. Fields: name, dosage, type, quantity, instructions, start, end and
expiry dates, several 24-hour reminder times (for example 08:00, 14:00, 20:00) and notes. Every field
is validated with clear messages.

**Smart reminders** – enable browser notifications, remind at the scheduled time, 15 or 30 minutes
before. A visible in-app alert always appears, showing medicine, dosage and instructions with
**Mark as Taken**, **Skip Dose** and **Remind Me Later** (10 minutes). Each dose is notified only
once. Every action is saved in history.

**Intake tracking and history** – taken / skipped with date and time, missed and upcoming doses,
daily completion percentage, date presets and custom date range, status and name filters, undo.
No replacement or double dose is ever suggested.

**Prescription scanner** – upload an image, preview it, extract text with Tesseract.js, edit and
copy the text. It never creates schedules by itself and always asks you to verify manually.

**Voice assistant** – speak or type: "Show my medicines", "What medicines are due today?",
"Add a reminder for my medicine", "Show my medicine history". Replies are spoken. Reminders can be
read aloud in English, Kannada or Hindi (depending on the voices installed on your device). If
speech recognition is unsupported, a friendly message appears and everything else keeps working.
Voice commands cannot change doses or instructions.

**Expiry alerts** – expired and 30-day warnings with the medicine name and expiry date, with
Update and Remove actions. No reminders are created after the expiry date.

**Emergency health card** – built from the health profile and printable on one page.

**Settings** – reminders on/off, reminder timing, speech language, spoken reminders, larger text,
notification permission (with a test button) and *Clear all data* with confirmation.

**Robust storage** – data persists after refresh, saving never starts before the first load has
finished, and empty or corrupted LocalStorage is handled without crashing.

## 6. Known limitations (please read)

- **Reminders only work while the app is open.** The page must stay open in a supported browser.
  Reminders will not work if the browser is closed, the tab is closed, or the device is switched
  off or asleep. Browsers may also slow down timers in background tabs.
- **Browser notifications need permission.** If you block them, only in-app alerts appear.
  Some mobile browsers (for example Chrome on Android) do not allow page notifications without a
  service worker. In-app alerts and spoken reminders still work there.
- **Voice**: speech recognition works in Chrome and Edge (it usually needs internet) and is
  missing in some browsers such as Firefox. Kannada and Hindi voices depend on what is installed on
  your device. Voice *commands* are best in English; Kannada and Hindi recognise only a few keywords.
  Assistant replies are spoken in English. Browsers may block spoken reminders until you have
  interacted with the page.
- **OCR**: Tesseract.js downloads its engine and English language data from a CDN the first time,
  so the first scan needs internet. Handwriting and low-quality photos often give poor results.
  The scanner reads English text only.
- **Data is local.** It exists only in this browser profile on this device. It is not synced or
  backed up, and clearing browser data removes it.
- A dose that is more than 2 hours overdue is shown as "Missed" and no longer triggers an alert.
- This is a personal organisation prototype, **not a medical device**. It does not recommend
  medicines, change doses, interpret unclear prescriptions or provide emergency services. In an
  emergency, call your local emergency number.
