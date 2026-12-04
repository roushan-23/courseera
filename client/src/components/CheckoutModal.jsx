import { useEffect, useId, useRef, useState } from 'react';
import { CreditCard, Landmark, ShieldCheck, Smartphone, X } from 'lucide-react';
import { api, formatInr } from '../lib/api';

const METHODS = [
  { id: 'UPI', label: 'UPI (GPay, PhonePe, Paytm)', icon: Smartphone },
  { id: 'Debit Card', label: 'Debit Card', icon: CreditCard },
  { id: 'Credit Card', label: 'Credit Card', icon: CreditCard },
  { id: 'Net Banking', label: 'Net Banking', icon: Landmark },
];

export default function CheckoutModal({ open, course, user, onClose, onSuccess }) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [method, setMethod] = useState('UPI');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  // Fallback light-dismiss for browsers without closedby="any"
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    let pressedOutside = false;
    const outside = (e) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };
    const onDown = (e) => {
      pressedOutside = outside(e);
    };
    const onUp = (e) => {
      if (pressedOutside && outside(e)) onClose();
    };
    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [onClose]);

  const handlePay = async () => {
    if (!course) return;
    setLoading(true);
    setError('');
    try {
      const order = await api('/payments/create-order', {
        method: 'POST',
        body: { courseId: course.id, paymentMethod: method },
      });

      if (order.mode === 'razorpay_live' && window.Razorpay) {
        const options = {
          key: order.keyId,
          amount: order.amount,
          currency: 'INR',
          name: 'Courseera',
          description: course.title,
          order_id: order.orderId,
          prefill: {
            name: user?.name || '',
            email: user?.email || '',
            contact: user?.phone || '',
          },
          theme: { color: '#4f46e5' },
          handler: async (response) => {
            try {
              const verified = await api('/payments/verify', {
                method: 'POST',
                body: {
                  ...response,
                  paymentMethod: method,
                },
              });
              onSuccess(verified.payment);
            } catch (err) {
              setError(err.message);
            }
          },
        };
        const rzp = new window.Razorpay(options);
        rzp.open();
        setLoading(false);
        return;
      }

      // Local development sandbox flow with real HMAC-SHA256 verification
      const auth = await api('/payments/sandbox-authorize', {
        method: 'POST',
        body: { orderId: order.orderId },
      });

      const verified = await api('/payments/verify', {
        method: 'POST',
        body: {
          ...auth,
          paymentMethod: method,
        },
      });
      onSuccess(verified.payment);
    } catch (err) {
      setError(err.message || 'Payment failed.');
    } finally {
      setLoading(false);
    }
  };

  if (!course) return null;

  return (
    <dialog
      ref={dialogRef}
      closedby="any"
      aria-labelledby={titleId}
      onClose={onClose}
      className="m-auto w-full max-w-md rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
    >
      <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
        <h1 id={titleId} className="text-lg font-bold">
          Complete Course Enrollment
        </h1>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close checkout"
          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-slate-800"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="space-y-5 p-6">
        <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
          <div className="text-xs font-medium text-slate-500 dark:text-slate-400">Course</div>
          <div className="mt-0.5 font-semibold">{course.title}</div>
          <div className="mt-2 flex items-baseline justify-between">
            <span className="text-xs text-slate-500">Total Payable (INR)</span>
            <span className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
              {formatInr(course.price_inr)}
            </span>
          </div>
        </div>

        <div>
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Select Payment Method
          </p>
          <div className="grid grid-cols-1 gap-2">
            {METHODS.map((m) => {
              const Icon = m.icon;
              const active = method === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMethod(m.id)}
                  className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium transition ${
                    active
                      ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:border-indigo-500 dark:bg-indigo-950/50 dark:text-indigo-300'
                      : 'border-slate-200 hover:border-slate-300 dark:border-slate-700 dark:hover:border-slate-600'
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

        <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
          <ShieldCheck className="h-4 w-4 text-emerald-500" />
          <span>Secured with Razorpay HMAC-SHA256 signature verification</span>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handlePay}
          className="w-full rounded-xl bg-indigo-600 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-500 disabled:opacity-60"
        >
          {loading ? 'Processing Payment...' : `Pay ${formatInr(course.price_inr)} via ${method}`}
        </button>
      </div>
    </dialog>
  );
}
