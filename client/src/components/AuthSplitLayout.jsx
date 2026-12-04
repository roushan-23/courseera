import { Link } from 'react-router-dom';
import { Award, CheckCircle2, Code2, Sparkles, Terminal, Video } from 'lucide-react';

export default function AuthSplitLayout({ children }) {
  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-7xl lg:grid-cols-12">
        {/* Left: Form Column */}
        <div className="flex flex-col justify-center px-4 py-10 sm:px-8 lg:col-span-6 lg:px-12 xl:px-16">
          <div className="mx-auto w-full max-w-md animate-fade-up">
            <Link to="/" className="mb-8 inline-flex items-center gap-2.5 font-bold text-slate-900 dark:text-white">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-md">
                <Code2 className="h-5 w-5" />
              </span>
              <span className="text-lg tracking-tight">
                Course<span className="text-indigo-600 dark:text-indigo-400">era</span>
              </span>
            </Link>

            {children}
          </div>
        </div>

        {/* Right: Dark Navy + Purple Educational Illustration Panel */}
        <div className="relative hidden overflow-hidden bg-gradient-to-br from-[#0a1026] via-[#111936] to-[#1e1b4b] p-12 text-white lg:col-span-6 lg:flex lg:flex-col lg:justify-between">
          {/* Subtle programming grid & glow */}
          <div
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                'radial-gradient(circle at 1px 1px, rgba(165, 180, 252, 0.45) 1px, transparent 0)',
              backgroundSize: '28px 28px',
            }}
          />
          <div className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-violet-600/25 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 h-80 w-80 rounded-full bg-indigo-500/20 blur-3xl" />

          <div className="relative z-10">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-1 text-xs font-semibold text-indigo-200">
              <Sparkles className="h-3.5 w-3.5 text-violet-300" />
              India&apos;s Practical Coding Platform
            </span>
            <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight">
              Build Real Software Skills from{' '}
              <span className="bg-gradient-to-r from-indigo-300 to-violet-300 bg-clip-text text-transparent">
                Scratch to Production
              </span>
            </h2>
            <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-300">
              Master Python, Java, C++, JavaScript, React.js, Backend &amp; Full Stack Development with structured courses from ₹2,500 to ₹5,000.
            </p>
          </div>

          {/* Code Editor Educational Illustration */}
          <div className="relative z-10 my-8 rounded-2xl border border-white/10 bg-slate-950/75 p-5 shadow-2xl backdrop-blur-md">
            <div className="mb-3 flex items-center justify-between border-b border-white/10 pb-2.5">
              <div className="flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-rose-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                <span className="h-2.5 w-2.5 rounded-full bg-emerald-400" />
              </div>
              <span className="flex items-center gap-1.5 font-mono text-[11px] text-slate-400">
                <Terminal className="h-3.5 w-3.5 text-violet-400" /> learning_path.py
              </span>
            </div>
            <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-indigo-200">
              <code>
{`def start_career(student):
    skills = ["Python", "Java", "React", "Full Stack"]
    for track in skills:
        attend_live_class(track)
        pass_weekly_test(track)
    return issue_verified_certificate(student)`}
              </code>
            </pre>
          </div>

          <div className="relative z-10 grid grid-cols-3 gap-4 border-t border-white/10 pt-6 text-xs">
            <div className="flex items-start gap-2">
              <Video className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" />
              <div>
                <div className="font-bold">Live Classes</div>
                <div className="text-slate-400">Weekly IST sessions</div>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
              <div>
                <div className="font-bold">Weekly Tests</div>
                <div className="text-slate-400">Auto-graded + projects</div>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Award className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
              <div>
                <div className="font-bold">PDF Certificate</div>
                <div className="text-slate-400">Employer verifiable</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
