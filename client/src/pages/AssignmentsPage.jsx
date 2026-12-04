import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, FileCode2, Send } from 'lucide-react';
import { api } from '../lib/api';

export default function AssignmentsPage() {
  const [assignments, setAssignments] = useState([]);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ submission_text: '', code_snippet: '', repo_or_link: '' });
  const [msg, setMsg] = useState('');

  const load = () => {
    api('/assignments')
      .then((d) => setAssignments(d.assignments || []))
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const openSubmit = (a) => {
    setSelected(a);
    setMsg('');
    setForm({
      submission_text: a.submission?.submission_text || '',
      code_snippet: a.submission?.code_snippet || '',
      repo_or_link: a.submission?.repo_or_link || '',
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selected) return;
    const res = await api(`/assignments/${selected.id}/submit`, {
      method: 'POST',
      body: form,
    });
    setMsg('Assignment submitted successfully! Your instructor will grade it soon.');
    setSelected(null);
    load();
    return res;
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-12 sm:px-6 lg:px-8 animate-fade-up">
      <div>
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
          Coding Assignments & Practical Projects
        </h1>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Submit your code and project solutions for mentor evaluation and feedback.
        </p>
      </div>

      {msg && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
          {msg}
        </div>
      )}

      {selected && (
        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-indigo-200 bg-white p-6 shadow-sm dark:border-indigo-900 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Submit: {selected.title}</h2>
            <button
              type="button"
              onClick={() => setSelected(null)}
              className="text-xs font-semibold text-slate-500 hover:text-slate-700"
            >
              Cancel
            </button>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Approach / Summary</label>
            <textarea
              rows={3}
              required
              value={form.submission_text}
              onChange={(e) => setForm({ ...form, submission_text: e.target.value })}
              placeholder="Explain how you solved this assignment..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Code Snippet</label>
            <textarea
              rows={6}
              value={form.code_snippet}
              onChange={(e) => setForm({ ...form, code_snippet: e.target.value })}
              placeholder="# Paste your solution code here..."
              className="w-full rounded-xl border border-slate-200 bg-slate-950 p-3 font-mono text-xs text-emerald-300 outline-none dark:border-slate-700"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Project Link / Local Path (optional)</label>
            <input
              type="text"
              value={form.repo_or_link}
              onChange={(e) => setForm({ ...form, repo_or_link: e.target.value })}
              placeholder="local://projects/expense-tracker"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
            />
          </div>
          <button
            type="submit"
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-500"
          >
            <Send className="h-4 w-4" /> Submit Assignment
          </button>
        </form>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        {assignments.map((a) => (
          <div
            key={a.id}
            className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-indigo-600 dark:text-indigo-400">
                  {a.course_title} • Week {a.week_number}
                </span>
                <span className="flex items-center gap-1 text-slate-500">
                  <Calendar className="h-3.5 w-3.5" /> Due {a.due_date}
                </span>
              </div>
              <h2 className="mt-2 text-lg font-bold">{a.title}</h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">{a.description}</p>
              {a.instructions && (
                <p className="mt-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600 dark:bg-slate-800/50 dark:text-slate-300">
                  {a.instructions}
                </p>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
              {a.submission ? (
                <div className="text-xs">
                  {a.submission.status === 'graded' ? (
                    <span className="inline-flex items-center gap-1 font-bold text-emerald-600">
                      <CheckCircle2 className="h-4 w-4" /> Graded: {a.submission.marks}/{a.max_marks}
                    </span>
                  ) : (
                    <span className="font-semibold text-amber-600">Submitted • Pending Review</span>
                  )}
                </div>
              ) : (
                <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                  <FileCode2 className="h-3.5 w-3.5" /> Max Marks: {a.max_marks}
                </span>
              )}

              <button
                type="button"
                onClick={() => openSubmit(a)}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
              >
                {a.submission ? 'Update Submission' : 'Submit Solution'}
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
