# MindCare AI – Smart Medicine Reminder & Health Companion

A frontend-only web application that helps users organise medicines, receive reminders while the app is open, track doses, monitor expiry dates and maintain a printable emergency health card.

- No backend, database or API key required.
- All data is stored in the browser's LocalStorage.
- Built with Next.js 15 (App Router), React, JavaScript, Tailwind CSS, Lucide icons, Tesseract.js (OCR), Browser Notification API and Web Speech API.

**Disclaimer:** MindCare AI helps users organise medicine schedules and personal health information. It does not diagnose diseases, prescribe medicines or replace advice from qualified healthcare professionals.

## 1. Requirements

- Node.js 18.18 or newer (Node 20 or 22 LTS recommended).
- Modern browser (Chrome or Edge recommended for voice features).

Check versions:

```powershell
node -v
npm -v
```

## 2. Open the Project in VS Code

1. Open VS Code.
2. Select File → Open Folder.
3. Select the `mindcare-ai-reminder` folder.
4. Open Terminal → New Terminal.

## 3. Install and Run

```powershell
npm install
npm run dev
```

Open `http://localhost:3000` in your browser.

For a production build:

```powershell
npm run build
npm run start
```

If PowerShell blocks npm scripts:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

## 4. Project Structure

```text
mindcare-ai-reminder/
├── app/
├── components/
│   ├── AppProvider.js
│   ├── AppShell.js
│   ├── Sidebar.js
│   ├── Dashboard.js
│   ├── MedicineForm.js
│   ├── MedicineList.js
│   ├── ReminderCard.js
│   ├── ExpiryAlerts.js
│   ├── PrescriptionScanner.js
│   ├── VoiceAssistant.js
│   ├── MedicineHistory.js
│   ├── HealthProfile.js
│   ├── EmergencyCard.js
│   └── Settings.js
├── lib/
│   ├── helpers.js
│   ├── storage.js
│   ├── reminders.js
│   └── speech.js
├── public/
├── package.json
├── package-lock.json
├── next.config.mjs
├── tailwind.config.js
└── README.md
```

## 5. Implemented Features

### Dashboard
Displays active medicines, today's doses, taken and skipped doses, upcoming reminders, expiry alerts, daily completion statistics and a weekly completion chart.

### Medicine Management
Users can add, view, edit, delete and search medicines. Medicine details include name, dosage, type, quantity, instructions, dates, reminder times and notes.

### Smart Medicine Reminders
Browser notifications and in-app alerts display medicine details and provide options to mark a dose as taken, skip a dose or receive a reminder later.

### Intake Tracking and History
Records taken and skipped doses with date and time. Includes missed and upcoming doses, completion percentages, date filters and undo functionality.

### Prescription Scanner
Uses Tesseract.js OCR to extract text from uploaded prescription images. Users can review and edit extracted text before using it.

### Voice Assistant
Supports voice and typed commands to view medicines, check today's reminders and access medicine history. Speech output supports available English, Kannada and Hindi voices.

### Expiry Alerts
Identifies expired medicines and medicines expiring within 30 days.

### Emergency Health Card
Creates a printable emergency health card using information entered in the health profile.

### Settings
Includes notification preferences, reminder timing, speech language, larger text, notification testing and data-clearing options.

### Local Storage
Stores medicine information and dose history in the browser so information remains available after refreshing the page.

## 6. Known Limitations

- Reminders work only while the application is open. They are not guaranteed when the browser is closed or the device is asleep.
- Browser notifications require user permission.
- Voice recognition depends on browser support and may require internet access.
- OCR requires downloading its engine and English language data the first time.
- Data is stored locally and is not automatically synchronised or backed up.
- A dose more than two hours overdue is shown as missed.
- This is a personal medicine organisation prototype, not a medical device. It does not recommend medicines, change doses or provide emergency services.

In an emergency, contact your local emergency services.
