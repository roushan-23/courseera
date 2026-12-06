import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, Heart, Star, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { api, formatInr, getCourseImage } from '../lib/api';

export default function CourseCard({
  course,
  isEnrolled = false,
  isWishlisted: initialWishlisted = false,
  onToggleWishlist,
}) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [wishlisted, setWishlisted] = useState(initialWishlisted);
  const [toggling, setToggling] = useState(false);

  useEffect(() => {
    setWishlisted(initialWishlisted);
  }, [initialWishlisted]);

  async function handleWishlist(e) {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      navigate(`/login?redirect=${encodeURIComponent('/courses')}`);
      return;
    }
    if (toggling) return;
    setToggling(true);
    try {
      const res = await api(`/courses/${course.id}/wishlist`, { method: 'POST' });
      setWishlisted(res.wishlisted);
      onToggleWishlist?.(course.id, res.wishlisted);
    } catch {
      // ignore transient errors
    } finally {
      setToggling(false);
    }
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:shadow-lg dark:border-slate-800 dark:bg-slate-900">
      <div className="relative h-40 overflow-hidden bg-slate-900 text-white">
        <img
          src={getCourseImage(course.category)}
          alt={course.title}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/35 to-transparent" />
        <div className="absolute inset-x-0 top-0 flex items-center justify-between p-4">
          <span className="rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur-sm">
            {course.language_tag}
          </span>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-slate-950/55 px-2.5 py-1 text-xs font-medium backdrop-blur-sm">
              {course.level}
            </span>
            {!isEnrolled && (
              <button
                type="button"
                onClick={handleWishlist}
                disabled={toggling}
                aria-label={wishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
                title={wishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}
                className={`rounded-full p-1.5 backdrop-blur-sm transition ${
                  wishlisted
                    ? 'bg-rose-500 text-white shadow-sm'
                    : 'bg-slate-950/55 text-white/90 hover:bg-rose-500 hover:text-white'
                }`}
              >
                <Heart className={`h-3.5 w-3.5 ${wishlisted ? 'fill-current' : ''}`} />
              </button>
            )}
          </div>
        </div>
        <h3 className="absolute inset-x-0 bottom-0 line-clamp-2 p-4 text-lg font-bold leading-snug">
          {course.title}
        </h3>
      </div>

      <div className="flex flex-1 flex-col p-5">
        <p className="line-clamp-2 text-sm text-slate-600 dark:text-slate-400">
          {course.description}
        </p>

        <div className="mt-4 space-y-2 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              <User className="h-3.5 w-3.5 text-indigo-500" />
              <span>{course.instructor_name || 'Courseera Faculty'}</span>
            </span>
            <span className="inline-flex items-center gap-1 font-bold text-amber-500">
              <Star className="h-3.5 w-3.5 fill-amber-400" />
              {Number(course.rating_avg || 4.8).toFixed(1)}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="h-3.5 w-3.5 text-indigo-500" />
            <span>{course.duration} • Recorded + Live</span>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 text-indigo-500" />
            <span className="truncate">{course.live_schedule}</span>
          </div>
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-600 dark:text-slate-300">
            <span>Last Enroll: {course.last_enroll_date || '7 Dec 2026'}</span>
            <span>Starts: {course.start_date || '21 Dec 2026'}</span>
          </div>
        </div>

        <div className="mt-auto flex items-center justify-between border-t border-slate-100 pt-4 dark:border-slate-800">
          <div>
            <div className="flex items-baseline gap-2">
              <span className="text-xl font-extrabold text-slate-900 dark:text-white">
                {formatInr(course.price_inr)}
              </span>
              {course.original_price_inr > course.price_inr && (
                <span className="text-xs text-slate-400 line-through">
                  {formatInr(course.original_price_inr)}
                </span>
              )}
            </div>
            {course.discount_percent > 0 && (
              <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                Save {course.discount_percent}%
              </span>
            )}
          </div>

          {isEnrolled ? (
            <Link
              to={`/learn/${course.slug}`}
              className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Open Player
            </Link>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to={`/courses/${course.slug}`}
                className="rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                View Details
              </Link>
              <Link
                to={`/checkout/${course.slug}`}
                className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-indigo-500"
              >
                Enroll Now
              </Link>
            </div>
          )}
        </div>
      </div>
    </article>
  );
}
