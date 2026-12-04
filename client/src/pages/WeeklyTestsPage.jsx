import { useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, Clock, XCircle } from 'lucide-react';
import { api } from '../lib/api';

export default function WeeklyTestsPage() {
  const [tests, setTests] = useState([]);
  const [history, setHistory] = useState([]);
  const [activeTest, setActiveTest] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!activeTest || secondsLeft <= 0) return;
    const id = setInterval(() => {
      setSecondsLeft((s) => (s > 0 ? s - 1 : 0));
    }, 1000);
    return () => clearInterval(id);
  }, [activeTest, secondsLeft]);

  const loadData = () => {
    setLoading(true);
    Promise.all([api('/tests'), api('/tests/history/me')])
      .then(([tData, hData]) => {
        setTests(tData.tests || []);
        setHistory(hData.history || []);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, []);

  const startTest = (test) => {
    setActiveTest(test);
    setResult(null);
    setSecondsLeft((test.duration_minutes || 30) * 60);
    const initial = {};
    for (const q of test.questions || []) {
      if (q.type === 'programming') initial[q.id] = q.starterCode || '';
    }
    setAnswers(initial);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!activeTest) return;
    const res = await api(`/tests/${activeTest.id}/submit`, {
      method: 'POST',
      body: { answers },
    });
    setResult(res);
    loadData();
  };

  if (loading) return <div className="py-20 text-center text-sm text-slate-500">Loading weekly tests...</div>;

  return (
    <div className="mx-auto max-w-6xl space-y-10 px-4 py-12 sm:px-6 lg:px-8 animate-fade-up">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
          Weekly Tests & Performance Reports
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Automatic evaluation for MCQs, coding challenges, and instant improvement feedback.
        </p>
      </div>

      {activeTest ? (
        <form
          onSubmit={handleSubmit}
          className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4 dark:border-slate-800">
            <div>
              <span className="text-xs font-bold uppercase text-indigo-600 dark:text-indigo-400">
                {activeTest.course_title} • Week {activeTest.week_number}
              </span>
              <h2 className="text-xl font-extrabold">{activeTest.title}</h2>
            </div>
            <div className="flex items-center gap-3">
              <span className="rounded-lg bg-amber-50 px-3 py-1.5 font-mono text-xs font-bold text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
                Time Left: {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
              </span>
              <button
                type="button"
                onClick={() => setActiveTest(null)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
              >
                Back to Tests
              </button>
            </div>
          </div>

          {activeTest.questions.map((q, idx) => (
            <div key={q.id} className="rounded-xl bg-slate-50 p-5 dark:bg-slate-800/60">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span className="font-bold uppercase">
                  Question {idx + 1} (
                  {q.type === 'mcq' ? 'Multiple Choice' : q.type === 'true_false' ? 'True / False' : 'Programming'})
                </span>
                <span>{q.points} Marks</span>
              </div>
              <p className="mt-2 font-semibold">{q.prompt}</p>

              {q.type === 'mcq' || q.type === 'true_false' ? (
                <div className="mt-3 space-y-2">
                  {q.options.map((opt, oIdx) => (
                    <label
                      key={oIdx}
                      className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-900"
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
              ) : (
                <textarea
                  rows={6}
                  value={answers[q.id] || ''}
                  onChange={(e) => setAnswers({ ...answers, [q.id]: e.target.value })}
                  className="mt-3 w-full rounded-xl border border-slate-200 bg-slate-950 p-3.5 font-mono text-xs text-emerald-300 outline-none dark:border-slate-700"
                />
              )}
            </div>
          ))}

          {result && (
            <div
              className={`rounded-xl p-4 text-sm ${
                result.submission.passed
                  ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-200'
                  : 'bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-200'
              }`}
            >
              <div className="font-bold">
                Score: {result.submission.total_score}/{result.submission.max_score} ({result.submission.percentage}%) —{' '}
                {result.submission.passed ? 'PASSED' : 'NEEDS REVIEW'}
              </div>
              <p className="mt-1 text-xs">{result.submission.feedback}</p>
            </div>
          )}

          <button
            type="submit"
            className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-500"
          >
            Submit Test for Evaluation
          </button>
        </form>
      ) : (
        <div className="grid gap-6 md:grid-cols-2">
          {tests.map((t) => (
            <div
              key={t.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <div>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-indigo-600 dark:text-indigo-400">
                    {t.course_title} • Week {t.week_number}
                  </span>
                  <span className="flex items-center gap-1 text-slate-500">
                    <Clock className="h-3.5 w-3.5" /> {t.duration_minutes} min
                  </span>
                </div>
                <h2 className="mt-2 text-lg font-bold">{t.title}</h2>
                <p className="mt-1 text-xs text-slate-500">{t.description}</p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
                {t.submission ? (
                  <span
                    className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                      t.submission.passed ? 'text-emerald-600' : 'text-amber-600'
                    }`}
                  >
                    {t.submission.passed ? <CheckCircle2 className="h-4 w-4" /> : <XCircle className="h-4 w-4" />}
                    Last Score: {t.submission.percentage}%
                  </span>
                ) : (
                  <span className="text-xs text-slate-500">Pass mark: {t.passing_score}%</span>
                )}
                <button
                  type="button"
                  onClick={() => startTest(t)}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
                >
                  {t.submission ? 'Retake Test' : 'Start Test'}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Test History */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2 font-bold">
          <ClipboardCheck className="h-5 w-5 text-indigo-500" />
          <h2>My Test History & Improvement Areas</h2>
        </div>
        {history.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">No tests submitted yet.</p>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
                <tr>
                  <th className="py-3">Course</th>
                  <th className="py-3">Test</th>
                  <th className="py-3">Score</th>
                  <th className="py-3">Status</th>
                  <th className="py-3">Feedback</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {history.map((h) => (
                  <tr key={h.id}>
                    <td className="py-3 font-medium">{h.course_title}</td>
                    <td className="py-3">{h.test_title}</td>
                    <td className="py-3 font-bold">{h.percentage}%</td>
                    <td className="py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          h.passed
                            ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                            : 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        }`}
                      >
                        {h.passed ? 'Passed' : 'Retry'}
                      </span>
                    </td>
                    <td className="py-3 text-xs text-slate-500">{h.feedback}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
