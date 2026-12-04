import { useEffect, useState } from 'react';
import { Code2, ExternalLink, FolderGit2, MessageSquare, Send, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

export default function CommunityPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('forum');
  const [posts, setPosts] = useState([]);
  const [projects, setProjects] = useState([]);
  const [postForm, setPostForm] = useState({ title: '', body: '', code_snippet: '', tag: 'Python' });
  const [replyDrafts, setReplyDrafts] = useState({});
  const [projForm, setProjForm] = useState({ title: '', description: '', tech_stack: 'React, Node.js', screenshot_url: '', repo_url: '' });
  const [commentDrafts, setCommentDrafts] = useState({});

  const load = () => {
    api('/engage/forum').then((d) => setPosts(d.posts || [])).catch(() => {});
    api('/engage/showcase').then((d) => setProjects(d.projects || [])).catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            Student Community &amp; Project Showcase
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Ask coding questions, share solutions, and showcase your real-world projects for peer &amp; mentor feedback.
          </p>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('forum')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
              tab === 'forum' ? 'bg-indigo-600 text-white' : 'border border-slate-200 dark:border-slate-700'
            }`}
          >
            <MessageSquare className="h-4 w-4" /> Discussion Forum
          </button>
          <button
            type="button"
            onClick={() => setTab('showcase')}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold ${
              tab === 'showcase' ? 'bg-indigo-600 text-white' : 'border border-slate-200 dark:border-slate-700'
            }`}
          >
            <FolderGit2 className="h-4 w-4" /> Project Showcase
          </button>
        </div>
      </div>

      {tab === 'forum' ? (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {posts.map((p) => (
              <article key={p.id} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between text-xs">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-bold text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                    {p.tag}
                  </span>
                  <div className="flex items-center gap-2 text-slate-500">
                    <span>{p.author_name} ({p.author_role})</span>
                    {(user?.role === 'admin' || user?.role === 'instructor') && (
                      <button
                        type="button"
                        onClick={async () => {
                          await api(`/engage/forum/${p.id}`, { method: 'DELETE' });
                          load();
                        }}
                        className="text-rose-500"
                        aria-label="Delete post"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
                <h2 className="mt-2 text-lg font-bold">{p.title}</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{p.body}</p>
                {p.code_snippet && (
                  <pre className="mt-3 overflow-x-auto rounded-xl bg-slate-950 p-3 font-mono text-xs text-emerald-300">
                    <code>{p.code_snippet}</code>
                  </pre>
                )}

                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  {p.replies?.map((r) => (
                    <div key={r.id} className="rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
                      <span className="font-bold">{r.author_name} ({r.author_role}):</span> {r.body}
                    </div>
                  ))}
                  {user && (
                    <div className="flex gap-2 pt-1">
                      <input
                        type="text"
                        placeholder="Write a helpful reply..."
                        value={replyDrafts[p.id] || ''}
                        onChange={(e) => setReplyDrafts({ ...replyDrafts, [p.id]: e.target.value })}
                        className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          if (!replyDrafts[p.id]?.trim()) return;
                          await api(`/engage/forum/${p.id}/reply`, {
                            method: 'POST',
                            body: { body: replyDrafts[p.id] },
                          });
                          setReplyDrafts({ ...replyDrafts, [p.id]: '' });
                          load();
                        }}
                        className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        Reply
                      </button>
                    </div>
                  )}
                </div>
              </article>
            ))}
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api('/engage/forum', { method: 'POST', body: postForm });
              setPostForm({ title: '', body: '', code_snippet: '', tag: 'Python' });
              load();
            }}
            className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="flex items-center gap-1.5 font-bold">
              <Code2 className="h-4 w-4 text-indigo-500" /> Ask a Question (+10 XP)
            </h2>
            <input
              type="text"
              required
              placeholder="Question Title"
              value={postForm.title}
              onChange={(e) => setPostForm({ ...postForm, title: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="text"
              placeholder="Topic Tag (e.g. Python, React)"
              value={postForm.tag}
              onChange={(e) => setPostForm({ ...postForm, tag: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <textarea
              rows={3}
              required
              placeholder="Describe your question..."
              value={postForm.body}
              onChange={(e) => setPostForm({ ...postForm, body: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <textarea
              rows={3}
              placeholder="Optional code snippet..."
              value={postForm.code_snippet}
              onChange={(e) => setPostForm({ ...postForm, code_snippet: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-950 p-3 font-mono text-xs text-emerald-300 dark:border-slate-700"
            />
            <button type="submit" disabled={!user} className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white disabled:opacity-50">
              {user ? 'Post Question' : 'Login to Post'}
            </button>
          </form>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-4 lg:col-span-2">
            {projects.map((pr) => (
              <div key={pr.id} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-bold text-indigo-600">{pr.tech_stack}</span>
                  <span>By {pr.author_name}</span>
                </div>
                <h2 className="mt-1 text-lg font-bold">{pr.title}</h2>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">{pr.description}</p>
                {pr.screenshot_url && (
                  <img src={pr.screenshot_url} alt={pr.title} className="mt-3 max-h-56 w-full rounded-xl object-cover" />
                )}
                <div className="mt-3">
                  <a href={pr.repo_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline">
                    <ExternalLink className="h-3.5 w-3.5" /> Source Code: {pr.repo_url}
                  </a>
                </div>

                <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
                  {pr.comments?.map((c) => (
                    <div key={c.id} className="rounded-lg bg-slate-50 p-2.5 text-xs dark:bg-slate-800/60">
                      <strong>{c.author_name}:</strong> {c.comment}
                    </div>
                  ))}
                  {user && (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Leave feedback..."
                        value={commentDrafts[pr.id] || ''}
                        onChange={(e) => setCommentDrafts({ ...commentDrafts, [pr.id]: e.target.value })}
                        className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                      />
                      <button
                        type="button"
                        onClick={async () => {
                          if (!commentDrafts[pr.id]?.trim()) return;
                          await api(`/engage/showcase/${pr.id}/comment`, {
                            method: 'POST',
                            body: { comment: commentDrafts[pr.id] },
                          });
                          setCommentDrafts({ ...commentDrafts, [pr.id]: '' });
                          load();
                        }}
                        className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white"
                      >
                        <Send className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault();
              await api('/engage/showcase', { method: 'POST', body: projForm });
              setProjForm({ title: '', description: '', tech_stack: 'React, Node.js', screenshot_url: '', repo_url: '' });
              load();
            }}
            className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900"
          >
            <h2 className="font-bold">Submit Your Project (+30 XP)</h2>
            <input type="text" required placeholder="Project Title" value={projForm.title} onChange={(e) => setProjForm({ ...projForm, title: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <input type="text" placeholder="Tech Stack" value={projForm.tech_stack} onChange={(e) => setProjForm({ ...projForm, tech_stack: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <input type="text" required placeholder="Source Code Link" value={projForm.repo_url} onChange={(e) => setProjForm({ ...projForm, repo_url: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <input type="url" placeholder="Screenshot URL (optional)" value={projForm.screenshot_url} onChange={(e) => setProjForm({ ...projForm, screenshot_url: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <textarea rows={3} required placeholder="Describe what you built..." value={projForm.description} onChange={(e) => setProjForm({ ...projForm, description: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <button type="submit" disabled={!user} className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white disabled:opacity-50">
              {user ? 'Publish Project' : 'Login to Submit'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
