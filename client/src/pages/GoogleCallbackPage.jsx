import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Loader2, XCircle } from 'lucide-react';
import AuthSplitLayout from '../components/AuthSplitLayout';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

export default function GoogleCallbackPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { setUser } = useAuth();
  const [error, setError] = useState('');

  useEffect(() => {
    const code = params.get('code');
    const errParam = params.get('error');

    if (errParam) {
      setError('Google sign-in was cancelled.');
      return;
    }
    if (!code) {
      setError('Missing Google authorization code.');
      return;
    }

    api('/auth/google/callback', {
      method: 'POST',
      body: { code },
    })
      .then((data) => {
        localStorage.setItem('cc_token', data.token);
        setUser(data.user);
        navigate('/dashboard', { replace: true });
      })
      .catch((err) => {
        setError(err.message || 'Google authentication failed.');
      });
  }, [params, navigate, setUser]);

  return (
    <AuthSplitLayout>
      <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xl dark:border-slate-800 dark:bg-slate-900">
        {error ? (
          <>
            <XCircle className="mx-auto h-10 w-10 text-rose-500" />
            <h1 className="mt-3 text-lg font-bold">Google Sign-In Failed</h1>
            <p className="mt-1 text-sm text-rose-600">{error}</p>
            <Link to="/login" className="mt-5 inline-block text-xs font-semibold text-indigo-600 hover:underline">
              Back to Login
            </Link>
          </>
        ) : (
          <div className="flex flex-col items-center gap-3 py-6">
            <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
            <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
              Completing Google sign-in...
            </p>
          </div>
        )}
      </div>
    </AuthSplitLayout>
  );
}
