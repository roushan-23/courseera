import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import AuthSplitLayout from '../components/AuthSplitLayout';
import { useAuth } from '../context/AuthContext';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token') || '';
  const { verifyEmail } = useAuth();
  const [status, setStatus] = useState('verifying');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token) {
      setStatus('error');
      setError('Missing verification token.');
      return;
    }
    verifyEmail(token)
      .then(() => setStatus('success'))
      .catch((err) => {
        setStatus('error');
        setError(err.message);
      });
  }, [token]);

  return (
    <AuthSplitLayout>
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xl dark:border-slate-800 dark:bg-slate-900">
        {status === 'verifying' && <p className="text-sm text-slate-500">Verifying your email...</p>}
        {status === 'success' && (
          <>
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
            <h1 className="mt-3 text-xl font-extrabold">Email Verified!</h1>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Your email address is now verified.
            </p>
            <Link to="/courses" className="mt-5 inline-block rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white">
              Explore Courses
            </Link>
          </>
        )}
        {status === 'error' && (
          <>
            <XCircle className="mx-auto h-10 w-10 text-rose-500" />
            <h1 className="mt-3 text-xl font-extrabold">Verification Failed</h1>
            <p className="mt-1 text-sm text-rose-600">{error}</p>
            <Link to="/login" className="mt-5 inline-block text-xs font-semibold text-indigo-600">
              Back to Login
            </Link>
          </>
        )}
      </div>
    </AuthSplitLayout>
  );
}
