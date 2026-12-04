import { Link } from 'react-router-dom';
import { Compass } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="mx-auto flex min-h-[65vh] max-w-lg flex-col items-center justify-center px-4 text-center animate-fade-up">
      <Compass className="h-14 w-14 text-indigo-500" />
      <h1 className="mt-4 text-4xl font-extrabold text-slate-900 dark:text-white">404</h1>
      <p className="mt-2 text-base font-semibold text-slate-700 dark:text-slate-300">
        Page Not Found
      </p>
      <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <div className="mt-6 flex gap-3">
        <Link to="/" className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-500">
          Back to Home
        </Link>
        <Link to="/courses" className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-bold dark:border-slate-700">
          Explore Courses
        </Link>
      </div>
    </div>
  );
}
