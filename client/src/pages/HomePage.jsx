import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  IndianRupee,
  Sparkles,
  Video,
} from 'lucide-react';
import CourseCard from '../components/CourseCard';
import { api } from '../lib/api';

export default function HomePage() {
  const [courses, setCourses] = useState([]);
  const [enrolledIds, setEnrolledIds] = useState([]);

  useEffect(() => {
    api('/courses')
      .then((d) => {
        setCourses((d.courses || []).slice(0, 6));
        setEnrolledIds(d.enrolledCourseIds || []);
      })
      .catch(() => {});
  }, []);

  const features = [
    {
      icon: Video,
      title: 'Weekly Live Classes',
      desc: 'Attend interactive sessions with Indian industry engineers, ask live doubts, and watch HD recordings anytime.',
    },
    {
      icon: ClipboardCheck,
      title: 'Weekly Tests & Assignments',
      desc: 'Practice MCQs, coding challenges, and real-world projects with automatic scoring and instructor feedback.',
    },
    {
      icon: IndianRupee,
      title: 'Affordable INR Pricing',
      desc: 'Structured paid courses from ₹2,500 to ₹5,000 with UPI, Debit/Credit Cards, and Net Banking via Razorpay—no hidden charges.',
    },
    {
      icon: Award,
      title: 'Verified PDF Certificates',
      desc: 'Earn downloadable, employer-verifiable certificates after completing lessons, tests, and assignments.',
    },
  ];

  return (
    <div className="animate-fade-up">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-slate-200 bg-gradient-to-b from-indigo-50/70 via-white to-white py-16 dark:border-slate-800 dark:from-indigo-950/30 dark:via-slate-950 dark:to-slate-950 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white sm:text-5xl lg:text-6xl">
              Learn Programming. Build Skills.{' '}
              <span className="bg-gradient-to-r from-indigo-600 to-violet-600 bg-clip-text text-transparent dark:from-indigo-400 dark:to-cyan-400">
                Shape Your Future.
              </span>
            </h1>
            <p className="mt-5 text-base leading-relaxed text-slate-600 dark:text-slate-300 sm:text-lg">
              Master in-demand programming skills with expert instructors, live classes, practical projects, and industry-focused learning.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
              <Link
                to="/courses"
                className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-indigo-500"
              >
                Explore Courses
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#categories"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-6 py-3.5 text-sm font-bold text-slate-800 transition hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800"
              >
                Browse Categories
              </a>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs font-medium text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> 12 Structured Courses</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Weekly Live Classes</span>
              <span className="flex items-center gap-1.5"><CheckCircle2 className="h-4 w-4 text-emerald-500" /> Verified PDF Certificates</span>
            </div>
          </div>
        </div>
      </section>

      {/* Why CodeCraft */}
      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map((f) => {
            const Icon = f.icon;
            return (
              <div
                key={f.title}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="mt-4 text-base font-bold text-slate-900 dark:text-white">{f.title}</h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Courses */}
      <section className="mx-auto max-w-7xl px-4 pb-20 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white sm:text-3xl">
              Popular Programming Courses
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Structured syllabus, live classes, and affordable INR pricing.
            </p>
          </div>
          <Link
            to="/courses"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
          >
            View all courses <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              isEnrolled={enrolledIds.includes(course.id)}
            />
          ))}
        </div>
      </section>

      {/* Browse Categories */}
      <section id="categories" className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <h2 className="text-2xl font-extrabold text-slate-900 dark:text-white">Browse Categories</h2>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 md:grid-cols-4">
          {[
            'Programming Languages',
            'Frontend Development',
            'Backend Development',
            'Database Management',
            'Full Stack Development',
            'Data Science and Artificial Intelligence',
            'Development Tools and Other Skills',
          ].map((cat) => (
            <Link
              key={cat}
              to={`/courses?category=${encodeURIComponent(cat)}`}
              className="rounded-xl border border-slate-200 bg-white px-4 py-3.5 text-sm font-semibold text-slate-800 shadow-sm transition hover:border-indigo-500 hover:text-indigo-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
            >
              {cat}
            </Link>
          ))}
        </div>
      </section>

      {/* How It Works & Testimonials */}
      <section className="mx-auto max-w-7xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="grid gap-6 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-xl font-extrabold">How It Works</h2>
            <ol className="mt-4 space-y-3 text-sm text-slate-600 dark:text-slate-400">
              <li><strong>1. Enroll in INR:</strong> Choose a course (₹2,500–₹5,000) and pay securely via Razorpay.</li>
              <li><strong>2. Learn Live &amp; Recorded:</strong> Join weekly live classes and study HD modules in the Course Player.</li>
              <li><strong>3. Practice &amp; Test:</strong> Pass weekly timed tests and submit coding assignments.</li>
              <li><strong>4. Earn Certificate:</strong> Download your verified PDF certificate upon completion.</li>
            </ol>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-xl font-extrabold">Student Testimonials</h2>
            <div className="mt-4 space-y-4 text-sm">
              <blockquote className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                &ldquo;The Python and Full Stack tracks took me from zero coding background to building real APIs and dashboards.&rdquo;
                <footer className="mt-1 text-xs font-bold text-indigo-600">— Aarav Patel, Bengaluru</footer>
              </blockquote>
              <blockquote className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
                &ldquo;Weekly tests and instructor code reviews made SQL and Java crystal clear.&rdquo;
                <footer className="mt-1 text-xs font-bold text-indigo-600">— Priya Nair, Kochi</footer>
              </blockquote>
            </div>
          </div>
        </div>
      </section>

      {/* Demo Credentials Banner */}
      <section className="border-t border-slate-200 bg-slate-100/70 py-12 dark:border-slate-800 dark:bg-slate-900/50">
        <div className="mx-auto flex max-w-5xl flex-col items-center justify-between gap-6 px-4 text-center sm:flex-row sm:text-left">
          <div>
            <div className="flex items-center justify-center gap-2 text-sm font-bold text-indigo-600 dark:text-indigo-400 sm:justify-start">
              <Code2 className="h-4 w-4" /> Ready to explore the portals?
            </div>
            <h3 className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
              Try Student, Instructor, or Admin Dashboards
            </h3>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Demo credentials are pre-filled on each login portal so you can test live classes, tests, grading, and certificates immediately.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/login" className="rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-indigo-500">
              Student Login
            </Link>
            <Link to="/instructor-login" className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              Instructor Login
            </Link>
            <Link to="/admin-login" className="rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
              Admin Login
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
