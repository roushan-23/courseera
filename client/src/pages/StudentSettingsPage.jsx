import { Link } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import Breadcrumbs from '../components/Breadcrumbs';
import { useTheme } from '../context/ThemeContext';

export default function StudentSettingsPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <div className="space-y-6 p-6 sm:p-8 animate-fade-up">
      <Breadcrumbs items={[{ label: 'Dashboard', to: '/student/dashboard' }, { label: 'Settings' }]} />
      <h1 className="text-2xl font-extrabold sm:text-3xl">Account Settings</h1>

      <div className="max-w-xl space-y-5 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div>
            <div className="font-bold">Appearance Theme</div>
            <p className="text-xs text-slate-500">Current theme: {theme}</p>
          </div>
          <button
            type="button"
            onClick={toggleTheme}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold dark:border-slate-700"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            Switch Theme
          </button>
        </div>

        <div className="flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
          <div>
            <div className="font-bold">Password &amp; Security</div>
            <p className="text-xs text-slate-500">Reset your account password anytime.</p>
          </div>
          <Link to="/forgot-password" className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white">
            Reset Password
          </Link>
        </div>
      </div>
    </div>
  );
}
