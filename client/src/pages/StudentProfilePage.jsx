import { useEffect, useState } from 'react';
import Breadcrumbs from '../components/Breadcrumbs';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

export default function StudentProfilePage() {
  const { user, setUser } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [saved, setSaved] = useState('');

  useEffect(() => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaved('');
    const res = await api('/auth/profile', {
      method: 'PATCH',
      body: { name, phone },
    });
    setUser(res.user);
    setSaved('Profile updated successfully!');
  };

  return (
    <div className="space-y-6 p-6 sm:p-8 animate-fade-up">
      <Breadcrumbs items={[{ label: 'Dashboard', to: '/student/dashboard' }, { label: 'Profile' }]} />
      <h1 className="text-2xl font-extrabold sm:text-3xl">My Profile</h1>

      <form onSubmit={handleSave} className="max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div>
          <label className="mb-1 block text-xs font-semibold">Full Name</label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold">Email Address</label>
          <input
            type="email"
            disabled
            value={user?.email || ''}
            className="w-full rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm text-slate-500 dark:border-slate-700 dark:bg-slate-800/60"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-semibold">Mobile Number (+91)</label>
          <input
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
        </div>
        <div className="flex items-center gap-3">
          <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-500">
            Save Profile
          </button>
          {saved && <span className="text-xs font-semibold text-emerald-600">{saved}</span>}
        </div>
      </form>
    </div>
  );
}
