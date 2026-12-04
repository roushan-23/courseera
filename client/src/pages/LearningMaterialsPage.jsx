import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Download, Eye, FileCode2, FileText, FolderArchive } from 'lucide-react';
import { api } from '../lib/api';

export default function LearningMaterialsPage() {
  const [materials, setMaterials] = useState([]);
  const [courseFilter, setCourseFilter] = useState('All');
  const [previewItem, setPreviewItem] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api('/materials')
      .then((d) => setMaterials(d.materials || []))
      .finally(() => setLoading(false));
  }, []);

  const courses = useMemo(() => {
    const map = new Map();
    for (const m of materials) {
      map.set(m.course_title, m.course_title);
    }
    return ['All', ...map.keys()];
  }, [materials]);

  const grouped = useMemo(() => {
    const filtered =
      courseFilter === 'All'
        ? materials
        : materials.filter((m) => m.course_title === courseFilter);

    const byCourse = {};
    for (const m of filtered) {
      if (!byCourse[m.course_title]) byCourse[m.course_title] = {};
      if (!byCourse[m.course_title][m.module_name]) byCourse[m.course_title][m.module_name] = [];
      byCourse[m.course_title][m.module_name].push(m);
    }
    return byCourse;
  }, [materials, courseFilter]);

  const token = localStorage.getItem('cc_token') || '';

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-10 sm:px-6 lg:px-8 animate-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">
            Course Learning Materials
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Download PDF notes, PPT presentations, source code, cheat sheets, and practice exercises organized by module.
          </p>
        </div>
        <select
          value={courseFilter}
          onChange={(e) => setCourseFilter(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-900"
        >
          {courses.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading learning materials...</div>
      ) : materials.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 p-12 text-center dark:border-slate-700">
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Enroll in a course to unlock its PDF notes, source code, and study guides.
          </p>
          <Link to="/courses" className="mt-4 inline-block rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white">
            Explore Courses
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {Object.entries(grouped).map(([courseTitle, modules]) => (
            <section
              key={courseTitle}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <h2 className="text-xl font-extrabold text-indigo-600 dark:text-indigo-400">
                {courseTitle}
              </h2>

              <div className="mt-5 space-y-5">
                {Object.entries(modules).map(([modName, items]) => (
                  <div key={modName} className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white">{modName}</h3>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                        >
                          <div className="flex items-start gap-2.5">
                            {item.material_type === 'Code' ? (
                              <FileCode2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                            ) : item.material_type === 'ZIP' ? (
                              <FolderArchive className="mt-0.5 h-4 w-4 shrink-0 text-amber-500" />
                            ) : (
                              <FileText className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
                            )}
                            <div>
                              <div className="font-bold text-slate-900 dark:text-white">{item.title}</div>
                              <div className="mt-0.5 text-[11px] text-slate-500">{item.material_type}</div>
                            </div>
                          </div>

                          <div className="mt-3 flex gap-2">
                            <button
                              type="button"
                              onClick={() => setPreviewItem(item)}
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-200 py-1.5 font-semibold hover:bg-slate-50 dark:border-slate-700"
                            >
                              <Eye className="h-3.5 w-3.5" /> Preview
                            </button>
                            <a
                              href={`/api/materials/${item.id}/download?token=${encodeURIComponent(token)}`}
                              className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg bg-indigo-600 py-1.5 font-semibold text-white hover:bg-indigo-500"
                            >
                              <Download className="h-3.5 w-3.5" /> Download
                            </a>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {previewItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-indigo-600">{previewItem.module_name}</span>
                <h3 className="text-lg font-extrabold">{previewItem.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewItem(null)}
                className="rounded-lg px-2.5 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100"
              >
                Close
              </button>
            </div>
            <pre className="mt-4 max-h-64 overflow-auto whitespace-pre-wrap rounded-xl bg-slate-950 p-4 font-mono text-xs text-emerald-300">
              {previewItem.content_preview || 'No preview text available. Click Download to view the full file.'}
            </pre>
            <div className="mt-4 flex justify-end">
              <a
                href={`/api/materials/${previewItem.id}/download?token=${encodeURIComponent(token)}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
              >
                <Download className="h-4 w-4" /> Download File
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
