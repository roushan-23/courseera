import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  ExternalLink,
  Loader2,
  Lock,
  ShieldCheck,
  Tag,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, formatInr } from '../lib/api';

export default function CheckoutPage() {
  const { idOrSlug } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  useEffect(() => {
    setLoading(true);
    api(`/courses/${idOrSlug}`)
      .then((res) => setData(res))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [idOrSlug]);

  if (loading) {
    return <div className="py-20 text-center text-sm text-slate-500">Loading payment summary...</div>;
  }

  if (!data?.course) {
    return (
      <div className="py-20 text-center">
        <p className="font-bold">Course not found.</p>
        <Link to="/courses" className="mt-2 inline-block text-sm text-indigo-600">
          Explore Courses
        </Link>
      </div>
    );
  }

  const { course, enrollment } = data;
  const promoDiscount = appliedCoupon?.discountInr || 0;
  const finalAmount = Math.max(1, course.price_inr - promoDiscount);
  const basePrice = Math.round(finalAmount / 1.18);
  const gstAmount = finalAmount - basePrice;
  const savings = Math.max(0, (course.original_price_inr || course.price_inr) - course.price_inr);

  const handleApplyCoupon = async (codeOverride) => {
    const code = (typeof codeOverride === 'string' ? codeOverride : couponInput).trim().toUpperCase();
    if (!code) return;
    setApplyingCoupon(true);
    setCouponError('');
    try {
      const res = await api('/payments/validate-coupon', {
        method: 'POST',
        body: { courseId: course.id, couponCode: code },
      });
      setAppliedCoupon(res);
      setCouponInput(res.code);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message || 'Invalid promo code.');
    } finally {
      setApplyingCoupon(false);
    }
  };

  if (enrollment) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center animate-fade-up">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-500" />
        <h1 className="mt-4 text-2xl font-extrabold">Already Enrolled!</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          You have already purchased <strong>{course.title}</strong>.
        </p>
        <Link
          to={`/learn/${course.slug}`}
          className="mt-6 inline-block rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-500"
        >
          Go to Course
        </Link>
      </div>
    );
  }

  const handleProceedToPayment = async () => {
    setPaying(true);
    setError('');
    try {
      const order = await api('/payments/create-order', {
        method: 'POST',
        body: { courseId: course.id, couponCode: appliedCoupon?.code || '' },
      });

      if (order.mode === 'sandbox') {
        navigate(`/gateway/razorpay-sandbox/${encodeURIComponent(order.orderId)}`);
        return;
      }

      if (!window.Razorpay) {
        throw new Error('Razorpay Checkout script failed to load. Please check your internet connection and refresh.');
      }

      const callbackUrl = `${window.location.protocol}//${window.location.hostname}:5000/api/payments/razorpay-callback`;

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: 'INR',
        name: 'Courseera',
        description: course.title,
        order_id: order.orderId,
        redirect: true,
        callback_url: callbackUrl,
        prefill: {
          name: user?.name || '',
          email: user?.email || '',
          contact: user?.phone || '',
        },
        notes: {
          courseSlug: course.slug,
        },
        theme: { color: '#4f46e5' },
        modal: {
          ondismiss: async () => {
            await api('/payments/mark-failed', {
              method: 'POST',
              body: { razorpay_order_id: order.orderId, reason: 'Payment cancelled by student' },
            }).catch(() => {});
            navigate('/payment/failed', {
              state: { error: 'Payment was cancelled before completion.', course },
            });
          },
        },
      });

      rzp.on('payment.failed', async (resp) => {
        const errMsg = resp?.error?.description || 'Payment failed at Razorpay gateway.';
        await api('/payments/mark-failed', {
          method: 'POST',
          body: { razorpay_order_id: order.orderId, reason: errMsg },
        }).catch(() => {});
        navigate('/payment/failed', {
          state: { error: errMsg, course },
        });
      });

      rzp.open();
      setPaying(false);
    } catch (err) {
      setError(err.message || 'Could not initiate Razorpay Checkout.');
      setPaying(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8 animate-fade-up">
      <div className="mb-8 text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3.5 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
          <Lock className="h-3.5 w-3.5" /> Official Razorpay Redirect Checkout
        </span>
        <h1 className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
          You&apos;re one step away from starting your learning journey!
        </h1>
      </div>

      <div className="grid gap-8 lg:grid-cols-5">
        {/* Course Summary */}
        <div className="lg:col-span-3">
          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className={`bg-gradient-to-br ${course.thumbnail_gradient} p-6 text-white`}>
              <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-bold">
                {course.language_tag} • {course.level} • {course.duration}
              </span>
              <h2 className="mt-3 text-xl font-extrabold">{course.title}</h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-3 text-xs text-white/90">
                <span className="flex items-center gap-1.5">
                  <User className="h-3.5 w-3.5" /> Instructor: {course.instructor_name || 'Courseera Faculty'}
                </span>
                <span>• Last Enroll: {course.last_enroll_date || '7 Dec 2026'}</span>
                <span>• Starts: {course.start_date || '21 Dec 2026'}</span>
              </div>
            </div>
            <div className="space-y-3 p-6">
              <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-400">
                {course.description}
              </p>
              <div className="rounded-xl bg-slate-50 p-4 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">
                Clicking <strong>Proceed to Payment</strong> will launch Razorpay&apos;s official hosted checkout where you can pay via{' '}
                <strong>UPI, Google Pay, PhonePe, Paytm, UPI QR, Debit/Credit Card, or Net Banking</strong>.
              </div>
            </div>
          </div>
        </div>

        {/* Price Breakdown & Proceed */}
        <div className="lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h3 className="text-lg font-bold">Payment Summary</h3>

            <div className="mt-4 space-y-3 border-b border-slate-100 pb-4 text-sm dark:border-slate-800">
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Original Price</span>
                <span className="line-through">{formatInr(course.original_price_inr)}</span>
              </div>
              {savings > 0 && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Discount ({course.discount_percent}%)</span>
                  <span>-{formatInr(savings)}</span>
                </div>
              )}
              {appliedCoupon && (
                <div className="flex justify-between text-emerald-600 dark:text-emerald-400">
                  <span>Promo ({appliedCoupon.code})</span>
                  <span>-{formatInr(appliedCoupon.discountInr)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>Course Fee (Excl. GST)</span>
                <span>{formatInr(basePrice)}</span>
              </div>
              <div className="flex justify-between text-slate-600 dark:text-slate-400">
                <span>GST (18% Included)</span>
                <span>{formatInr(gstAmount)}</span>
              </div>
            </div>

            {/* Promo Code Box */}
            <div className="mt-4 border-b border-slate-100 pb-4 dark:border-slate-800">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                <Tag className="h-3.5 w-3.5 text-indigo-500" />
                <span>Have a Promo Code?</span>
              </div>
              {appliedCoupon ? (
                <div className="mt-2 flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs dark:border-emerald-900 dark:bg-emerald-950/40">
                  <div>
                    <span className="font-bold text-emerald-700 dark:text-emerald-300">
                      {appliedCoupon.code}
                    </span>{' '}
                    <span className="text-emerald-600 dark:text-emerald-400">
                      ({appliedCoupon.label})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAppliedCoupon(null);
                      setCouponInput('');
                      setCouponError('');
                    }}
                    className="rounded p-0.5 text-emerald-700 hover:bg-emerald-100 dark:text-emerald-300"
                    title="Remove promo code"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : (
                <>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Enter code (e.g. WELCOME20)"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold uppercase outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
                    />
                    <button
                      type="button"
                      disabled={applyingCoupon || !couponInput.trim()}
                      onClick={() => handleApplyCoupon()}
                      className="shrink-0 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-indigo-600 dark:hover:bg-indigo-500"
                    >
                      {applyingCoupon ? '...' : 'Apply'}
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {['WELCOME20', 'STUDENT10', 'FESTIVE500'].map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleApplyCoupon(code)}
                        className="rounded-lg border border-dashed border-indigo-300 bg-indigo-50/70 px-2 py-0.5 text-[10px] font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300"
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                </>
              )}
              {couponError && (
                <p className="mt-1.5 text-[11px] font-medium text-rose-600 dark:text-rose-400">
                  {couponError}
                </p>
              )}
            </div>

            <div className="mt-4 flex items-baseline justify-between">
              <span className="text-base font-bold">Total Amount (INR)</span>
              <span className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {formatInr(finalAmount)}
              </span>
            </div>
            <p className="mt-1 text-right text-[11px] text-slate-500">No hidden charges</p>

            {error && (
              <div className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
                {error}
              </div>
            )}

            <button
              type="button"
              disabled={paying}
              onClick={handleProceedToPayment}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 py-3.5 text-sm font-bold text-white shadow-md hover:from-indigo-500 hover:to-violet-500 disabled:opacity-60"
            >
              {paying ? <Loader2 className="h-4 w-4 animate-spin" /> : <ExternalLink className="h-4 w-4" />}
              {paying ? 'Redirecting to Razorpay...' : 'Proceed to Payment'}
            </button>

            <div className="mt-4 flex items-center justify-center gap-2 text-xs text-slate-500">
              <ShieldCheck className="h-4 w-4 text-emerald-500" />
              <span>Secured by Official Razorpay Gateway</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
