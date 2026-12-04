import { Award, Code2, Target, Users } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8 animate-fade-up">
      <div className="text-center">
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
          About Courseera
        </span>
        <h1 className="mt-4 text-3xl font-extrabold text-slate-900 dark:text-white sm:text-4xl">
          Making Quality Coding Education Accessible Across India
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-slate-600 dark:text-slate-400">
          We believe learning to code shouldn&apos;t cost lakhs of rupees. Courseera combines structured weekly curricula, live Indian-timezone mentorship, automated weekly assessments, and verified certificates at transparent INR prices.
        </p>
      </div>

      <div className="mt-12 grid gap-6 sm:grid-cols-2">
        {[
          {
            icon: Target,
            title: 'Structured Beginner-to-Pro Tracks',
            text: 'Whether you are writing your first Hello World in Python or C, or architecting Full Stack systems, every course has clear weekly milestones.',
          },
          {
            icon: Users,
            title: 'Live Interactive Mentorship',
            text: 'Every course includes weekly live sessions with experienced engineers where you can ask questions in real time and review recordings later.',
          },
          {
            icon: Code2,
            title: 'Practice-First Pedagogy',
            text: 'Weekly MCQ + programming tests and graded coding assignments ensure you build real problem-solving muscle, not just watch videos.',
          },
          {
            icon: Award,
            title: 'Strict Verified Certification',
            text: 'Certificates are issued only after verifying lesson completion, test passes, and graded assignments—and employers can verify every ID online.',
          },
        ].map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.title}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <Icon className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
              <h2 className="mt-3 text-lg font-bold text-slate-900 dark:text-white">{item.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.text}</p>
            </div>
          );
        })}
      </div>

      <div className="mt-12 rounded-2xl bg-indigo-600 p-8 text-center text-white">
        <h2 className="text-2xl font-bold">Start Your Coding Journey Today</h2>
        <p className="mt-2 text-sm text-indigo-100">Browse 11 structured courses priced between ₹2,500 and ₹5,000.</p>
        <Link
          to="/courses"
          className="mt-5 inline-block rounded-xl bg-white px-6 py-3 text-sm font-bold text-indigo-700 hover:bg-indigo-50"
        >
          Explore Courses
        </Link>
      </div>
    </div>
  );
}
