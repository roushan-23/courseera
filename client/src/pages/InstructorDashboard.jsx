import { useEffect, useState } from 'react';
import { BookOpen, ClipboardCheck, FileCode2, PlayCircle, Users, Video } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

export default function InstructorDashboard() {
  const { user } = useAuth();
  const [data, setData] = useState({ courses: [], studentPerformance: [] });
  const [submissions, setSubmissions] = useState([]);
  const [tab, setTab] = useState('courses');
  const [msg, setMsg] = useState('');

  const [liveForm, setLiveForm] = useState({ course_id: '', title: '', topic: '', scheduled_at: '' });
  const [lessonForm, setLessonForm] = useState({ course_id: '', module_name: 'Module 1: Introduction', title: '', duration: '45 min', youtubeUrl: '', language: 'English' });
  const [materialForm, setMaterialForm] = useState({ course_id: '', module_name: 'Module 1: Introduction', title: '', material_type: 'PDF', content_preview: '', file_url: '' });
  const [assignForm, setAssignForm] = useState({ course_id: '', week_number: 1, title: '', description: '', due_date: '' });
  const [gradeDrafts, setGradeDrafts] = useState({});

  const load = () => {
    Promise.all([api('/admin/instructor/overview'), api('/assignments/submissions')])
      .then(([ov, sub]) => {
        setData(ov);
        setSubmissions(sub.submissions || []);
        if (ov.courses?.length && !liveForm.course_id) {
          const firstId = String(ov.courses[0].id);
          setLiveForm((f) => ({ ...f, course_id: firstId }));
          setLessonForm((f) => ({ ...f, course_id: firstId }));
          setMaterialForm((f) => ({ ...f, course_id: firstId }));
          setAssignForm((f) => ({ ...f, course_id: firstId }));
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  const scheduleLiveClass = async (e) => {
    e.preventDefault();
    setMsg('');
    await api('/live-classes', { method: 'POST', body: liveForm });
    setMsg('Live class scheduled and enrolled students notified!');
    setLiveForm({ ...liveForm, title: '', topic: '', scheduled_at: '' });
  };

  const uploadLesson = async (e) => {
    e.preventDefault();
    setMsg('');
    try {
      await api(`/courses/${lessonForm.course_id}/youtube-lessons`, {
        method: 'POST',
        body: {
          module_name: lessonForm.module_name,
          title: lessonForm.title,
          duration: lessonForm.duration,
          youtubeUrl: lessonForm.youtubeUrl,
          language: lessonForm.language,
        },
      });
      setMsg('Verified YouTube lesson added to course!');
      setLessonForm({ ...lessonForm, title: '', youtubeUrl: '' });
      load();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const createAssignment = async (e) => {
    e.preventDefault();
    setMsg('');
    await api('/assignments', { method: 'POST', body: assignForm });
    setMsg('New assignment published!');
    setAssignForm({ ...assignForm, title: '', description: '', due_date: '' });
  };

  const gradeSubmission = async (subId) => {
    const draft = gradeDrafts[subId] || {};
    await api(`/assignments/submissions/${subId}/grade`, {
      method: 'PATCH',
      body: { marks: Number(draft.marks || 85), feedback: draft.feedback || 'Good work!' },
    });
    setMsg('Assignment graded and student notified!');
    load();
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8 animate-fade-up">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          Instructor Portal
        </span>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Welcome, {user?.name}</h1>
      </div>

      {msg && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
          {msg}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'courses', label: 'Assigned Courses', icon: BookOpen },
          { id: 'live', label: 'Schedule Live Class', icon: Video },
          { id: 'lessons', label: 'Upload Recording', icon: PlayCircle },
          { id: 'materials', label: 'Upload Material', icon: BookOpen },
          { id: 'assignments', label: 'Assignments & Grading', icon: FileCode2 },
          { id: 'students', label: 'Student Performance', icon: Users },
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
                tab === t.id
                  ? 'bg-indigo-600 text-white'
                  : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              <Icon className="h-4 w-4" /> {t.label}
            </button>
          );
        })}
      </div>

      {tab === 'courses' && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.courses.map((c) => (
            <div key={c.id} className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
              <span className="text-xs font-bold text-indigo-600">{c.language_tag} • {c.level}</span>
              <h2 className="mt-1 font-bold">{c.title}</h2>
              <p className="mt-1 text-xs text-slate-500">{c.live_schedule}</p>
              <p className="mt-2 text-xs text-slate-500">{c.recorded_lessons.length} recorded lessons</p>
            </div>
          ))}
        </div>
      )}

      {tab === 'live' && (
        <form onSubmit={scheduleLiveClass} className="max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-bold">Schedule a New Live Class</h2>
          <select
            value={liveForm.course_id}
            onChange={(e) => setLiveForm({ ...liveForm, course_id: e.target.value })}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            {data.courses.map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Session Title"
            value={liveForm.title}
            onChange={(e) => setLiveForm({ ...liveForm, title: e.target.value })}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            type="text"
            required
            placeholder="Topics Covered"
            value={liveForm.topic}
            onChange={(e) => setLiveForm({ ...liveForm, topic: e.target.value })}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            type="datetime-local"
            required
            value={liveForm.scheduled_at}
            onChange={(e) => setLiveForm({ ...liveForm, scheduled_at: e.target.value })}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white">
            Schedule Live Session
          </button>
        </form>
      )}

      {tab === 'lessons' && (
        <form onSubmit={uploadLesson} className="max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="text-lg font-bold">Add Verified YouTube Video Lesson</h2>
          <select
            value={lessonForm.course_id}
            onChange={(e) => setLessonForm({ ...lessonForm, course_id: e.target.value })}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            {data.courses.map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Module Name (e.g. Module 1: Introduction)"
            value={lessonForm.module_name}
            onChange={(e) => setLessonForm({ ...lessonForm, module_name: e.target.value })}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            type="text"
            placeholder="Lesson Title (optional — auto-filled from YouTube)"
            value={lessonForm.title}
            onChange={(e) => setLessonForm({ ...lessonForm, title: e.target.value })}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <input
            type="text"
            required
            placeholder="YouTube URL or 11-char Video ID (validated via YouTube oEmbed)"
            value={lessonForm.youtubeUrl}
            onChange={(e) => setLessonForm({ ...lessonForm, youtubeUrl: e.target.value })}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white">
            Validate &amp; Add YouTube Lesson
          </button>
        </form>
      )}

      {tab === 'materials' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setMsg('');
            await api('/materials', { method: 'POST', body: materialForm });
            setMsg('Learning material uploaded to module!');
            setMaterialForm({ ...materialForm, title: '', content_preview: '', file_url: '' });
          }}
          className="max-w-xl space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900"
        >
          <h2 className="text-lg font-bold">Upload Module Learning Material</h2>
          <select
            value={materialForm.course_id}
            onChange={(e) => setMaterialForm({ ...materialForm, course_id: e.target.value })}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          >
            {data.courses.map((c) => (
              <option key={c.id} value={c.id}>{c.title}</option>
            ))}
          </select>
          <input
            type="text"
            required
            placeholder="Module Name (e.g. Module 1: Introduction)"
            value={materialForm.module_name}
            onChange={(e) => setMaterialForm({ ...materialForm, module_name: e.target.value })}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              placeholder="File Title (e.g. Python Loops.pdf)"
              value={materialForm.title}
              onChange={(e) => setMaterialForm({ ...materialForm, title: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <select
              value={materialForm.material_type}
              onChange={(e) => setMaterialForm({ ...materialForm, material_type: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option value="PDF">PDF Notes</option>
              <option value="PPTX">PPT Presentation</option>
              <option value="Code">Source Code</option>
              <option value="ZIP">ZIP Archive</option>
              <option value="Practice Questions">Practice Questions</option>
              <option value="Cheat Sheet">Cheat Sheet</option>
            </select>
          </div>
          <textarea
            rows={4}
            placeholder="Notes / code preview content..."
            value={materialForm.content_preview}
            onChange={(e) => setMaterialForm({ ...materialForm, content_preview: e.target.value })}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800"
          />
          <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white">
            Upload Material
          </button>
        </form>
      )}

      {tab === 'assignments' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={createAssignment} className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-lg font-bold">Create Assignment</h2>
            <select
              value={assignForm.course_id}
              onChange={(e) => setAssignForm({ ...assignForm, course_id: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              {data.courses.map((c) => (
                <option key={c.id} value={c.id}>{c.title}</option>
              ))}
            </select>
            <input
              type="text"
              required
              placeholder="Assignment Title"
              value={assignForm.title}
              onChange={(e) => setAssignForm({ ...assignForm, title: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <textarea
              rows={3}
              required
              placeholder="Assignment Description"
              value={assignForm.description}
              onChange={(e) => setAssignForm({ ...assignForm, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="date"
              required
              value={assignForm.due_date}
              onChange={(e) => setAssignForm({ ...assignForm, due_date: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <button type="submit" className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white">
              Publish Assignment
            </button>
          </form>

          <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-2 text-lg font-bold">
              <ClipboardCheck className="h-5 w-5 text-indigo-500" /> Evaluate Student Submissions
            </h2>
            {submissions.map((s) => (
              <div key={s.id} className="rounded-xl border border-slate-100 p-4 text-xs dark:border-slate-800">
                <div className="flex justify-between font-bold">
                  <span>{s.student_name} — {s.assignment_title}</span>
                  <span className={s.status === 'graded' ? 'text-emerald-600' : 'text-amber-600'}>
                    {s.status === 'graded' ? `${s.marks}/${s.max_marks}` : 'Pending'}
                  </span>
                </div>
                <p className="mt-1 text-slate-600 dark:text-slate-400">{s.submission_text}</p>
                <div className="mt-3 flex gap-2">
                  <input
                    type="number"
                    placeholder="Marks"
                    defaultValue={s.marks ?? ''}
                    onChange={(e) =>
                      setGradeDrafts({
                        ...gradeDrafts,
                        [s.id]: { ...gradeDrafts[s.id], marks: e.target.value },
                      })
                    }
                    className="w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                  />
                  <input
                    type="text"
                    placeholder="Feedback"
                    defaultValue={s.feedback ?? ''}
                    onChange={(e) =>
                      setGradeDrafts({
                        ...gradeDrafts,
                        [s.id]: { ...gradeDrafts[s.id], feedback: e.target.value },
                      })
                    }
                    className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => gradeSubmission(s.id)}
                    className="rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white"
                  >
                    Grade
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'students' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="mb-4 text-lg font-bold">Student Progress Overview</h2>
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
              <tr>
                <th className="py-3">Student</th>
                <th className="py-3">Course</th>
                <th className="py-3">Progress</th>
                <th className="py-3">Avg Test Score</th>
                <th className="py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.studentPerformance.map((sp, i) => (
                <tr key={i}>
                  <td className="py-3 font-semibold">{sp.student_name}</td>
                  <td className="py-3">{sp.course_title}</td>
                  <td className="py-3">{sp.progress_percent}%</td>
                  <td className="py-3">{sp.avg_test_score}%</td>
                  <td className="py-3 uppercase text-indigo-600">{sp.enrollment_status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
