import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, BookOpen, Calendar, CheckCircle2, FileCode2, Video } from 'lucide-react';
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
