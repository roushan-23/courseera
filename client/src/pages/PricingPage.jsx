import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, IndianRupee } from 'lucide-react';
import { api, formatInr } from '../lib/api';

export default function PricingPage() {
  const [courses, setCourses] = useState([]);

  useEffect(() => {
    api('/courses').then((d) => setCourses(d.courses || [])).catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8 animate-fade-up">
      <div className="mx-auto max-w-2xl text-center">
        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
          <IndianRupee className="h-3.5 w-3.5" /> Transparent Indian Rupee (INR) Pricing
        </span>
        <h1 className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
          Premium, Affordable Courses (₹2,500 – ₹5,000)
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          One-time payment per course via Razorpay (UPI, Debit/Credit Cards, Net Banking). No hidden charges.
        </p>
      </div>

      <div className="mt-10 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/60">
              <tr>
                <th className="px-6 py-4">Course</th>
                <th className="px-6 py-4">Level</th>
                <th className="px-6 py-4">Duration</th>
                <th className="px-6 py-4">Original</th>
                <th className="px-6 py-4">Discounted Price (INR)</th>
                <th className="px-6 py-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {courses.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                  <td className="px-6 py-4 font-semibold text-slate-900 dark:text-white">{c.title}</td>
                  <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{c.level}</td>
                  <td className="px-6 py-4 text-slate-600 dark:text-slate-400">{c.duration}</td>
                  <td className="px-6 py-4 text-slate-400 line-through">{formatInr(c.original_price_inr)}</td>
                  <td className="px-6 py-4">
                    <span className="text-lg font-extrabold text-indigo-600 dark:text-indigo-400">
                      {formatInr(c.price_inr)}
                    </span>
                    {c.discount_percent > 0 && (
                      <span className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                        {c.discount_percent}% OFF
                      </span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <Link
                      to={`/courses/${c.slug}`}
                      className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
                    >
                      Enroll
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-10 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
        <h2 className="text-xl font-extrabold text-slate-900 dark:text-white">
          What Every Paid Course Includes
        </h2>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          All 11 courses include full access to every feature below with zero hidden charges.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            'Weekly live instructor-led classes',
            'Complete course syllabus',
            'Practical coding exercises',
            'Weekly tests and assessments',
            'Assignments and mini-projects',
            'Doubt-clearing sessions',
            'Recorded class sessions',
            'Student performance tracking',
            'Final course examination',
            'Downloadable certificate after successful completion',
          ].map((perk) => (
            <div
              key={perk}
              className="flex items-center gap-2.5 rounded-xl bg-slate-50 p-3.5 text-xs font-medium dark:bg-slate-800/60"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              <span>{perk}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
