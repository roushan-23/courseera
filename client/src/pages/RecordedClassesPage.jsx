import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Gauge, PlayCircle, Video } from 'lucide-react';
import { api } from '../lib/api';

export default function RecordedClassesPage() {
  const [enrollments, setEnrollments] = useState([]);
  const [liveRecordings, setLiveRecordings] = useState([]);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [activeLesson, setActiveLesson] = useState(null);
  const [speed, setSpeed] = useState(1);
  const [msg, setMsg] = useState('');
  const videoRef = useRef(null);

  const load = () => {
    Promise.all([api('/courses/enrolled/my'), api('/live-classes')])
      .then(([enrData, lcData]) => {
        const list = enrData.enrollments || [];
        setEnrollments(list);
        const enrolledIds = new Set(list.map((e) => e.course_id));
        setLiveRecordings(
          (lcData.classes || []).filter(
            (c) => c.status === 'completed' && c.recording_url && enrolledIds.has(c.course_id)
          )
        );
        if (list.length > 0 && !selectedCourse) {
          const first = list[0];
          setSelectedCourse(first);
          const lessons = first.recorded_lessons || [];
          const resumeLesson =
            lessons.find((l) => l.id === first.last_lesson_id) || lessons[0] || null;
          setActiveLesson(resumeLesson);
        }
      })
      .catch(() => {});
  };

  useEffect(() => {
    load();
  }, []);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = speed;
    }
  }, [speed, activeLesson]);

  const handleVideoLoaded = () => {
    if (
      videoRef.current &&
      selectedCourse &&
      activeLesson &&
      selectedCourse.last_lesson_id === activeLesson.id &&
      selectedCourse.last_position_seconds > 0
    ) {
      videoRef.current.currentTime = selectedCourse.last_position_seconds;
    }
  };

  const savePosition = () => {
    if (!videoRef.current || !selectedCourse || !activeLesson) return;
    api(`/courses/${selectedCourse.course_id}/lessons/${activeLesson.id}/progress`, {
      method: 'POST',
      body: { positionSeconds: Math.floor(videoRef.current.currentTime || 0) },
    }).catch(() => {});
  };

  const markComplete = async () => {
    if (!selectedCourse || !activeLesson) return;
    const res = await api(`/courses/${selectedCourse.course_id}/lessons/${activeLesson.id}/complete`, {
      method: 'POST',
    });
    setMsg(`Lesson completed! Course progress: ${res.progress_percent}%`);
    load();
  };

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            Recorded Classes &amp; Lectures
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Organized by Course → Lesson → Recording. Resume from your last watched position with playback speed controls.
          </p>
        </div>
        <Link to="/dashboard" className="text-xs font-bold text-indigo-600 hover:underline">
          ← Back to My Learning
        </Link>
      </div>

      {enrollments.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center dark:border-slate-700">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
            Purchase a course to unlock protected recorded classes and lecture videos.
          </p>
          <Link
            to="/courses"
            className="mt-4 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white"
          >
            Explore Courses
          </Link>
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-3">
          {/* Player */}
          <div className="space-y-4 lg:col-span-2">
            {activeLesson ? (
              <div className="overflow-hidden rounded-2xl border border-slate-200 bg-black shadow-lg dark:border-slate-800">
                {activeLesson.youtube_video_id ? (
                  <iframe
                    key={activeLesson.youtube_video_id}
                    title={activeLesson.title}
                    src={`https://www.youtube.com/embed/${activeLesson.youtube_video_id}?enablejsapi=1&rel=0&modestbranding=1`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    className="aspect-video w-full border-0"
                  />
                ) : (
                  <video
                    ref={videoRef}
                    key={activeLesson.videoUrl}
                    controls
                    onLoadedMetadata={handleVideoLoaded}
                    onPause={savePosition}
                    className="aspect-video w-full"
                    src={activeLesson.videoUrl}
                  />
                )}
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500 dark:border-slate-800 dark:bg-slate-900">
                Select a lesson from the sidebar to watch.
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-xs">
                <Gauge className="h-4 w-4 text-indigo-500" />
                <span className="font-semibold">Playback Speed:</span>
                {[0.75, 1, 1.25, 1.5, 2].map((r) => (
                  <button
                    key={r}
                    type="button"
                    onClick={() => setSpeed(r)}
                    className={`rounded-lg px-2.5 py-1 font-bold ${
                      speed === r
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {r}x
                  </button>
                ))}
              </div>
              {activeLesson && selectedCourse && (
                <button
                  type="button"
                  onClick={markComplete}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <CheckCircle2 className="h-4 w-4" /> Mark Completed
                </button>
              )}
            </div>

            {msg && (
              <div className="rounded-xl bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
                {msg}
              </div>
            )}
          </div>

          {/* Course & Lesson Selector */}
          <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-500">
              Enrolled Course
            </label>
            <select
              value={selectedCourse?.course_id || ''}
              onChange={(e) => {
                const found = enrollments.find((en) => String(en.course_id) === e.target.value);
                setSelectedCourse(found);
                setActiveLesson(found?.recorded_lessons?.[0] || null);
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800"
            >
              {enrollments.map((en) => (
                <option key={en.course_id} value={en.course_id}>
                  {en.title} ({en.progress_percent}%)
                </option>
              ))}
            </select>

            <div className="space-y-2">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                Course Lectures
              </div>
              {(selectedCourse?.recorded_lessons || []).map((les) => {
                const done = (selectedCourse.completed_lessons || []).includes(les.id);
                const active = activeLesson?.id === les.id;
                return (
                  <button
                    key={les.id}
                    type="button"
                    onClick={() => setActiveLesson(les)}
                    className={`flex w-full items-center justify-between rounded-xl border p-3 text-left text-xs ${
                      active
                        ? 'border-indigo-600 bg-indigo-50 dark:border-indigo-500 dark:bg-indigo-950/50'
                        : 'border-slate-100 hover:bg-slate-50 dark:border-slate-800'
                    }`}
                  >
                    <div className="pr-2">
                      <div className="font-semibold">{les.title}</div>
                      <div className="text-slate-500">{les.duration}</div>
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

            {liveRecordings.length > 0 && (
              <div className="space-y-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <Video className="h-3.5 w-3.5 text-indigo-500" /> Past Live Class Recordings
                </div>
                {liveRecordings.map((rec) => (
                  <button
                    key={rec.id}
                    type="button"
                    onClick={() =>
                      setActiveLesson({
                        id: `live-${rec.id}`,
                        title: rec.title,
                        videoUrl: rec.recording_url,
                      })
                    }
                    className="w-full rounded-xl border border-slate-100 p-3 text-left text-xs hover:bg-slate-50 dark:border-slate-800"
                  >
                    <div className="font-semibold">{rec.title}</div>
                    <div className="text-slate-500">{rec.course_title}</div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
