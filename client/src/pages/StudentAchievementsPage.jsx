import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Download, Flame, Trophy } from 'lucide-react';
import Breadcrumbs from '../components/Breadcrumbs';
import { api } from '../lib/api';

export default function StudentAchievementsPage() {
  const [gamify, setGamify] = useState(null);
  const [certs, setCerts] = useState([]);

  useEffect(() => {
    Promise.all([api('/engage/stats'), api('/certificates/my')])
      .then(([g, c]) => {
        setGamify(g);
        setCerts(c.certificates || []);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-8 p-6 sm:p-8 animate-fade-up">
      <Breadcrumbs items={[{ label: 'Dashboard', to: '/student/dashboard' }, { label: 'Achievements' }]} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Achievements, Badges &amp; Certificates</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track your XP points, daily learning streak, unlocked badges, and earned certificates.
          </p>
        </div>
        <Link to="/leaderboard" className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-500">
          View Leaderboard
        </Link>
      </div>

      {gamify && (
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>XP &amp; Level</span>
              <Trophy className="h-5 w-5 text-amber-500" />
            </div>
            <div className="mt-2 text-2xl font-extrabold">{gamify.xp_points} XP • Level {gamify.level}</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Learning Streak</span>
              <Flame className="h-5 w-5 text-rose-500" />
            </div>
            <div className="mt-2 text-2xl font-extrabold">{gamify.streak_days} Days</div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Leaderboard Rank</span>
              <Award className="h-5 w-5 text-indigo-500" />
            </div>
            <div className="mt-2 text-2xl font-extrabold">#{gamify.leaderboard_rank}</div>
          </div>
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-lg font-bold">Unlocked Badges</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 md:grid-cols-3">
          {(gamify?.badges || []).length === 0 ? (
            <p className="text-xs text-slate-500">Complete lessons and challenges to unlock badges.</p>
          ) : (
            gamify.badges.map((b) => (
              <div key={b.id} className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4 dark:border-indigo-900 dark:bg-indigo-950/30">
                <div className="font-bold text-indigo-700 dark:text-indigo-300">{b.title}</div>
                <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">{b.description}</p>
              </div>
            ))
          )}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Earned Certificates</h2>
          <Link to="/certificates" className="text-xs font-semibold text-indigo-600">
            Verify / Claim More →
          </Link>
        </div>
        <div className="mt-4 space-y-3">
          {certs.length === 0 ? (
            <p className="text-xs text-slate-500">Complete a course to earn your PDF certificate.</p>
          ) : (
            certs.map((c) => (
              <div key={c.id} className="flex items-center justify-between rounded-xl border border-slate-100 p-4 text-xs dark:border-slate-800">
                <div>
                  <div className="font-bold">{c.course_title}</div>
                  <div className="font-mono text-slate-500">{c.certificate_uid}</div>
                </div>
                <a
                  href={`/api/certificates/${encodeURIComponent(c.certificate_uid)}/pdf`}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3.5 py-2 font-bold text-white"
                >
                  <Download className="h-3.5 w-3.5" /> PDF
                </a>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
