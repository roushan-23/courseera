import { useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { BookOpen, CheckCircle2, Download, PlayCircle } from 'lucide-react';
import { api, formatInr } from '../lib/api';

export default function PaymentSuccessPage() {
  const { state } = useLocation();
  const [params] = useSearchParams();
  const orderId = params.get('order_id');

  const [payment, setPayment] = useState(state?.payment || null);
  const [courseSlug, setCourseSlug] = useState(state?.course?.slug || '');

  useEffect(() => {
    if (orderId) {
      api(`/payments/order/${encodeURIComponent(orderId)}`)
        .then((d) => {
          setPayment(d.payment);
          setCourseSlug(d.payment?.course_slug || '');
        })
        .catch(() => {});
    }
  }, [orderId]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-16 animate-fade-up">
      <div className="rounded-2xl border border-emerald-200 bg-white p-8 text-center shadow-lg dark:border-emerald-900 dark:bg-slate-900">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
          <CheckCircle2 className="h-9 w-9" />
        </div>
        <h1 className="mt-4 text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
          Payment Successful! Your course is now available.
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Congratulations! Your course enrollment has been confirmed and unlocked automatically.
        </p>

        {payment && (
          <div className="mt-6 grid gap-3 rounded-xl bg-slate-50 p-5 text-left text-xs sm:grid-cols-2 dark:bg-slate-800/60">
            <div>
              <span className="text-slate-500">Student Name</span>
              <div className="font-bold">{payment.student_name || 'Student'}</div>
            </div>
            <div>
              <span className="text-slate-500">Course Name</span>
              <div className="font-bold">{payment.course_title}</div>
            </div>
            <div>
              <span className="text-slate-500">Amount Paid</span>
              <div className="font-bold text-emerald-600">{formatInr(payment.amount_inr)}</div>
            </div>
            <div>
              <span className="text-slate-500">Payment ID</span>
              <div className="font-mono font-semibold">{payment.razorpay_payment_id}</div>
            </div>
            <div>
              <span className="text-slate-500">Transaction Date</span>
              <div className="font-semibold">
                {new Date(payment.paid_at || Date.now()).toLocaleString('en-IN', {
                  dateStyle: 'medium',
                  timeStyle: 'medium',
                  timeZone: 'Asia/Kolkata',
                })}
              </div>
            </div>
            <div>
              <span className="text-slate-500">Status</span>
              <div className="font-bold text-emerald-600">Paid &amp; Enrollment Confirmed</div>
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            to={courseSlug ? `/learn/${courseSlug}` : '/student/dashboard'}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-500"
          >
            <PlayCircle className="h-4 w-4" /> Start Learning
          </Link>
          {payment?.razorpay_order_id && (
            <a
              href={`/api/payments/${encodeURIComponent(payment.razorpay_order_id)}/receipt?token=${encodeURIComponent(localStorage.getItem('cc_token') || '')}`}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-500"
            >
              <Download className="h-4 w-4" /> Download Receipt (PDF)
            </a>
          )}
          <Link
            to="/student/my-courses"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-300 px-6 py-3 text-sm font-bold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-100"
          >
            <BookOpen className="h-4 w-4" /> Go to My Courses
          </Link>
        </div>
      </div>
    </div>
  );
}
