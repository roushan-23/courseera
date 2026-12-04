import { useEffect, useState } from 'react';
import { Award, CheckCircle2, Download, Search, ShieldCheck, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

export default function CertificatesPage() {
  const { user } = useAuth();
  const [verifyId, setVerifyId] = useState('CC-2026-PY-1001');
  const [verifyResult, setVerifyResult] = useState(null);
  const [verifyError, setVerifyError] = useState('');
  const [myCerts, setMyCerts] = useState([]);
  const [eligibility, setEligibility] = useState([]);
  const [claimMsg, setClaimMsg] = useState('');

  const loadMyCerts = () => {
    if (!user) return;
    api('/certificates/my')
      .then((d) => {
        setMyCerts(d.certificates || []);
        setEligibility(d.eligibility || []);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadMyCerts();
  }, [user]);

  const handleVerify = async (e) => {
    e.preventDefault();
    setVerifyError('');
    setVerifyResult(null);
    if (!verifyId.trim()) return;
    try {
      const res = await api(`/certificates/verify/${encodeURIComponent(verifyId.trim())}`);
      setVerifyResult(res.certificate);
    } catch (err) {
      setVerifyError(err.message);
    }
  };

  const handleClaim = async (courseId) => {
    setClaimMsg('');
    try {
      const res = await api('/certificates/claim', {
        method: 'POST',
        body: { courseId },
      });
      setClaimMsg(`Certificate issued: ${res.certificate.certificate_uid}`);
      loadMyCerts();
    } catch (err) {
      setClaimMsg(err.message);
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-12 px-4 py-12 sm:px-6 lg:px-8 animate-fade-up">
      {/* Public Verification */}
      <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mx-auto max-w-2xl text-center">
          <ShieldCheck className="mx-auto h-9 w-9 text-indigo-600 dark:text-indigo-400" />
          <h1 className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            Certificate Verification Portal
          </h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
            Employers and institutions can verify any Courseera certificate ID below.
          </p>

          <form onSubmit={handleVerify} className="mt-6 flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={verifyId}
                onChange={(e) => setVerifyId(e.target.value)}
                placeholder="Enter Certificate ID (e.g. CC-2026-PY-1001)"
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-3 pl-10 pr-4 font-mono text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
              />
            </div>
            <button
              type="submit"
              className="rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white hover:bg-indigo-500"
            >
              Verify ID
            </button>
          </form>

          {verifyError && (
            <div className="mt-5 flex items-center justify-center gap-2 rounded-xl bg-rose-50 p-4 text-sm font-medium text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
              <XCircle className="h-5 w-5" />
              <span>{verifyError}</span>
            </div>
          )}

          {verifyResult && (
            <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-6 text-left dark:border-emerald-800 dark:bg-emerald-950/40">
              <div className="flex items-center gap-2 text-sm font-bold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-5 w-5" /> Authentic Verified Certificate
              </div>
              <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <span className="text-xs text-slate-500">Student Name</span>
                  <div className="font-bold">{verifyResult.student_name}</div>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Certificate ID</span>
                  <div className="font-mono font-bold">{verifyResult.certificate_uid}</div>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Course Completed</span>
                  <div className="font-bold">{verifyResult.course_title}</div>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Completion Date</span>
                  <div className="font-semibold">{verifyResult.completion_date}</div>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Authorized Instructor</span>
                  <div className="font-semibold">{verifyResult.instructor_name}</div>
                </div>
                <div>
                  <span className="text-xs text-slate-500">Platform</span>
                  <div className="font-semibold">{verifyResult.platform}</div>
                </div>
              </div>
              <div className="mt-4">
                <a
                  href={`/api/certificates/${encodeURIComponent(verifyResult.certificate_uid)}/pdf`}
                  className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-500"
                >
                  <Download className="h-4 w-4" /> Download Official PDF
                </a>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* Student Earned Certificates & Eligibility */}
      {user && (
        <section className="space-y-6">
          <h2 className="text-2xl font-bold">My Certificates & Completion Status</h2>
          {claimMsg && (
            <div className="rounded-xl bg-indigo-50 px-4 py-3 text-sm font-medium text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
              {claimMsg}
            </div>
          )}

          <div className="grid gap-6 md:grid-cols-2">
            {myCerts.map((c) => (
              <div
                key={c.id}
                className="flex flex-col justify-between rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-50 to-white p-6 shadow-sm dark:border-indigo-900 dark:from-indigo-950/40 dark:to-slate-900"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 dark:text-indigo-400">
                      <Award className="h-4 w-4" /> {c.certificate_uid}
                    </span>
                    <span className="text-xs text-slate-500">{c.completion_date}</span>
                  </div>
                  <h3 className="mt-2 text-lg font-extrabold">{c.course_title}</h3>
                  <p className="mt-1 text-xs text-slate-500">Instructor: {c.instructor_name}</p>
                </div>
                <div className="mt-5">
                  <a
                    href={`/api/certificates/${encodeURIComponent(c.certificate_uid)}/pdf`}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-500"
                  >
                    <Download className="h-4 w-4" /> Download PDF Certificate
                  </a>
                </div>
              </div>
            ))}
          </div>

          {eligibility.length > 0 && (
            <div className="rounded-2xl border border-slate-200 bg-white p-6 dark:border-slate-800 dark:bg-slate-900">
              <h3 className="font-bold">Course Completion Criteria</h3>
              <div className="mt-4 space-y-3">
                {eligibility.map((el) => {
                  const alreadyIssued = myCerts.some((c) => c.course_id === el.courseId);
                  return (
                    <div
                      key={el.courseId}
                      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-100 p-4 text-sm dark:border-slate-800"
                    >
                      <div>
                        <div className="font-semibold">{el.courseTitle}</div>
                        <div className="mt-1 text-xs text-slate-500">
                          Lessons: {el.checks?.lessonsProgress}%/{el.checks?.requiredLessons}% • Tests Passed:{' '}
                          {el.checks?.passedTests}/{el.checks?.requiredTests} • Graded Assignments:{' '}
                          {el.checks?.gradedAssignments}/{el.checks?.requiredAssignments}
                        </div>
                      </div>
                      {alreadyIssued ? (
                        <span className="rounded-lg bg-emerald-100 px-3 py-1.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          Issued
                        </span>
                      ) : el.eligible ? (
                        <button
                          type="button"
                          onClick={() => handleClaim(el.courseId)}
                          className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500"
                        >
                          Claim Certificate
                        </button>
                      ) : (
                        <span className="text-xs font-medium text-amber-600 dark:text-amber-400">
                          {el.reason}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
