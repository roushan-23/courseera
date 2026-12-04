import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { CreditCard, Landmark, Loader2, ShieldCheck, Smartphone, XCircle } from 'lucide-react';
import { api, formatInr } from '../lib/api';

const METHODS = [
  { id: 'UPI', label: 'UPI (Google Pay, PhonePe, Paytm, UPI QR)', icon: Smartphone },
  { id: 'Debit Card', label: 'Debit Card', icon: CreditCard },
  { id: 'Credit Card', label: 'Credit Card', icon: CreditCard },
  { id: 'Net Banking', label: 'Net Banking (SBI, HDFC, ICICI, Axis)', icon: Landmark },
];

export default function RazorpaySandboxPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [payment, setPayment] = useState(null);
  const [method, setMethod] = useState('UPI');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/payments/order/${encodeURIComponent(orderId)}`)
      .then((d) => setPayment(d.payment))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [orderId]);

  const handleCompleteTestPayment = async () => {
    setProcessing(true);
    setError('');
    try {
      const auth = await api('/payments/sandbox-authorize', {
        method: 'POST',
        body: { orderId },
      });
      const verified = await api('/payments/verify', {
        method: 'POST',
        body: { ...auth, paymentMethod: method },
      });
      navigate(`/payment/success?order_id=${encodeURIComponent(orderId)}`, {
        state: {
          payment: verified.payment,
          course: { slug: payment?.course_slug, title: payment?.course_title },
        },
        replace: true,
      });
    } catch (err) {
      setError(err.message);
      setProcessing(false);
    }
  };

  const handleCancelOrFail = async () => {
    setProcessing(true);
    await api('/payments/mark-failed', {
      method: 'POST',
      body: { razorpay_order_id: orderId, reason: 'Payment cancelled by student on Test Gateway.' },
    }).catch(() => {});
    navigate('/payment/failed', {
      state: {
        error: 'Payment was cancelled before completion.',
        course: { slug: payment?.course_slug, title: payment?.course_title },
      },
      replace: true,
    });
  };

  if (loading) {
    return <div className="py-20 text-center text-sm text-slate-500">Connecting to Razorpay Test Gateway...</div>;
  }

  return (
    <div className="mx-auto max-w-md px-4 py-12 animate-fade-up">
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        {/* Razorpay-style Header */}
        <div className="bg-indigo-700 px-6 py-5 text-white">
          <div className="flex items-center justify-between">
            <span className="text-sm font-extrabold tracking-wide">Courseera</span>
            <span className="text-xs font-semibold text-indigo-200">Secure INR Checkout</span>
          </div>
          {payment && (
            <div className="mt-3">
              <div className="text-xs text-indigo-200">{payment.course_title}</div>
              <div className="mt-0.5 text-2xl font-extrabold">{formatInr(payment.amount_inr)}</div>
            </div>
          )}
        </div>

        <div className="space-y-5 p-6">
          <div>
            <p className="mb-2.5 text-xs font-bold uppercase tracking-wider text-slate-500">
              Choose Payment Method
            </p>
            <div className="space-y-2">
              {METHODS.map((m) => {
                const Icon = m.icon;
                const active = method === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMethod(m.id)}
                    className={`flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-xs font-semibold transition ${
                      active
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-300'
                        : 'border-slate-200 hover:border-slate-300 dark:border-slate-700'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{m.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {error && (
            <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
              {error}
            </div>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              disabled={processing}
              onClick={handleCompleteTestPayment}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-md hover:bg-indigo-500 disabled:opacity-60"
            >
              {processing && <Loader2 className="h-4 w-4 animate-spin" />}
              Pay {payment ? formatInr(payment.amount_inr) : ''} via {method}
            </button>
            <button
              type="button"
              disabled={processing}
              onClick={handleCancelOrFail}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-slate-200 py-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              <XCircle className="h-3.5 w-3.5" /> Cancel Payment
            </button>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            <span>Order ID: {orderId}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
