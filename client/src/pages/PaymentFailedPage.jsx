import { Link, useLocation } from 'react-router-dom';
import { LifeBuoy, RefreshCw, XCircle } from 'lucide-react';

export default function PaymentFailedPage() {
  const { state } = useLocation();
  const error = state?.error || 'Your payment could not be completed. No amount was deducted or no enrollment was created.';
  const course = state?.course;

  return (
    <div className="mx-auto max-w-xl px-4 py-16 animate-fade-up">
      <div className="rounded-2xl border border-rose-200 bg-white p-8 text-center shadow-lg dark:border-rose-900 dark:bg-slate-900">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950 dark:text-rose-400">
          <XCircle className="h-9 w-9" />
        </div>
        <h1 className="mt-4 text-3xl font-extrabold text-slate-900 dark:text-white">
          Payment Unsuccessful
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">{error}</p>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {course?.slug && (
            <>
              <Link
                to={`/checkout/${course.slug}`}
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-500"
              >
                <RefreshCw className="h-4 w-4" /> Try Again
              </Link>
              <Link
                to={`/courses/${course.slug}`}
                className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100"
              >
                Return to Course
              </Link>
            </>
          )}
          <Link
            to="/contact"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100"
          >
            <LifeBuoy className="h-4 w-4" /> Contact Support
          </Link>
        </div>
      </div>
    </div>
  );
}
