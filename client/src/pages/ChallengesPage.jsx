import { useEffect, useState } from 'react';
import { CheckCircle2, Code2, Eye, Lightbulb, Play, Trophy, XCircle } from 'lucide-react';
import { api } from '../lib/api';

export default function ChallengesPage() {
  const [challenges, setChallenges] = useState([]);
  const [active, setActive] = useState(null);
  const [code, setCode] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [result, setResult] = useState(null);
  const [running, setRunning] = useState(false);

  const load = () => {
    api('/engage/challenges').then((d) => {
      const list = d.challenges || [];
      setChallenges(list);
      if (list.length && !active) {
        setActive(list[0]);
        setCode(list[0].submission?.code || list[0].starter_code);
      }
    });
  };

  useEffect(() => {
    load();
  }, []);

  const selectChallenge = (c) => {
    setActive(c);
    setCode(c.submission?.code || c.starter_code);
    setShowHint(false);
    setShowSolution(false);
    setResult(null);
  };

  const handleRun = async () => {
    if (!active) return;
    setRunning(true);
    setResult(null);
    try {
      const res = await api(`/engage/challenges/${active.id}/submit`, {
        method: 'POST',
        body: { code, language: active.language },
      });
      setResult(res);
      load();
    } catch (err) {
      setResult({ error: err.message });
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-10 sm:px-6 lg:px-8 animate-fade-up">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
          Daily Coding Challenges
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Solve daily problems in Python, C, C++, Java, and JavaScript to earn XP and build your streak.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-3">
          {challenges.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => selectChallenge(c)}
              className={`w-full rounded-2xl border p-4 text-left transition ${
                active?.id === c.id
                  ? 'border-indigo-600 bg-indigo-50/70 dark:border-indigo-500 dark:bg-indigo-950/40'
                  : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                  {c.language} • {c.difficulty}
                </span>
                <span className="inline-flex items-center gap-1 font-bold text-amber-600">
                  <Trophy className="h-3.5 w-3.5" /> +{c.xp_reward} XP
                </span>
              </div>
              <div className="mt-1.5 flex items-center justify-between">
                <span className="font-bold">{c.title}</span>
                {c.submission?.passed === 1 && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
              </div>
            </button>
          ))}
        </div>

        {active && (
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold uppercase text-indigo-600">
                  {active.language} • {active.difficulty}
                </span>
                <h2 className="text-xl font-extrabold">{active.title}</h2>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowHint((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 dark:border-amber-900 dark:bg-amber-950/50 dark:text-amber-200"
                >
                  <Lightbulb className="h-3.5 w-3.5" /> Hint
                </button>
                <button
                  type="button"
                  onClick={() => setShowSolution((v) => !v)}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold dark:border-slate-700"
                >
                  <Eye className="h-3.5 w-3.5" /> Solution
                </button>
              </div>
            </div>

            <p className="text-sm text-slate-700 dark:text-slate-300">{active.prompt}</p>

            {showHint && (
              <div className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                <strong>Hint:</strong> {active.hint}
              </div>
            )}

            {showSolution && (
              <pre className="overflow-x-auto rounded-xl bg-slate-900 p-3 font-mono text-xs text-sky-300">
                <code>{active.solution_code}</code>
              </pre>
            )}

            <div>
              <div className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <Code2 className="h-4 w-4 text-indigo-500" /> Code Editor ({active.language})
              </div>
              <textarea
                rows={9}
                value={code}
                onChange={(e) => setCode(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-950 p-4 font-mono text-xs text-emerald-300 outline-none dark:border-slate-700"
              />
            </div>

            <button
              type="button"
              disabled={running}
              onClick={handleRun}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-500 disabled:opacity-60"
            >
              <Play className="h-4 w-4" />
              {running ? 'Running Test Cases...' : 'Run & Submit Solution'}
            </button>

            {result && !result.error && (
              <div className="space-y-2 rounded-xl border border-slate-200 p-4 text-xs dark:border-slate-800">
                <div className="flex items-center justify-between font-bold">
                  <span className={result.passed ? 'text-emerald-600' : 'text-amber-600'}>
                    {result.passed ? 'All Test Cases Passed!' : `${result.passedCount}/${result.totalCount} Passed`}
                  </span>
                  {result.xpAwarded > 0 && (
                    <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-700">
                      +{result.xpAwarded} XP Earned!
                    </span>
                  )}
                </div>
                {result.results?.map((tc, i) => (
                  <div key={i} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 font-mono dark:bg-slate-800/60">
                    <span>Input: {JSON.stringify(tc.input)} → Expected: {JSON.stringify(tc.expected)}</span>
                    {tc.passed ? (
                      <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                    ) : (
                      <XCircle className="h-4 w-4 text-rose-500" />
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
