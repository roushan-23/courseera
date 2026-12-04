import { useEffect, useState } from 'react';
import { Award, BookOpen, CreditCard, IndianRupee, Plus, Trash2, Users } from 'lucide-react';
import { api, formatInr } from '../lib/api';

export default function AdminDashboard() {
  const [overview, setOverview] = useState(null);
  const [courses, setCourses] = useState([]);
  const [tab, setTab] = useState('courses');
  const [msg, setMsg] = useState('');
  const [priceEdits, setPriceEdits] = useState({});
  const [payFilter, setPayFilter] = useState({ search: '', status: 'all' });

  const [newCourse, setNewCourse] = useState({
    title: '',
    category: 'Programming Languages',
    level: 'Beginner',
    description: '',
    duration: '8 Weeks',
    price_inr: 3000,
    language_tag: '',
  });

  const [newInstructor, setNewInstructor] = useState({
    name: '',
    email: '',
    password: '',
    expertise: '',
  });

  const loadAll = () => {
    Promise.all([api('/admin/overview'), api('/courses')])
      .then(([ov, crs]) => {
        setOverview(ov);
        setCourses(crs.courses || []);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleUpdatePrice = async (courseId) => {
    const newPrice = Number(priceEdits[courseId]);
    if (Number.isNaN(newPrice)) return;
    try {
      await api(`/courses/${courseId}`, {
        method: 'PUT',
        body: { price_inr: newPrice },
      });
      setMsg('Course price updated in INR!');
      loadAll();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleCreateCourse = async (e) => {
    e.preventDefault();
    try {
      await api('/courses', { method: 'POST', body: newCourse });
      setMsg('New course created!');
      setNewCourse({
        title: '',
        category: 'Programming Languages',
        level: 'Beginner',
        description: '',
        duration: '8 Weeks',
        price_inr: 3000,
        language_tag: '',
      });
      loadAll();
    } catch (err) {
      setMsg(err.message);
    }
  };

  const handleDeleteCourse = async (id) => {
    await api(`/courses/${id}`, { method: 'DELETE' });
    setMsg('Course deleted.');
    loadAll();
  };

  const handleAddInstructor = async (e) => {
    e.preventDefault();
    await api('/admin/instructors', { method: 'POST', body: newInstructor });
    setMsg('Instructor added!');
    setNewInstructor({ name: '', email: '', password: '', expertise: '' });
    loadAll();
  };

  if (!overview) return <div className="py-20 text-center text-sm text-slate-500">Loading admin console...</div>;

  const { stats, instructors, students, payments, certificates } = overview;

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8 animate-fade-up">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
          Administrator Console
        </span>
        <h1 className="text-2xl font-extrabold sm:text-3xl">Platform Management</h1>
      </div>

      {/* KPIs */}
      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: 'Students', value: stats.totalStudents, icon: Users },
          { label: 'Instructors', value: stats.totalInstructors, icon: Users },
          { label: 'Courses', value: stats.totalCourses, icon: BookOpen },
          { label: 'Enrollments', value: stats.totalEnrollments, icon: BookOpen },
          { label: 'Revenue', value: formatInr(stats.totalRevenueInr), icon: IndianRupee },
          { label: 'Certificates', value: stats.totalCertificates, icon: Award },
        ].map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
              <div className="flex items-center justify-between text-xs text-slate-500">
                <span>{k.label}</span>
                <Icon className="h-4 w-4 text-indigo-500" />
              </div>
              <div className="mt-1.5 text-xl font-extrabold">{k.value}</div>
            </div>
          );
        })}
      </div>

      {msg && (
        <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
          {msg}
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {[
          { id: 'courses', label: 'Courses & INR Pricing' },
          { id: 'instructors', label: 'Instructors' },
          { id: 'students', label: 'Students & Performance' },
          { id: 'payments', label: 'Payments' },
          { id: 'certificates', label: 'Certificates' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-4 py-2 text-xs font-bold ${
              tab === t.id
                ? 'bg-indigo-600 text-white'
                : 'border border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'courses' && (
        <div className="grid gap-6 lg:grid-cols-3">
          <div className="space-y-3 lg:col-span-2">
            {courses.map((c) => (
              <div
                key={c.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  <div className="font-bold">{c.title}</div>
                  <div className="text-xs text-slate-500">
                    {c.level} • {c.duration} • Current: {formatInr(c.price_inr)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={2500}
                    max={5000}
                    defaultValue={c.price_inr}
                    onChange={(e) => setPriceEdits({ ...priceEdits, [c.id]: e.target.value })}
                    className="w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => handleUpdatePrice(c.id)}
                    className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Set ₹
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCourse(c.id)}
                    aria-label="Delete course"
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <form onSubmit={handleCreateCourse} className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="flex items-center gap-1.5 font-bold">
              <Plus className="h-4 w-4 text-indigo-500" /> Add New Course
            </h2>
            <input
              type="text"
              required
              placeholder="Course Title"
              value={newCourse.title}
              onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <input
              type="text"
              required
              placeholder="Language Tag (e.g. Go, Rust)"
              value={newCourse.language_tag}
              onChange={(e) => setNewCourse({ ...newCourse, language_tag: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <select
              value={newCourse.level}
              onChange={(e) => setNewCourse({ ...newCourse, level: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            >
              <option>Beginner</option>
              <option>Intermediate</option>
              <option>Advanced</option>
            </select>
            <input
              type="number"
              min={2500}
              max={5000}
              required
              placeholder="Price in INR (₹2,500 - ₹5,000)"
              value={newCourse.price_inr}
              onChange={(e) => setNewCourse({ ...newCourse, price_inr: Number(e.target.value) })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <textarea
              rows={3}
              required
              placeholder="Course description"
              value={newCourse.description}
              onChange={(e) => setNewCourse({ ...newCourse, description: e.target.value })}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <button type="submit" className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white">
              Create Course
            </button>
          </form>
        </div>
      )}

      {tab === 'instructors' && (
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="space-y-3">
            {instructors.map((inst) => (
              <div key={inst.id} className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-slate-900">
                <div className="font-bold">{inst.name}</div>
                <div className="text-xs text-slate-500">{inst.email} • {inst.expertise}</div>
              </div>
            ))}
          </div>
          <form onSubmit={handleAddInstructor} className="h-fit space-y-3 rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h2 className="font-bold">Add Instructor</h2>
            <input type="text" required placeholder="Full Name" value={newInstructor.name} onChange={(e) => setNewInstructor({ ...newInstructor, name: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <input type="email" required placeholder="Email" value={newInstructor.email} onChange={(e) => setNewInstructor({ ...newInstructor, email: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <input type="password" required placeholder="Password" value={newInstructor.password} onChange={(e) => setNewInstructor({ ...newInstructor, password: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <input type="text" placeholder="Expertise (e.g. Python, SQL)" value={newInstructor.expertise} onChange={(e) => setNewInstructor({ ...newInstructor, expertise: e.target.value })} className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800" />
            <button type="submit" className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-bold text-white">Add Instructor</button>
          </form>
        </div>
      )}

      {tab === 'students' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
              <tr>
                <th className="py-3">Name</th>
                <th className="py-3">Email</th>
                <th className="py-3">Enrolled</th>
                <th className="py-3">Avg Test Score</th>
                <th className="py-3">Certificates</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {students.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 font-semibold">{s.name}</td>
                  <td className="py-3 text-slate-500">{s.email}</td>
                  <td className="py-3">{s.enrolled_courses}</td>
                  <td className="py-3">{s.avg_test_score}%</td>
                  <td className="py-3">{s.certificates_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {tab === 'payments' && (
        <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="flex items-center gap-2 font-bold">
              <CreditCard className="h-5 w-5 text-indigo-500" /> All INR Transactions ({payments.length})
            </h2>
            <div className="flex flex-wrap gap-2 text-xs">
              <input
                type="search"
                placeholder="Search student or course..."
                value={payFilter.search}
                onChange={(e) => setPayFilter({ ...payFilter, search: e.target.value })}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 dark:border-slate-700 dark:bg-slate-800"
              />
              <select
                value={payFilter.status}
                onChange={(e) => setPayFilter({ ...payFilter, status: e.target.value })}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800"
              >
                <option value="all">All Statuses</option>
                <option value="paid">Paid</option>
                <option value="created">Pending</option>
                <option value="failed">Failed</option>
              </select>
            </div>
          </div>

          <div className="grid gap-3 text-xs sm:grid-cols-4">
            <div className="rounded-xl bg-emerald-50 p-3 dark:bg-emerald-950/40">
              <div className="text-slate-500">Successful</div>
              <div className="font-bold text-emerald-700 dark:text-emerald-300">
                {payments.filter((p) => p.status === 'paid').length}
              </div>
            </div>
            <div className="rounded-xl bg-amber-50 p-3 dark:bg-amber-950/40">
              <div className="text-slate-500">Pending</div>
              <div className="font-bold text-amber-700 dark:text-amber-300">
                {payments.filter((p) => p.status === 'created').length}
              </div>
            </div>
            <div className="rounded-xl bg-rose-50 p-3 dark:bg-rose-950/40">
              <div className="text-slate-500">Failed</div>
              <div className="font-bold text-rose-700 dark:text-rose-300">
                {payments.filter((p) => p.status === 'failed').length}
              </div>
            </div>
            <div className="rounded-xl bg-indigo-50 p-3 dark:bg-indigo-950/40">
              <div className="text-slate-500">Refund Requests</div>
              <div className="font-bold text-indigo-700 dark:text-indigo-300">
                {payments.filter((p) => p.refund_status === 'requested').length}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
                <tr>
                  <th className="py-3">Student</th>
                  <th className="py-3">Course</th>
                  <th className="py-3">Method</th>
                  <th className="py-3">Amount</th>
                  <th className="py-3">Status</th>
                  <th className="py-3">Refund</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {payments
                  .filter((p) => {
                    if (payFilter.status !== 'all' && p.status !== payFilter.status) return false;
                    if (payFilter.search.trim()) {
                      const q = payFilter.search.toLowerCase();
                      return (
                        p.student_name.toLowerCase().includes(q) ||
                        p.course_title.toLowerCase().includes(q)
                      );
                    }
                    return true;
                  })
                  .map((p) => (
                    <tr key={p.id}>
                      <td className="py-3 font-semibold">{p.student_name}</td>
                      <td className="py-3">{p.course_title}</td>
                      <td className="py-3">{p.payment_method}</td>
                      <td className="py-3 font-bold">{formatInr(p.amount_inr)}</td>
                      <td className="py-3 uppercase text-emerald-600">{p.status}</td>
                      <td className="py-3">
                        {p.refund_status === 'requested' ? (
                          <div className="flex gap-1.5">
                            <button
                              type="button"
                              onClick={async () => {
                                await api(`/payments/admin/${p.id}/refund`, {
                                  method: 'PATCH',
                                  body: { action: 'approve' },
                                });
                                setMsg('Refund approved & processed.');
                                loadAll();
                              }}
                              className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                await api(`/payments/admin/${p.id}/refund`, {
                                  method: 'PATCH',
                                  body: { action: 'reject' },
                                });
                                setMsg('Refund rejected.');
                                loadAll();
                              }}
                              className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs uppercase text-slate-500">{p.refund_status || 'none'}</span>
                        )}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'certificates' && (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
          <table className="w-full text-left text-xs sm:text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500 dark:border-slate-800">
              <tr>
                <th className="py-3">Certificate ID</th>
                <th className="py-3">Student</th>
                <th className="py-3">Course</th>
                <th className="py-3">Completion Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {certificates.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 font-mono font-bold text-indigo-600">{c.certificate_uid}</td>
                  <td className="py-3">{c.student_name}</td>
                  <td className="py-3">{c.course_title}</td>
                  <td className="py-3">{c.completion_date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
