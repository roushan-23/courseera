import { useEffect, useState } from 'react';
import { Calendar, MessageSquare, PlayCircle, Radio, Send, Video } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

export default function LiveClassesPage() {
  const { user } = useAuth();
  const [classes, setClasses] = useState([]);
  const [activeClass, setActiveClass] = useState(null);
  const [joinedRoom, setJoinedRoom] = useState(false);
  const [questions, setQuestions] = useState([]);
  const [newQuestion, setNewQuestion] = useState('');
  const [answerDrafts, setAnswerDrafts] = useState({});
  const [joinError, setJoinError] = useState('');
  const [extras, setExtras] = useState({ polls: [], chat: [] });
  const [chatMsg, setChatMsg] = useState('');
  const [pollForm, setPollForm] = useState({ question: '', opt1: '', opt2: '' });

  const loadExtras = (classId) => {
    if (!user || !classId) return;
    api(`/engage/live/${classId}/extras`).then(setExtras).catch(() => {});
  };

  const handleJoinClass = async () => {
    if (!activeClass) return;
    setJoinError('');
    if (joinedRoom) {
      setJoinedRoom(false);
      return;
    }
    try {
      const res = await api(`/live-classes/${activeClass.id}/join`, { method: 'POST' });
      if (!res.allowed) {
        setJoinError(res.message || 'Session is not currently live.');
        return;
      }
      setJoinedRoom(true);
    } catch (err) {
      setJoinError(err.message);
    }
  };

  useEffect(() => {
    api('/live-classes')
      .then((d) => {
        setClasses(d.classes || []);
        if (d.classes?.length) setActiveClass(d.classes[0]);
      })
      .catch(() => {});
  }, []);

  const loadQuestions = (classId) => {
    if (!user || !classId) return;
    api(`/live-classes/${classId}/questions`)
      .then((d) => setQuestions(d.questions || []))
      .catch(() => setQuestions([]));
  };

  useEffect(() => {
    if (activeClass && user) {
      loadQuestions(activeClass.id);
      loadExtras(activeClass.id);
    }
  }, [activeClass, user]);

  const handleAsk = async (e) => {
    e.preventDefault();
    if (!newQuestion.trim() || !activeClass) return;
    try {
      const res = await api(`/live-classes/${activeClass.id}/questions`, {
        method: 'POST',
        body: { question: newQuestion },
      });
      setQuestions((prev) => [...prev, res.question]);
      setNewQuestion('');
    } catch {}
  };

  const handleAnswer = async (qId) => {
    const answer = answerDrafts[qId];
    if (!answer?.trim()) return;
    await api(`/live-classes/questions/${qId}/answer`, {
      method: 'PATCH',
      body: { answer },
    });
    loadQuestions(activeClass.id);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 animate-fade-up">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
          Live Interactive Classes & Recordings
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Join scheduled weekly classes, ask questions live, or replay recorded sessions anytime.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Session List */}
        <div className="space-y-3">
          {classes.map((cls) => {
            const isSelected = activeClass?.id === cls.id;
            return (
              <button
                key={cls.id}
                type="button"
                onClick={() => {
                  setActiveClass(cls);
                  setJoinedRoom(false);
                }}
                className={`w-full rounded-2xl border p-4 text-left transition ${
                  isSelected
                    ? 'border-indigo-600 bg-indigo-50/70 dark:border-indigo-500 dark:bg-indigo-950/40'
                    : 'border-slate-200 bg-white hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                    {cls.language_tag}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-bold uppercase ${
                      cls.status === 'live'
                        ? 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300'
                        : cls.status === 'upcoming'
                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300'
                        : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                    }`}
                  >
                    {cls.status === 'live' && <Radio className="h-3 w-3 animate-pulse" />}
                    {cls.status}
                  </span>
                </div>
                <h2 className="mt-2 font-bold text-slate-900 dark:text-white">{cls.title}</h2>
                <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>{new Date(cls.scheduled_at).toLocaleString('en-IN')}</span>
                </div>
                <div className="mt-1 text-xs text-slate-500">Instructor: {cls.instructor_name}</div>
              </button>
            );
          })}
        </div>

        {/* Classroom & Q&A */}
        <div className="space-y-6 lg:col-span-2">
          {activeClass && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                    {activeClass.course_title}
                  </span>
                  <h2 className="mt-1 text-2xl font-extrabold">{activeClass.title}</h2>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{activeClass.topic}</p>
                </div>

                {activeClass.status !== 'completed' && (
                  <button
                    type="button"
                    onClick={handleJoinClass}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-500"
                  >
                    <Video className="h-4 w-4" />
                    {joinedRoom ? 'Leave Classroom' : 'Join Live Class'}
                  </button>
                )}
              </div>

              {joinError && (
                <div className="mt-4 rounded-xl bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
                  {joinError}
                </div>
              )}

              {joinedRoom && (
                <div className="mt-5 overflow-hidden rounded-xl border border-slate-200 bg-slate-950 dark:border-slate-800">
                  <iframe
                    title={`Live Classroom: ${activeClass.title}`}
                    src={`https://meet.jit.si/${encodeURIComponent(activeClass.meeting_room)}#config.prejoinPageEnabled=false`}
                    allow="camera; microphone; fullscreen; display-capture; autoplay"
                    className="h-[420px] w-full border-0"
                  />
                </div>
              )}

              {activeClass.status === 'completed' && activeClass.recording_url && (
                <div className="mt-5 overflow-hidden rounded-xl bg-black">
                  <video controls className="aspect-video w-full" src={activeClass.recording_url} />
                  <div className="flex items-center gap-2 bg-slate-900 px-4 py-2 text-xs text-slate-300">
                    <PlayCircle className="h-4 w-4 text-emerald-400" /> Recorded Session Playback
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Live Q&A */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2 font-bold">
              <MessageSquare className="h-5 w-5 text-indigo-500" />
              <h2>Live Class Q&A</h2>
            </div>

            {!user ? (
              <p className="mt-3 text-xs text-slate-500">Sign in to ask questions during live classes.</p>
            ) : (
              <>
                <div className="mt-4 max-h-72 space-y-3 overflow-y-auto">
                  {questions.length === 0 ? (
                    <p className="text-xs text-slate-500">No questions yet. Ask the instructor below!</p>
                  ) : (
                    questions.map((q) => (
                      <div key={q.id} className="rounded-xl bg-slate-50 p-3.5 text-sm dark:bg-slate-800/60">
                        <div className="flex items-center justify-between text-xs text-slate-500">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {q.author_name}
                          </span>
                          <span>{new Date(q.created_at).toLocaleTimeString('en-IN')}</span>
                        </div>
                        <p className="mt-1 font-medium">{q.question}</p>
                        {q.is_answered ? (
                          <div className="mt-2 rounded-lg border-l-2 border-emerald-500 bg-emerald-50/70 px-3 py-2 text-xs text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200">
                            <span className="font-bold">Instructor Reply:</span> {q.answer}
                          </div>
                        ) : (
                          (user.role === 'instructor' || user.role === 'admin') && (
                            <div className="mt-2 flex gap-2">
                              <input
                                type="text"
                                placeholder="Write reply..."
                                value={answerDrafts[q.id] || ''}
                                onChange={(e) =>
                                  setAnswerDrafts({ ...answerDrafts, [q.id]: e.target.value })
                                }
                                className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                              />
                              <button
                                type="button"
                                onClick={() => handleAnswer(q.id)}
                                className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white"
                              >
                                Reply
                              </button>
                            </div>
                          )
                        )}
                      </div>
                    ))
                  )}
                </div>

                <form onSubmit={handleAsk} className="mt-4 flex gap-2">
                  <input
                    type="text"
                    value={newQuestion}
                    onChange={(e) => setNewQuestion(e.target.value)}
                    placeholder="Ask a question about this live class..."
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500"
                  >
                    <Send className="h-4 w-4" /> Ask
                  </button>
                </form>
              </>
            )}
          </div>

          {/* Live Polls & Live Chat */}
          {user && activeClass && (
            <div className="grid gap-6 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="font-bold">Live Class Polls</h3>
                <div className="mt-3 space-y-4">
                  {extras.polls.map((poll) => (
                    <div key={poll.id} className="space-y-2 rounded-xl bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
                      <div className="font-bold">{poll.question}</div>
                      {poll.options.map((opt, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={async () => {
                            await api(`/engage/live/polls/${poll.id}/vote`, {
                              method: 'POST',
                              body: { optionIndex: idx },
                            });
                            loadExtras(activeClass.id);
                          }}
                          className={`flex w-full justify-between rounded-lg border px-3 py-2 text-left ${
                            poll.myVote === idx
                              ? 'border-indigo-600 bg-indigo-50 font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-200'
                              : 'border-slate-200 bg-white dark:border-slate-700 dark:bg-slate-900'
                          }`}
                        >
                          <span>{opt}</span>
                          <span>{poll.counts[idx] || 0} votes</span>
                        </button>
                      ))}
                    </div>
                  ))}
                  {(user.role === 'instructor' || user.role === 'admin') && (
                    <form
                      onSubmit={async (e) => {
                        e.preventDefault();
                        await api(`/engage/live/${activeClass.id}/polls`, {
                          method: 'POST',
                          body: { question: pollForm.question, options: [pollForm.opt1, pollForm.opt2] },
                        });
                        setPollForm({ question: '', opt1: '', opt2: '' });
                        loadExtras(activeClass.id);
                      }}
                      className="space-y-2 border-t border-slate-100 pt-3 text-xs dark:border-slate-800"
                    >
                      <input type="text" required placeholder="Create live poll question..." value={pollForm.question} onChange={(e) => setPollForm({ ...pollForm, question: e.target.value })} className="w-full rounded-lg border border-slate-200 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800" />
                      <div className="flex gap-2">
                        <input type="text" required placeholder="Option 1" value={pollForm.opt1} onChange={(e) => setPollForm({ ...pollForm, opt1: e.target.value })} className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800" />
                        <input type="text" required placeholder="Option 2" value={pollForm.opt2} onChange={(e) => setPollForm({ ...pollForm, opt2: e.target.value })} className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800" />
                      </div>
                      <button type="submit" className="rounded-lg bg-indigo-600 px-3 py-1.5 font-bold text-white">Launch Poll</button>
                    </form>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h3 className="font-bold">Live Class Chat</h3>
                <div className="mt-3 max-h-48 space-y-2 overflow-y-auto text-xs">
                  {extras.chat.map((c) => (
                    <div key={c.id} className="rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                      <strong className="text-indigo-600">{c.author_name}:</strong> {c.message}
                    </div>
                  ))}
                </div>
                <form
                  onSubmit={async (e) => {
                    e.preventDefault();
                    if (!chatMsg.trim()) return;
                    await api(`/engage/live/${activeClass.id}/chat`, {
                      method: 'POST',
                      body: { message: chatMsg },
                    });
                    setChatMsg('');
                    loadExtras(activeClass.id);
                  }}
                  className="mt-3 flex gap-2"
                >
                  <input type="text" value={chatMsg} onChange={(e) => setChatMsg(e.target.value)} placeholder="Send a chat message..." className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800" />
                  <button type="submit" className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white">Send</button>
                </form>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
