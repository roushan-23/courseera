import { useEffect, useState } from 'react';
import { Award, Flame, Trophy } from 'lucide-react';
import { api } from '../lib/api';

export default function LeaderboardPage() {
  const [leaders, setLeaders] = useState([]);

  useEffect(() => {
    api('/engage/leaderboard').then((d) => setLeaders(d.leaders || [])).catch(() => {});
  }, []);

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-12 sm:px-6 lg:px-8 animate-fade-up">
      <div className="text-center">
        <Trophy className="mx-auto h-9 w-9 text-amber-500" />
        <h1 className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
          Student XP Leaderboard
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Earn XP by completing lessons, solving daily challenges, passing tests, and attending live classes.
        </p>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500 dark:border-slate-800 dark:bg-slate-800/60">
            <tr>
              <th className="px-6 py-4">Rank</th>
              <th className="px-6 py-4">Student</th>
              <th className="px-6 py-4">Level</th>
              <th className="px-6 py-4">Streak</th>
              <th className="px-6 py-4">Badges</th>
              <th className="px-6 py-4 text-right">XP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {leaders.map((l) => (
              <tr key={l.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                <td className="px-6 py-4 font-extrabold text-indigo-600">#{l.rank}</td>
                <td className="px-6 py-4 font-bold">{l.name}</td>
                <td className="px-6 py-4">Level {l.level}</td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center gap-1 text-amber-600">
                    <Flame className="h-4 w-4" /> {l.streak_days}d
                  </span>
                </td>
                <td className="px-6 py-4">
                  <span className="inline-flex items-center gap-1 text-indigo-600">
                    <Award className="h-4 w-4" /> {l.badge_count}
                  </span>
                </td>
                <td className="px-6 py-4 text-right font-extrabold">{l.xp_points} XP</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
