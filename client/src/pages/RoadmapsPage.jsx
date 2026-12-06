import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Compass, Layers, PlayCircle, Sparkles } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, formatInr } from '../lib/api';

const ROADMAPS = [
  {
    id: 'mern',
    title: 'Full-Stack Web Developer (MERN)',
    subtitle: 'Master frontend UI, Node.js APIs, MongoDB, and end-to-end production deployment.',
    badge: 'Most Popular',
    gradient: 'from-indigo-600 to-violet-600',
    slugs: ['html5', 'css3', 'javascript', 'reactjs', 'nodejs', 'mongodb', 'mern-stack'],
  },
  {
    id: 'ai-ds',
    title: 'Python, Data Science & AI Engineer',
    subtitle: 'Go from Python fundamentals to NumPy, Machine Learning, Deep Learning, and Generative AI.',
    badge: 'High Demand',
    gradient: 'from-emerald-600 to-teal-600',
    slugs: ['python', 'numpy-and-pandas', 'data-analysis', 'machine-learning', 'deep-learning', 'generative-ai'],
  },
  {
    id: 'java-backend',
    title: 'Java & Enterprise Backend Architect',
    subtitle: 'Build scalable microservices with Java, DSA, SQL, Spring Boot, and REST APIs.',
    badge: 'Placement Track',
    gradient: 'from-amber-600 to-orange-600',
    slugs: ['java', 'data-structures-algorithms', 'sql-database', 'java-spring-boot', 'rest-api-development', 'full-stack-java'],
  },
  {
    id: 'frontend-pro',
    title: 'Frontend UI & React / Next.js Specialist',
    subtitle: 'Craft responsive modern interfaces using Tailwind CSS, TypeScript, React, and Next.js.',
    badge: 'UI / UX',
    gradient: 'from-sky-600 to-blue-600',
    slugs: ['html5', 'tailwind-css', 'javascript-web', 'typescript', 'reactjs', 'nextjs'],
  },
  {
    id: 'devops-cloud',
    title: 'DevOps, Cloud & Engineering Foundations',
    subtitle: 'Learn Linux, Git & GitHub, Docker containers, Cloud Computing, and Automated Testing.',
    badge: 'Cloud Track',
    gradient: 'from-rose-600 to-pink-600',
    slugs: ['linux-fundamentals', 'git-and-github', 'docker', 'cloud-computing', 'computer-networks', 'automation-testing'],
  },
];

