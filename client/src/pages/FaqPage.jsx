import { HelpCircle } from 'lucide-react';

const FAQS = [
  {
    q: 'Are all course prices in Indian Rupees (INR ₹)?',
    a: 'Yes! All courses are priced transparently in INR between ₹2,500 (HTML & CSS, C Programming) and ₹5,000 (Full Stack Development) with no hidden charges. You can pay via UPI, Debit/Credit Cards, or Net Banking through Razorpay.',
  },
  {
    q: 'How do live classes work if I miss a session?',
    a: 'Live classes run every week according to the course timetable (IST). You can join directly from the Live Classes page, ask questions in real time, and watch the recorded session anytime afterward.',
  },
  {
    q: 'How are weekly tests evaluated?',
    a: 'Multiple-choice questions are automatically evaluated the moment you submit, and programming questions are checked for core logic and structure. Your marks and improvement areas appear immediately in your dashboard.',
  },
  {
    q: 'What are the requirements to earn a PDF certificate?',
    a: 'To maintain academic integrity, certificates are issued only after you complete at least 75% of recorded lessons, pass the required weekly test(s), and have your coding assignment(s) graded.',
  },
  {
    q: 'Can employers verify my certificate online?',
    a: 'Yes! Every certificate has a unique ID (such as CC-2026-PY-1001) that anyone can verify publicly on the Certificates page.',
  },
];

export default function FaqPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-14 sm:px-6 lg:px-8 animate-fade-up">
      <div className="text-center">
        <HelpCircle className="mx-auto h-8 w-8 text-indigo-600 dark:text-indigo-400" />
        <h1 className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
          Frequently Asked Questions
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Everything you need to know about courses, live classes, payments, and certificates.
        </p>
      </div>

      <div className="mt-10 space-y-3">
        {FAQS.map((item) => (
          <details
            key={item.q}
            className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <summary className="cursor-pointer list-none font-bold text-slate-900 dark:text-white">
              {item.q}
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{item.a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
