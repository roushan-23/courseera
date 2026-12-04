import { useEffect, useState } from 'react';
import { CheckCircle2, Sparkles, XCircle } from 'lucide-react';
import { api } from '../lib/api';

export default function QuizzesPage() {
  const [quizzes, setQuizzes] = useState([]);
  const [active, setActive] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);

  const load = () => {
    api('/engage/quizzes').then((d) => {
      const list = d.quizzes || [];
      setQuizzes(list);
      if (list.length && !active) setActive(list[0]);
    });
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!active) return;
    const res = await api(`/engage/quizzes/${active.id}/submit`, {
      method: 'POST',
      body: { answers },
    });
    setResult(res);
    load();
  };

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-10 sm:px-6 lg:px-8 animate-fade-up">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
          Interactive Practice Quizzes
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          MCQs, fill-in-the-blanks, debugging challenges, and output prediction with instant explanations.
        </p>
      </div>

      {active && (
        <form
          onSubmit={handleSubmit}
          className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <span className="text-xs font-bold uppercase text-indigo-600">{active.category}</span>
              <h2 className="text-xl font-extrabold">{active.title}</h2>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
              <Sparkles className="h-3.5 w-3.5" /> +{active.xp_reward} XP
            </span>
          </div>

          {active.questions.map((q, idx) => {
            const rev = result?.review?.find((r) => r.id === q.id);
            return (
              <div key={q.id} className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                <div className="text-[11px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
                  Q{idx + 1} • {q.type.replace('_', ' ')}
                </div>
                <p className="mt-1 font-semibold">{q.prompt}</p>

                {q.type === 'fill_blank' ? (
                  <input
                    type="text"
                    required
                    value={answers[q.id] || ''}
                    onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                    placeholder="Type your answer..."
                    className="mt-3 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  />
                ) : (
                  <div className="mt-3 space-y-2">
                    {q.options.map((opt, oIdx) => (
                      <label
                        key={oIdx}
                        className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                      >
                        <input
                          type="radio"
                          name={q.id}
                          checked={Number(answers[q.id]) === oIdx}
                          onChange={() => setAnswers({ ...answers, [q.id]: oIdx })}
                          required
                        />
                        <span>{opt}</span>
                      </label>
                    ))}
                  </div>
                )}

                {rev && (
                  <div
                    className={`mt-3 rounded-lg p-3 text-xs ${
                      rev.correct
                        ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
                        : 'bg-rose-50 text-rose-800 dark:bg-rose-950/50 dark:text-rose-200'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-bold">
                      {rev.correct ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                      {rev.correct ? 'Correct!' : `Incorrect (Answer: ${rev.correctAnswer})`}
                    </div>
                    <p className="mt-1">{rev.explanation}</p>
                  </div>
                )}
              </div>
            );
          })}

          {result && (
            <div className="rounded-xl bg-indigo-50 p-4 text-sm font-bold text-indigo-900 dark:bg-indigo-950/50 dark:text-indigo-200">
              Score: {result.score}/{result.total} ({result.percentage}%)
              {result.xpAwarded > 0 && ` • +${result.xpAwarded} XP Awarded!`}
            </div>
          )}

          <button type="submit" className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-500">
            Submit &amp; Check Explanations
          </button>
        </form>
      )}
    </div>
  );
}
