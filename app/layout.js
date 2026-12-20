import './globals.css';

export const metadata = {
  title: 'MindCare AI – Smart Medicine Reminder & Health Companion',
  description:
    'Organise your medicines, get reminders while the app is open, track doses and keep an emergency health card. Data stays in your browser.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-gradient-to-br from-sky-50 via-white to-violet-50 font-sans text-slate-800 antialiased">
        {children}
      </body>
    </html>
  );
}
