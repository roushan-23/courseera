import { useEffect, useState } from 'react';
import { Filter, Search } from 'lucide-react';
import CourseCard from '../components/CourseCard';
import { api } from '../lib/api';

const LEVELS = ['All', 'Beginner', 'Intermediate', 'Advanced'];
const CATEGORIES = [
  'All',
  'Programming Languages',
  'Frontend Development',
  'Backend Development',
  'Database Management',
  'Full Stack Development',
  'Data Science and Artificial Intelligence',
  'Development Tools and Other Skills',
];
const SORTS = [
  { id: 'popular', label: 'Sort: Popularity' },
  { id: 'rating', label: 'Sort: Highest Rated' },
  { id: 'price_asc', label: 'Price: Low to High' },
  { id: 'price_desc', label: 'Price: High to Low' },
  { id: 'newest', label: 'Sort: Recently Added' },
];

export default function CoursesPage() {
  const [courses, setCourses] = useState([]);
  const [enrolledIds, setEnrolledIds] = useState([]);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState('All');
  const [category, setCategory] = useState('All');
  const [sort, setSort] = useState('popular');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (level !== 'All') params.set('level', level);
    if (category !== 'All') params.set('category', category);
    if (sort) params.set('sort', sort);

    api(`/courses?${params.toString()}`)
      .then((d) => {
        setCourses(d.courses || []);
        setEnrolledIds(d.enrolledCourseIds || []);
        setWishlistIds(d.wishlistCourseIds || []);
      })
      .finally(() => setLoading(false));
  }, [search, level, category, sort]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 animate-fade-up">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-slate-900 dark:text-white">Explore Programming Courses</h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
          Choose from 11 structured courses in Python, Java, C, C++, JavaScript, React.js, Node.js, SQL, and Full Stack Development.
        </p>
      </div>

      {/* Search, Filters & Sorting */}
      <div className="mb-8 grid gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 md:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Python, React, instructor..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
          />
        </div>

        <div className="flex items-center gap-2">
          <Filter className="h-4 w-4 shrink-0 text-slate-400" />
          <select
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            aria-label="Filter by level"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
          >
            {LEVELS.map((lv) => (
              <option key={lv} value={lv}>
                Level: {lv}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            aria-label="Filter by category"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                Category: {cat}
              </option>
            ))}
          </select>
        </div>

        <div>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort courses"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm outline-none focus:border-indigo-500 dark:border-slate-700 dark:bg-slate-800"
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-slate-500">Loading courses...</div>
      ) : courses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 py-16 text-center dark:border-slate-700">
          <p className="text-sm font-medium text-slate-600 dark:text-slate-400">
            No courses matched your search or filter criteria.
          </p>
        </div>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {courses.map((c) => (
            <CourseCard
              key={c.id}
              course={c}
              isEnrolled={enrolledIds.includes(c.id)}
              isWishlisted={wishlistIds.includes(c.id)}
              onToggleWishlist={(courseId, wishlisted) => {
                setWishlistIds((prev) =>
                  wishlisted ? [...new Set([...prev, courseId])] : prev.filter((id) => id !== courseId)
                );
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}
