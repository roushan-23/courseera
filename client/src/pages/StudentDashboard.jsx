import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BookOpen, Calendar, CheckCircle2, FileCode2, PlayCircle, Target, Video } from 'lucide-react';
import Breadcrumbs from '../components/Breadcrumbs';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [enrollments, setEnrollments] = useState([]);
  const [classes, setClasses] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [certs, setCerts] = useState([]);
  const [gamify, setGamify] = useState(null);

  useEffect(() => {
    Promise.all([
      api('/courses/enrolled/my'),
      api('/live-classes'),
      api('/assignments'),
      api('/certificates/my'),
      api('/engage/stats'),
    ])
      .then(([enr, cls, asg, crt, gam]) => {
        setEnrollments(enr.enrollments || []);
        setClasses(cls.classes || []);
        setAssignments(asg.assignments || []);
        setCerts(crt.certificates || []);
        setGamify(gam || null);
      })
      .catch(() => {});
  }, []);

  const completedCourses = enrollments.filter((e) => e.status === 'completed');
  const pendingAssignments = assignments.filter((a) => !a.submission);
  const resumeCourse = enrollments.find((e) => e.status !== 'completed') || enrollments[0] || null;
  const resumeCompletedSet = new Set(resumeCourse?.completed_lessons || []);
  const nextLesson =
    resumeCourse?.recorded_lessons?.find((les) => !resumeCompletedSet.has(les.id)) ||
    resumeCourse?.recorded_lessons?.[0] ||
    null;

  const totalCompletedLessons = enrollments.reduce(
    (sum, e) => sum + (e.completed_lessons?.length || 0),
    0
  );
  const weeklyGoalMinutes = user?.weekly_goal_minutes || 150;
  const estimatedMinutes = Math.min(weeklyGoalMinutes, totalCompletedLessons * 25 + (gamify?.streak_days || 0) * 15);
  const goalPercent = Math.min(100, Math.round((estimatedMinutes / weeklyGoalMinutes) * 100));

  return (
    <div className="space-y-8 p-6 sm:p-8 animate-fade-up">
      <Breadcrumbs items={[{ label: 'Student Dashboard' }]} />

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold sm:text-3xl">Welcome back, {user?.name}</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Your learning overview. Use the sidebar to open My Courses, Live Classes, Tests, Challenges, and Achievements.
          </p>
        </div>
        <Link to="/courses" className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-500">
          Explore Courses
        </Link>
      </div>

      {/* Resume Where You Left Off + Weekly Study Goal */}
      {resumeCourse && (
        <div className="grid gap-5 lg:grid-cols-3">
          <div className="flex flex-col justify-between rounded-2xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-violet-700 p-6 text-white shadow-md lg:col-span-2">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider">
                <PlayCircle className="h-3.5 w-3.5" /> Resume Where You Left Off
              </span>
              <h2 className="mt-3 text-xl font-extrabold">{resumeCourse.title}</h2>
              {nextLesson && (
                <p className="mt-1 text-xs text-indigo-100">
                  Up Next: <strong>{nextLesson.title}</strong> ({nextLesson.duration})
                </p>
              )}
            </div>
            <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
              <div className="min-w-[180px] flex-1">
                <div className="flex justify-between text-xs font-semibold text-indigo-100">
                  <span>Course Progress</span>
                  <span>{resumeCourse.progress_percent}%</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-white/20">
                  <div
                    className="h-full bg-emerald-400 transition-all"
                    style={{ width: `${resumeCourse.progress_percent}%` }}
                  />
                </div>
              </div>
              <Link
                to={`/learn/${resumeCourse.slug}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-5 py-2.5 text-xs font-extrabold text-indigo-700 shadow-sm transition hover:bg-indigo-50"
              >
                <PlayCircle className="h-4 w-4" /> Continue Learning
              </Link>
            </div>
          </div>

          <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <div>
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase text-indigo-600 dark:text-indigo-400">
                  <Target className="h-4 w-4" /> Weekly Study Goal
                </span>
                <span className="text-xs font-extrabold text-slate-900 dark:text-white">{goalPercent}%</span>
              </div>
              <div className="mt-3 text-2xl font-extrabold text-slate-900 dark:text-white">
                {estimatedMinutes} / {weeklyGoalMinutes} mins
              </div>
              <p className="mt-1 text-xs text-slate-500">
                {totalCompletedLessons} lessons completed across {enrollments.length} course(s)
              </p>
              <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-500 transition-all"
                  style={{ width: `${goalPercent}%` }}
                />
              </div>
            </div>
            <Link
              to="/challenges"
              className="mt-4 inline-flex items-center justify-center rounded-xl border border-indigo-200 bg-indigo-50/70 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:border-indigo-900 dark:bg-indigo-950/40 dark:text-indigo-300"
            >
              Solve Today&apos;s Challenge (+XP) →
            </Link>
          </div>
        </div>
      )}

      {/* Gamification & Streak Summary */}
      {gamify && (
        <div className="grid gap-4 rounded-2xl border border-amber-200/80 bg-gradient-to-r from-amber-50/70 via-white to-indigo-50/70 p-5 dark:border-amber-900/40 dark:from-amber-950/20 dark:via-slate-900 dark:to-indigo-950/30 sm:grid-cols-3">
          <div>
            <div className="text-xs font-bold uppercase text-amber-600">XP &amp; Level</div>
            <div className="mt-1 text-xl font-extrabold">{gamify.xp_points} XP • Level {gamify.level}</div>
          </div>
          <div>
            <div className="text-xs font-bold uppercase text-rose-600">Learning Streak</div>
            <div className="mt-1 text-xl font-extrabold">{gamify.streak_days} Days 🔥</div>
          </div>
          <div className="flex items-center justify-end">
            <Link to="/student/achievements" className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white">
              View Achievements →
            </Link>
          </div>
        </div>
      )}

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Enrolled Courses', value: enrollments.length, icon: BookOpen, to: '/student/my-courses' },
          { label: 'Completed Courses', value: completedCourses.length, icon: CheckCircle2, to: '/student/my-courses' },
          { label: 'Pending Assignments', value: pendingAssignments.length, icon: FileCode2, to: '/student/assignments' },
          { label: 'Earned Certificates', value: certs.length, icon: Award, to: '/student/achievements' },
        ].map((s) => {
          const Icon = s.icon;
          return (
            <Link
              key={s.label}
              to={s.to}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-500 dark:border-slate-800 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{s.label}</span>
                <Icon className="h-5 w-5 text-indigo-500" />
              </div>
              <div className="mt-2 text-2xl font-extrabold">{s.value}</div>
            </Link>
          );
        })}
      </div>

      {/* Upcoming Live Class */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Video className="h-5 w-5 text-indigo-500" /> Next Live Classes
          </h2>
          <Link to="/student/live-classes" className="text-xs font-semibold text-indigo-600">
            Open Live Classes →
          </Link>
        </div>
        <div className="mt-4 space-y-3">
          {classes.slice(0, 3).map((c) => (
            <div key={c.id} className="flex items-center justify-between rounded-xl bg-slate-50 p-3.5 text-xs dark:bg-slate-800/60">
              <div>
                <div className="font-bold">{c.title}</div>
                <div className="mt-0.5 flex items-center gap-1 text-slate-500">
                  <Calendar className="h-3.5 w-3.5" /> {new Date(c.scheduled_at).toLocaleString('en-IN')}
                </div>
              </div>
              <Link to="/student/live-classes" className="rounded-lg bg-indigo-600 px-3 py-1.5 font-semibold text-white">
                {c.status === 'completed' ? 'Replay' : 'Join'}
              </Link>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
