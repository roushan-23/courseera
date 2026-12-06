import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  BookOpen,
  CheckCircle2,
  Clock,
  Code2,
  Download,
  FileText,
  Lock,
  PlayCircle,
  StickyNote,
  Trash2,
  User,
} from 'lucide-react';
import CodePlayground from '../components/CodePlayground';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

function formatTimestamp(seconds = 0) {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function CoursePlayerPage() {
  const { idOrSlug } = useParams();
  const { user } = useAuth();
  const videoRef = useRef(null);
  const [data, setData] = useState(null);
  const [activeIdx, setActiveIdx] = useState(0);
  const [activeTab, setActiveTab] = useState('overview');
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState('');
  const [notes, setNotes] = useState([]);
  const [noteInput, setNoteInput] = useState('');
  const [savingNote, setSavingNote] = useState(false);

  useEffect(() => {
    setLoading(true);
    api(`/courses/${idOrSlug}`)
      .then((res) => setData(res))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [idOrSlug]);

  const currentCourseId = data?.course?.id;
  const currentLessonId = data?.course?.recorded_lessons?.[activeIdx]?.id;

  useEffect(() => {
    if (!currentCourseId || !currentLessonId || !user) return;
    api(`/courses/${currentCourseId}/notes?lessonId=${encodeURIComponent(currentLessonId)}`)
      .then((res) => setNotes(res.notes || []))
      .catch(() => setNotes([]));
  }, [currentCourseId, currentLessonId, user]);

  if (loading) {
    return <div className="py-20 text-center text-sm text-slate-500">Loading course player...</div>;
  }

  if (!data?.course) {
    return (
      <div className="py-20 text-center">
        <p className="font-bold">Course not found.</p>
        <Link to="/courses" className="mt-2 inline-block text-sm text-indigo-600">
          Back to Courses
        </Link>
      </div>
    );
  }

  const { course, enrollment } = data;
  const hasAccess = Boolean(enrollment) || user?.role === 'admin' || user?.role === 'instructor';
  const lessons = course.recorded_lessons || [];
  const currentLesson = lessons[activeIdx] || null;
  const completedSet = new Set(enrollment?.completed_lessons || []);

  if (!hasAccess) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <Lock className="mx-auto h-12 w-12 text-amber-500" />
        <h1 className="mt-4 text-2xl font-extrabold">Enrollment Required</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Only enrolled students can access the course player, lecture videos, PDF notes, and coding exercises for{' '}
          <strong>{course.title}</strong>.
        </p>
        <Link
          to={`/courses/${course.slug}`}
          className="mt-6 inline-block rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-500"
        >
          View Course &amp; Enroll
        </Link>
      </div>
    );
  }

  const handleMarkComplete = async () => {
    if (!currentLesson || !enrollment) return;
    try {
      const res = await api(`/courses/${course.id}/lessons/${currentLesson.id}/complete`, {
        method: 'POST',
      });
      setData((prev) => ({
        ...prev,
        enrollment: {
          ...prev.enrollment,
          completed_lessons: res.completed_lessons,
          progress_percent: res.progress_percent,
        },
      }));
      setStatusMsg(`Marked complete! Overall progress: ${res.progress_percent}%`);
    } catch (err) {
      setStatusMsg(err.message);
    }
  };

  const downloadNotes = () => {
    if (!currentLesson) return;
    const content = [
      `Courseera — Lecture Notes`,
      `Course: ${course.title}`,
      `Lecture: ${currentLesson.title}`,
      `Instructor: ${course.instructor_name || 'Courseera Faculty'}`,
      ``,
      `Key Concepts & Summary:`,
      `- Understand the core syntax and mental model introduced in "${currentLesson.title}".`,
      `- Practice the coding exercise and review edge cases.`,
      `- Complete the weekly test and assignment for this module.`,
    ].join('\n');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${course.slug}-${currentLesson.id}-notes.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 animate-fade-up">
      {/* Top Player Bar */}
      <div className="border-b border-slate-200 bg-slate-900 px-4 py-3 text-white dark:border-slate-800">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to={`/courses/${course.slug}`}
              className="inline-flex items-center gap-1 rounded-lg bg-white/10 px-3 py-1.5 text-xs font-semibold hover:bg-white/20"
            >
              <ArrowLeft className="h-3.5 w-3.5" /> Course Page
            </Link>
            <h1 className="text-sm font-bold sm:text-base">{course.title}</h1>
          </div>
          {enrollment && (
            <div className="flex items-center gap-3 text-xs">
              <span>Progress: {enrollment.progress_percent}%</span>
              <div className="h-2 w-28 overflow-hidden rounded-full bg-white/20">
                <div
                  className="h-full bg-emerald-400 transition-all"
                  style={{ width: `${enrollment.progress_percent}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-6 px-4 py-6 lg:grid-cols-3">
        {/* Video & Lesson Details */}
        <div className="space-y-5 lg:col-span-2">
          {currentLesson ? (
            <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black shadow-lg dark:border-slate-800">
              {currentLesson.youtube_video_id ? (
                <iframe
                  key={currentLesson.youtube_video_id}
                  title={currentLesson.title}
                  src={`https://www.youtube.com/embed/${currentLesson.youtube_video_id}?enablejsapi=1&rel=0&modestbranding=1`}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  className="aspect-video w-full border-0"
                />
              ) : (
                <video
                  ref={videoRef}
                  key={currentLesson.videoUrl}
                  controls
                  className="aspect-video w-full"
                  src={currentLesson.videoUrl}
                />
              )}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-4 py-2.5 text-xs text-slate-300">
                <div>
                  <span className="font-bold text-white">{currentLesson.channel_name || 'Courseera Faculty'}</span>
                  {currentLesson.language && (
                    <span className="ml-2 rounded-full bg-indigo-500/30 px-2 py-0.5 text-[11px] font-semibold text-indigo-200">
                      {currentLesson.language}
                    </span>
                  )}
                </div>
                <span className="text-[11px] text-slate-400">{currentLesson.duration}</span>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
              No video lectures available yet.
            </div>
          )}

          {/* Controls */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={activeIdx === 0}
                onClick={() => setActiveIdx((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold disabled:opacity-40 dark:border-slate-700"
              >
                <ArrowLeft className="h-3.5 w-3.5" /> Previous
              </button>
              <button
                type="button"
                disabled={activeIdx >= lessons.length - 1}
                onClick={() => setActiveIdx((i) => Math.min(lessons.length - 1, i + 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold disabled:opacity-40 dark:border-slate-700"
              >
                Next <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={downloadNotes}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
              >
                <Download className="h-3.5 w-3.5 text-indigo-500" /> Download Notes
              </button>
              {enrollment && currentLesson && (
                <button
                  type="button"
                  onClick={handleMarkComplete}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold text-white ${
                    completedSet.has(currentLesson.id)
                      ? 'bg-emerald-600'
                      : 'bg-indigo-600 hover:bg-indigo-500'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {completedSet.has(currentLesson.id) ? 'Completed' : 'Mark as Completed'}
                </button>
              )}
            </div>
          </div>

          {statusMsg && (
            <div className="rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              {statusMsg}
            </div>
          )}

          {/* Lecture Tabs */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex gap-4 border-b border-slate-200 pb-3 text-xs font-bold dark:border-slate-800">
              {[
                { id: 'overview', label: 'Lecture Overview', icon: BookOpen },
                { id: 'notes', label: `My Notes (${notes.length})`, icon: StickyNote },
                { id: 'exercise', label: 'Coding Exercise', icon: Code2 },
                { id: 'instructor', label: 'Instructor', icon: User },
              ].map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`inline-flex items-center gap-1.5 pb-1 ${
                      activeTab === t.id
                        ? 'border-b-2 border-indigo-600 text-indigo-600 dark:text-indigo-400'
                        : 'text-slate-500'
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" /> {t.label}
                  </button>
                );
              })}
            </div>

            <div className="mt-4 text-sm text-slate-600 dark:text-slate-300">
              {activeTab === 'overview' && (
                <div className="space-y-3">
                  <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                    {currentLesson?.title}
                  </h2>
                  <p className="leading-relaxed">{currentLesson?.description || course.description}</p>
                  {currentLesson?.notes_summary && (
                    <div className="rounded-xl bg-indigo-50/70 p-4 text-xs text-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-200">
                      <strong>Study Notes Summary:</strong> {currentLesson.notes_summary}
                    </div>
                  )}
                </div>
              )}
              {activeTab === 'exercise' && (
                <div className="space-y-4">
                  <p className="font-semibold text-slate-900 dark:text-white">
                    Code Example &amp; Practice — {currentLesson?.title}
                  </p>
                  <CodePlayground
                    initialCode={currentLesson?.code_example || ''}
                    languageHint={course.language_tag || ''}
                    expectedOutput={currentLesson?.expected_output || ''}
                  />
                  <div className="flex flex-wrap gap-3 pt-1">
                    <Link to="/materials" className="rounded-lg bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white">
                      Download PDF Notes &amp; Code
                    </Link>
                    <Link to="/tests" className="rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white">
                      Go to Weekly Tests
                    </Link>
                    <Link to="/assignments" className="rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-bold dark:border-slate-700">
                      Go to Assignments
                    </Link>
                  </div>
                </div>
              )}
              {activeTab === 'notes' && (
                <div className="space-y-4">
                  <form
                    onSubmit={async (e) => {
                      e.preventDefault();
                      if (!noteInput.trim() || !currentLesson || savingNote) return;
                      setSavingNote(true);
                      try {
                        const ts = Math.floor(videoRef.current?.currentTime || 0);
                        const res = await api(`/courses/${course.id}/notes`, {
                          method: 'POST',
                          body: JSON.stringify({
                            lessonId: currentLesson.id,
                            timestampSeconds: ts,
                            note: noteInput.trim(),
                          }),
                        });
                        setNotes((prev) =>
                          [...prev, res.note].sort((a, b) => a.timestamp_seconds - b.timestamp_seconds)
                        );
                        setNoteInput('');
                      } catch (err) {
                        setStatusMsg(err.message);
                      } finally {
                        setSavingNote(false);
                      }
                    }}
                    className="space-y-2.5"
                  >
                    <textarea
                      rows={2}
                      value={noteInput}
                      onChange={(e) => setNoteInput(e.target.value)}
                      placeholder="Write a timestamped note for this lecture..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
                    />
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <button
                        type="submit"
                        disabled={savingNote || !noteInput.trim()}
                        className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500 disabled:opacity-50"
                      >
                        <BookmarkPlus className="h-3.5 w-3.5" />
                        {savingNote ? 'Saving...' : 'Save Note at Current Time'}
                      </button>
                      {notes.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const lines = [
                              `Courseera — Timestamped Notes`,
                              `Course: ${course.title}`,
                              `Lesson: ${currentLesson?.title || ''}`,
                              ``,
                              ...notes.map((n) => `[${formatTimestamp(n.timestamp_seconds)}] ${n.note}`),
                            ].join('\n');
                            const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
                            const url = URL.createObjectURL(blob);
                            const a = document.createElement('a');
                            a.href = url;
                            a.download = `${course.slug}-${currentLesson?.id || 'lesson'}-my-notes.txt`;
                            a.click();
                            URL.revokeObjectURL(url);
                          }}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
                        >
                          <Download className="h-3.5 w-3.5 text-indigo-500" /> Export Notes (.txt)
                        </button>
                      )}
                    </div>
                  </form>

                  {notes.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      No notes saved for this lesson yet. Pause or play the video and save a note to jump back to key moments anytime.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {notes.map((n) => (
                        <div
                          key={n.id}
                          className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/50"
                        >
                          <div className="flex items-start gap-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                if (videoRef.current) {
                                  videoRef.current.currentTime = n.timestamp_seconds;
                                  videoRef.current.play().catch(() => {});
                                }
                              }}
                              className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-indigo-100 px-2 py-1 font-mono text-[11px] font-bold text-indigo-700 hover:bg-indigo-200 dark:bg-indigo-950 dark:text-indigo-300"
                              title="Jump to timestamp"
                            >
                              <Clock className="h-3 w-3" />
                              {formatTimestamp(n.timestamp_seconds)}
                            </button>
                            <p className="text-xs leading-relaxed text-slate-700 dark:text-slate-200">
                              {n.note}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={async () => {
                              await api(`/courses/${course.id}/notes/${n.id}`, { method: 'DELETE' });
                              setNotes((prev) => prev.filter((item) => item.id !== n.id));
                            }}
                            className="shrink-0 rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40"
                            title="Delete note"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
              {activeTab === 'instructor' && (
                <div>
                  <div className="font-bold text-slate-900 dark:text-white">
                    {course.instructor_name || 'Courseera Faculty'}
                  </div>
                  <div className="text-xs text-indigo-600 dark:text-indigo-400">
                    {course.instructor_expertise}
                  </div>
                  <p className="mt-2 text-xs leading-relaxed">{course.instructor_bio}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Curriculum Sidebar */}
        <aside className="h-fit rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 font-bold">
            <FileText className="h-4 w-4 text-indigo-500" /> Course Curriculum
          </h2>
          <div className="mt-4 space-y-2">
            {lessons.map((les, idx) => {
              const done = completedSet.has(les.id);
              const active = idx === activeIdx;
              return (
                <button
                  key={les.id}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  className={`flex w-full items-center justify-between rounded-xl border p-3 text-left text-xs transition ${
                    active
                      ? 'border-indigo-600 bg-indigo-50 dark:border-indigo-500 dark:bg-indigo-950/50'
                      : 'border-slate-100 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                  }`}
                >
                  <div className="pr-2">
                    <div className="font-semibold">{les.title}</div>
                    <div className="mt-0.5 text-slate-500">{les.duration}</div>
                  </div>
                  {done ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                  ) : (
                    <PlayCircle className="h-4 w-4 shrink-0 text-slate-400" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-6 border-t border-slate-100 pt-4 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Course Modules
            </h3>
            <ul className="mt-2 space-y-2 text-xs text-slate-600 dark:text-slate-400">
              {course.syllabus.map((m) => (
                <li key={m.module} className="font-medium">
                  • {m.module}
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