export default function RoadmapsPage() {
  const { user } = useAuth();
  const [coursesBySlug, setCoursesBySlug] = useState({});
  const [enrolledById, setEnrolledById] = useState({});
  const [selectedId, setSelectedId] = useState('mern');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const reqs = [api('/courses')];
    if (user) {
      reqs.push(api('/courses/enrolled/my').catch(() => ({ enrollments: [] })));
    }
    Promise.all(reqs)
      .then(([catalog, enrRes]) => {
        const map = {};
        for (const c of catalog.courses || []) {
          map[c.slug] = c;
        }
        setCoursesBySlug(map);

        const enrMap = {};
        for (const e of enrRes?.enrollments || []) {
          enrMap[e.course_id] = e;
        }
        setEnrolledById(enrMap);
      })
      .finally(() => setLoading(false));
  }, [user]);

  const activeRoadmap = useMemo(
    () => ROADMAPS.find((r) => r.id === selectedId) || ROADMAPS[0],
    [selectedId]
  );

  const trackCourses = activeRoadmap.slugs
    .map((slug) => coursesBySlug[slug])
    .filter(Boolean);

  const completedCount = trackCourses.filter((c) => enrolledById[c.id]?.status === 'completed').length;
  const enrolledCount = trackCourses.filter((c) => Boolean(enrolledById[c.id])).length;
  const trackProgress = trackCourses.length
    ? Math.round(
        trackCourses.reduce((sum, c) => sum + (enrolledById[c.id]?.progress_percent || 0), 0) /
          trackCourses.length
      )
    : 0;

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 animate-fade-up">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            <Compass className="h-3.5 w-3.5" /> Guided Learning Paths
          </span>
          <h1 className="mt-2 text-3xl font-extrabold text-slate-900 dark:text-white">
            Career Roadmaps
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Follow step-by-step course sequences curated for high-growth software &amp; AI roles.
          </p>
        </div>
        <Link
          to="/courses"
          className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
        >
          Browse All 62 Courses
        </Link>
      </div>

      {/* Track Selector */}
      <div className="mb-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {ROADMAPS.map((rm) => {
          const active = rm.id === activeRoadmap.id;
          return (
            <button
              key={rm.id}
              type="button"
              onClick={() => setSelectedId(rm.id)}
              className={`rounded-2xl border p-4 text-left transition ${
                active
                  ? 'border-indigo-600 bg-indigo-50/70 shadow-sm dark:border-indigo-500 dark:bg-indigo-950/40'
                  : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-800 dark:bg-slate-900'
              }`}
            >
              <span className="inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[10px] font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                {rm.badge}
              </span>
              <div className="mt-2 text-sm font-extrabold text-slate-900 dark:text-white">
                {rm.title}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">{rm.slugs.length} Courses</div>
            </button>
          );
        })}
      </div>

      {/* Active Roadmap Header */}
      <div className={`rounded-2xl bg-gradient-to-r ${activeRoadmap.gradient} p-6 text-white shadow-md sm:p-8`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1 text-[11px] font-bold">
              <Sparkles className="h-3 w-3" /> {activeRoadmap.badge}
            </span>
            <h2 className="mt-2 text-2xl font-extrabold">{activeRoadmap.title}</h2>
            <p className="mt-1 text-sm text-white/90">{activeRoadmap.subtitle}</p>
          </div>
          <div className="min-w-[220px] rounded-2xl bg-white/15 p-4 backdrop-blur-sm">
            <div className="flex justify-between text-xs font-semibold">
              <span>Track Progress</span>
              <span>{trackProgress}%</span>
            </div>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/25">
              <div className="h-full bg-emerald-300 transition-all" style={{ width: `${trackProgress}%` }} />
            </div>
            <div className="mt-2 text-[11px] text-white/85">
              {enrolledCount}/{trackCourses.length} Enrolled • {completedCount} Completed
            </div>
          </div>
        </div>
      </div>

      {/* Step-by-step Courses */}
      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading roadmap courses...</div>
      ) : (
        <div className="mt-8 space-y-4">
          {trackCourses.map((course, idx) => {
            const enr = enrolledById[course.id];
            const isDone = enr?.status === 'completed';
            return (
              <div
                key={course.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-extrabold ${
                      isDone
                        ? 'bg-emerald-600 text-white'
                        : enr
                        ? 'bg-indigo-600 text-white'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {isDone ? <CheckCircle2 className="h-5 w-5" /> : idx + 1}
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                        Step {idx + 1}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
                        {course.level} • {course.duration}
                      </span>
                      {enr && (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          {isDone ? 'Completed' : `Enrolled (${enr.progress_percent}%)`}
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                      {course.title}
                    </h3>
                    <p className="mt-0.5 max-w-2xl text-xs text-slate-600 dark:text-slate-400">
                      {course.description}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  {enr ? (
                    <Link
                      to={`/learn/${course.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-500"
                    >
                      <PlayCircle className="h-4 w-4" /> Continue Learning
                    </Link>
                  ) : (
                    <>
                      <span className="mr-1 text-sm font-extrabold text-slate-900 dark:text-white">
                        {formatInr(course.price_inr)}
                      </span>
                      <Link
                        to={`/courses/${course.slug}`}
                        className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                      >
                        Details
                      </Link>
                      <Link
                        to={`/checkout/${course.slug}`}
                        className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
                      >
                        <Layers className="h-3.5 w-3.5" /> Enroll
                      </Link>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
