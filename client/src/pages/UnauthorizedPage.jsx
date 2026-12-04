import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

export default function UnauthorizedPage() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center px-4 text-center animate-fade-up">
      <ShieldAlert className="h-14 w-14 text-rose-500" />
      <h1 className="mt-4 text-3xl font-extrabold text-slate-900 dark:text-white">
        Access Denied
      </h1>
      <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
        You do not have permission to view this page with your current account role.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-500">
          Go Home
        </Link>
        <Link to="/login" className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-bold dark:border-slate-700">
          Switch Account
        </Link>
      </div>
    </div>
  );
}
