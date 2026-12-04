import { Link } from 'react-router-dom';
import { Code2, Mail, MapPin, Phone } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Link to="/" className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
                <Code2 className="h-4 w-4" />
              </span>
              <span>Courseera</span>
            </Link>
            <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">
              Affordable, structured programming education in Indian Rupees (₹) with live classes, weekly assessments, and verified certificates.
            </p>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              Platform
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/courses" className="hover:text-indigo-600">Explore Courses</Link></li>
              <li><Link to="/live-classes" className="hover:text-indigo-600">Live Classes</Link></li>
              <li><Link to="/tests" className="hover:text-indigo-600">Weekly Tests</Link></li>
              <li><Link to="/assignments" className="hover:text-indigo-600">Assignments</Link></li>
              <li><Link to="/certificates" className="hover:text-indigo-600">Verify Certificate</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              Portals & Info
            </h3>
            <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-400">
              <li><Link to="/login" className="hover:text-indigo-600">Student Login</Link></li>
              <li><Link to="/instructor-login" className="hover:text-indigo-600">Instructor Login</Link></li>
              <li><Link to="/admin-login" className="hover:text-indigo-600">Admin Login</Link></li>
              <li><Link to="/pricing" className="hover:text-indigo-600">Pricing (INR ₹)</Link></li>
              <li><Link to="/faq" className="hover:text-indigo-600">FAQ</Link></li>
            </ul>
          </div>

          <div>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-900 dark:text-white">
              Contact Us
            </h3>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600 dark:text-slate-400">
              <li className="flex items-center gap-2"><Mail className="h-4 w-4 text-indigo-500" /> support@codecraft.in</li>
              <li className="flex items-center gap-2"><Phone className="h-4 w-4 text-indigo-500" /> +91 80 4123 9876</li>
              <li className="flex items-center gap-2"><MapPin className="h-4 w-4 text-indigo-500" /> Bengaluru, Karnataka, India</li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-6 text-xs text-slate-500 dark:border-slate-800 sm:flex-row">
          <p>© {new Date().getFullYear()} Courseera. All rights reserved.</p>
          <div className="flex gap-4">
            <Link to="/about" className="hover:text-indigo-600">About Us</Link>
            <Link to="/contact" className="hover:text-indigo-600">Support</Link>
            <Link to="/faq" className="hover:text-indigo-600">Help Center</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
