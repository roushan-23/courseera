import { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Award,
  BookOpen,
  ClipboardCheck,
  Code2,
  FileCode2,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquare,
  Settings,
  User,
  Video,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const SIDEBAR_ITEMS = [
  { label: 'Dashboard', to: '/student/dashboard', icon: LayoutDashboard },
  { label: 'My Courses', to: '/student/my-courses', icon: BookOpen },
  { label: 'Live Classes', to: '/student/live-classes', icon: Video },
  { label: 'Learning Materials', to: '/student/materials', icon: FileText },
  { label: 'Assignments', to: '/student/assignments', icon: FileCode2 },
  { label: 'Weekly Tests', to: '/student/tests', icon: ClipboardCheck },
  { label: 'Coding Challenges', to: '/challenges', icon: Code2 },
  { label: 'Community', to: '/community', icon: MessageSquare },
  { label: 'Achievements', to: '/student/achievements', icon: Award },
  { label: 'Profile', to: '/student/profile', icon: User },
  { label: 'Settings', to: '/student/settings', icon: Settings },
];

export default function StudentLayout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [drawerOpen, setDrawerOpen] = useState(false);

  const linkClass = ({ isActive }) =>
    `flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition ${
      isActive
        ? 'bg-indigo-600 text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
    }`;

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="mb-4 rounded-xl bg-indigo-50 p-3 dark:bg-indigo-950/40">
          <div className="text-[11px] font-bold uppercase text-indigo-600 dark:text-indigo-400">
            Student Portal
          </div>
          <div className="mt-0.5 truncate text-sm font-extrabold text-slate-900 dark:text-white">
            {user?.name}
          </div>
        </div>
        <nav className="space-y-1">
          {SIDEBAR_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setDrawerOpen(false)}
                className={linkClass}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={() => {
          logout();
          navigate('/');
        }}
        className="mt-6 flex w-full items-center gap-2.5 rounded-xl border border-rose-200 px-3.5 py-2.5 text-xs font-bold text-rose-600 hover:bg-rose-50 dark:border-rose-900 dark:text-rose-400 dark:hover:bg-rose-950/40"
      >
        <LogOut className="h-4 w-4" /> Logout
      </button>
    </div>
  );

  return (
    <div className="mx-auto flex max-w-7xl flex-col lg:flex-row">
      {/* Mobile Sidebar Toggle */}
      <div className="flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 dark:border-slate-800 dark:bg-slate-900 lg:hidden">
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600">
          Student Menu
        </span>
        <button
          type="button"
          onClick={() => setDrawerOpen((v) => !v)}
          className="rounded-lg border border-slate-200 p-1.5 dark:border-slate-700"
        >
          {drawerOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {drawerOpen && (
        <div className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900 lg:hidden">
          {SidebarContent}
        </div>
      )}

      {/* Desktop Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900/60 lg:block">
        {SidebarContent}
      </aside>

      {/* Page Content */}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
