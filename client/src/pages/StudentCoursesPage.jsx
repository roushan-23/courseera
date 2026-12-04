import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CreditCard, PlayCircle } from 'lucide-react';
import Breadcrumbs from '../components/Breadcrumbs';
import { useAuth } from '../context/AuthContext';
import { api, formatInr } from '../lib/api';

export default function StudentCoursesPage() {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState([]);
  const [payments, setPayments] = useState([]);

  useEffect(() => {
    Promise.all([api('/courses/enrolled/my'), api('/payments/history')])
      .then(([enr, pay]) => {
        setEnrollments(enr.enrollments || []);
        setPayments(pay.payments || []);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-8 p-6 sm:p-8 animate-fade-up">
      <Breadcrumbs items={[{ label: 'Dashboard', to: '/student/dashboard' }, { label: 'My Courses' }]} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">My Courses</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Continue learning from your last completed lesson or view payment receipts.
          </p>
        </div>
        <Link to="/courses" className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-500">
          Explore More Courses
        </Link>
      </div>

      {enrollments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center dark:border-slate-700">
          <BookOpen className="mx-auto h-10 w-10 text-indigo-500" />
          <p className="mt-3 text-sm font-semibold">You haven&apos;t enrolled in any courses yet.</p>
          <Link to="/courses" className="mt-4 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white">
            Browse Courses
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2">
          {enrollments.map((e) => (
            <div key={e.id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className={`bg-gradient-to-br ${e.thumbnail_gradient || 'from-indigo-600 to-violet-600'} p-4 text-white`}>
                <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">
                  {e.language_tag} • {e.level}
                </span>
                <h2 className="mt-2 text-lg font-bold">{e.title}</h2>
                <p className="text-xs text-white/85">Instructor: {e.instructor_name}</p>
              </div>
              <div className="p-5">
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span className="text-slate-500">{e.live_schedule}</span>
                  <span>{e.progress_percent}%</span>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                  <div className="h-full bg-indigo-600 transition-all" style={{ width: `${e.progress_percent}%` }} />
                </div>
                <div className="mt-4 flex gap-2">
                  <Link
                    to={`/learn/${e.slug}`}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-xs font-bold text-white hover:bg-indigo-500"
                  >
                    <PlayCircle className="h-4 w-4" /> Start / Continue Learning
                  </Link>
                  <Link
                    to={`/courses/${e.slug}`}
                    className="rounded-xl border border-slate-200 px-3.5 py-2.5 text-xs font-semibold dark:border-slate-700"
                  >
                    Details
                  </Link>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Payment History */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <CreditCard className="h-5 w-5 text-indigo-500" /> Payment History &amp; Receipts
        </h2>
        <div className="mt-4 space-y-2.5">
          {payments.length === 0 ? (
            <p className="text-xs text-slate-500">No transactions yet.</p>
          ) : (
            payments.map((p) => (
              <div key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
                <div>
                  <div className="font-bold">{p.course_title}</div>
                  <div className="text-slate-500">
                    {p.payment_method} • Order: {p.razorpay_order_id} •{' '}
                    {new Date(p.paid_at || p.created_at).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                      timeZone: 'Asia/Kolkata',
                    })}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <div className="text-right">
                    <div className="font-bold">{formatInr(p.amount_inr)}</div>
                    <span className="text-[11px] font-semibold uppercase text-emerald-600">{p.status}</span>
                  </div>
                  {p.status === 'paid' && (
                    <button
                      type="button"
                      onClick={() => {
                        const txt = `Courseera Receipt\nStudent: ${user?.name}\nCourse: ${p.course_title}\nAmount: ₹${p.amount_inr}\nPayment ID: ${p.razorpay_payment_id}\nOrder ID: ${p.razorpay_order_id}`;
                        const blob = new Blob([txt], { type: 'text/plain;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = `Receipt-${p.razorpay_order_id}.txt`;
                        a.click();
                        URL.revokeObjectURL(url);
                      }}
                      className="rounded-lg border border-indigo-200 px-2.5 py-1 font-semibold text-indigo-600 dark:border-indigo-800 dark:text-indigo-400"
                    >
                      Receipt
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
