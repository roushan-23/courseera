import { ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function PrivacyPolicyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-14 sm:px-6 lg:px-8 animate-fade-up">
      <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400">
        <ShieldCheck className="h-6 w-6" />
        <span className="text-xs font-bold uppercase tracking-wider">Legal &amp; Security</span>
      </div>
      <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
        Terms &amp; Conditions and Privacy Policy
      </h1>
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
        <p>
          <strong>1. Account Security:</strong> Passwords are never stored in plain text and are hashed with bcrypt. Role-based access control ensures only authorized administrators can create or approve instructor and admin accounts.
        </p>
        <p>
          <strong>2. Student Information:</strong> Your name, email address, and +91 mobile number are used solely for course enrollment, live class notifications, Razorpay payment receipts, and certificate issuance.
        </p>
        <p>
          <strong>3. Payments &amp; Certificates:</strong> All course fees (₹2,500 to ₹5,000) are processed securely via Razorpay. Certificates are issued only after verifying course completion criteria.
        </p>
      </div>
      <Link to="/register" className="inline-block text-sm font-semibold text-indigo-600 hover:underline">
        ← Back to Create Account
      </Link>
    </div>
  );
}
