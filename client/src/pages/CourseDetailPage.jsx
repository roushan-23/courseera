import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Heart,
  PlayCircle,
  User,
  Video,
} from 'lucide-react';
import CheckoutModal from '../components/CheckoutModal';
import { useAuth } from '../context/AuthContext';
import { api, formatInr } from '../lib/api';

export default function CourseDetailPage() {
  const { idOrSlug } = useParams();
  const [searchParams] = useSearchParams();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [activeVideo, setActiveVideo] = useState(null);
  const [message, setMessage] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');

  const loadCourse = () => {
    setLoading(true);
    api(`/courses/${idOrSlug}`)
      .then((res) => {
        setData(res);
        if (res.course?.recorded_lessons?.length > 0) {
          setActiveVideo(res.course.recorded_lessons[0]);
        }
      })
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadCourse();
  }, [idOrSlug]);

  useEffect(() => {
    if (searchParams.get('buy') === '1' && data?.course && !data?.enrollment && user) {
      setCheckoutOpen(true);
    }
  }, [searchParams, data, user]);

  const handleMarkLessonComplete = async (lessonId) => {
    try {
      const res = await api(`/courses/${data.course.id}/lessons/${lessonId}/complete`, {
        method: 'POST',
      });
      setData((prev) => ({
        ...prev,
        enrollment: {
          ...prev.enrollment,
          completed_lessons: res.completed_lessons,
          progress_percent: res.progress_percent,
        },
      }));
      setMessage(`Lesson marked complete! Progress: ${res.progress_percent}%`);
    } catch (err) {
      setMessage(err.message);
    }
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    try {
      const res = await api(`/courses/${data.course.id}/reviews`, {
        method: 'POST',
        body: { rating: reviewRating, comment: reviewComment },
      });
      setData((prev) => ({
        ...prev,
        reviews: res.reviews,
        course: { ...prev.course, rating_avg: res.rating_avg, review_count: res.review_count },
      }));
      setReviewComment('');
      setMessage('Thank you! Your course review has been saved.');
    } catch (err) {
      setMessage(err.message);
    }
  };

  if (loading) {
    return <div className="py-20 text-center text-sm text-slate-500">Loading course details...</div>;
  }

  if (!data?.course) {
    return (
      <div className="py-20 text-center">
        <h1 className="text-xl font-bold">Course not found</h1>
        <Link to="/courses" className="mt-3 inline-block text-sm text-indigo-600">
          Back to courses
        </Link>
      </div>
    );
  }

  const { course, enrollment, liveClasses, tests, assignments } = data;
  const completedLessons = enrollment?.completed_lessons || [];

  return (
    <div className="animate-fade-up">
      {/* Header Banner */}
      <div className={`bg-gradient-to-br ${course.thumbnail_gradient} py-12 text-white`}>
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-8 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                <span className="rounded-full bg-white/20 px-3 py-1">{course.category}</span>
                <span className="rounded-full bg-slate-950/35 px-3 py-1">{course.level}</span>
                <span className="rounded-full bg-slate-950/35 px-3 py-1">{course.duration}</span>
              </div>
              <h1 className="mt-4 text-3xl font-extrabold sm:text-4xl">{course.title}</h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/90 sm:text-base">
                {course.description}
              </p>
              <div className="mt-5 flex flex-wrap gap-5 text-xs text-white/90">
                <span className="flex items-center gap-1.5">
                  <User className="h-4 w-4" /> Instructor: {course.instructor_name || 'Courseera Faculty'}
                </span>
                <span className="flex items-center gap-1.5">
                  <Calendar className="h-4 w-4" /> {course.live_schedule}
                </span>
                <span className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-0.5 font-semibold">
                  Last Enroll: {course.last_enroll_date || '7 Dec 2026'}
                </span>
                <span className="flex items-center gap-1.5 rounded-full bg-emerald-500/30 px-3 py-0.5 font-semibold">
                  Starts: {course.start_date || '21 Dec 2026'}
                </span>
              </div>
              {!enrollment && (
                <div className="mt-6">
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        navigate(`/login?redirect=${encodeURIComponent(`/checkout/${course.slug}`)}`);
                        return;
                      }
                      navigate(`/checkout/${course.slug}`);
                    }}
                    className="rounded-xl bg-white px-6 py-3 text-sm font-extrabold text-indigo-700 shadow-md transition hover:bg-indigo-50"
                  >
                    Enroll Now — {formatInr(course.price_inr)}
                  </button>
                </div>
              )}
            </div>

            {/* Pricing / Enrollment Card */}
            <div className="rounded-2xl bg-white p-6 text-slate-900 shadow-xl dark:bg-slate-900 dark:text-slate-100">
              <div className="flex items-baseline gap-2.5">
                <span className="text-3xl font-extrabold">{formatInr(course.price_inr)}</span>
                {course.original_price_inr > course.price_inr && (
                  <span className="text-sm text-slate-400 line-through">
                    {formatInr(course.original_price_inr)}
                  </span>
                )}
                {course.discount_percent > 0 && (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                    {course.discount_percent}% OFF
                  </span>
                )}
              </div>

              {enrollment ? (
                <div className="mt-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="inline-flex items-center gap-1 text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Purchased &amp; Enrolled
                    </span>
                    <span>{enrollment.progress_percent}% Completed</span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className="h-full bg-emerald-500 transition-all"
                      style={{ width: `${enrollment.progress_percent}%` }}
                    />
                  </div>
                  <Link
                    to={`/learn/${course.slug}`}
                    className="block w-full rounded-xl bg-indigo-600 py-2.5 text-center text-sm font-bold text-white hover:bg-indigo-500"
                  >
                    Go to Course
                  </Link>
                </div>
              ) : (
                <div className="mt-4 space-y-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      if (!user) {
                        navigate(`/login?redirect=${encodeURIComponent(`/checkout/${course.slug}`)}`);
                        return;
                      }
                      navigate(`/checkout/${course.slug}`);
                    }}
                    className="w-full rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 py-3 text-sm font-bold text-white shadow-md hover:from-indigo-500 hover:to-violet-500"
                  >
                    Enroll &amp; Buy Course — {formatInr(course.price_inr)}
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (!user) {
                        navigate(`/login?redirect=${encodeURIComponent(`/courses/${course.slug}`)}`);
                        return;
                      }
                      const res = await api(`/courses/${course.id}/wishlist`, { method: 'POST' });
                      setData((prev) => (prev ? { ...prev, isWishlisted: res.wishlisted } : prev));
                      setMessage(res.wishlisted ? 'Saved to your wishlist!' : 'Removed from wishlist.');
                    }}
                    className={`flex w-full items-center justify-center gap-2 rounded-xl border py-2.5 text-xs font-bold transition ${
                      data.isWishlisted
                        ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-400'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Heart className={`h-4 w-4 ${data.isWishlisted ? 'fill-current' : ''}`} />
                    {data.isWishlisted ? 'Saved in Wishlist' : 'Save to Wishlist'}
                  </button>
                  <p className="text-center text-[11px] text-slate-500 dark:text-slate-400">
                    Pay via UPI, Debit/Credit Card, or Net Banking (Razorpay)
                  </p>
                </div>
              )}

              <ul className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-600 dark:border-slate-800 dark:text-slate-400">
                <li className="flex items-center gap-2"><Video className="h-3.5 w-3.5 text-indigo-500" /> Weekly live instructor-led & doubt-clearing classes</li>
                <li className="flex items-center gap-2"><PlayCircle className="h-3.5 w-3.5 text-indigo-500" /> {course.recorded_lessons.length} recorded sessions & full syllabus</li>
                <li className="flex items-center gap-2"><BookOpen className="h-3.5 w-3.5 text-indigo-500" /> Weekly tests, coding exercises & mini-projects</li>
                <li className="flex items-center gap-2"><Award className="h-3.5 w-3.5 text-indigo-500" /> Final exam & downloadable PDF certificate</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto max-w-7xl space-y-10 px-4 py-12 sm:px-6 lg:px-8">
        {message && (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">
            {message}
          </div>
        )}

        {/* Recorded Lessons & 5-Min Demo Preview */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">
              {enrollment || user?.role === 'admin' || user?.role === 'instructor'
                ? 'Course Video Lessons'
                : '5-Minute Free Demo Preview'}
            </h2>
            {!enrollment && user?.role !== 'admin' && user?.role !== 'instructor' && (
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                Full lectures &amp; live classes unlock after purchase
              </span>
            )}
          </div>
          <div className="mt-4 grid gap-6 lg:grid-cols-3">
            <div className="lg:col-span-2">
              {activeVideo ? (
                !activeVideo.locked ? (
                  <div className="overflow-hidden rounded-xl bg-black">
                    {activeVideo.youtube_video_id ? (
                      <iframe
                        key={activeVideo.youtube_video_id}
                        title={activeVideo.title}
                        src={`https://www.youtube.com/embed/${activeVideo.youtube_video_id}?rel=0&modestbranding=1${
                          activeVideo.is_demo_preview ? '&start=0&end=300' : ''
                        }`}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                        allowFullScreen
                        className="aspect-video w-full border-0"
                      />
                    ) : (
                      <video
                        key={activeVideo.videoUrl}
                        controls
                        className="aspect-video w-full"
                        src={activeVideo.videoUrl}
                      />
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-900 px-4 py-3 text-white">
                      <span className="text-sm font-semibold">
                        {activeVideo.title}
                        {activeVideo.is_demo_preview && (
                          <span className="ml-2 rounded-full bg-amber-500/25 px-2 py-0.5 text-[11px] font-bold text-amber-300">
                            5-Min Demo
                          </span>
                        )}
                      </span>
                      {enrollment && !completedLessons.includes(activeVideo.id) ? (
                        <button
                          type="button"
                          onClick={() => handleMarkLessonComplete(activeVideo.id)}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold hover:bg-emerald-500"
                        >
                          Mark Complete
                        </button>
                      ) : !enrollment && (
                        <button
                          type="button"
                          onClick={() => {
                            if (!user) {
                              navigate(`/login?redirect=${encodeURIComponent(`/checkout/${course.slug}`)}`);
                              return;
                            }
                            navigate(`/checkout/${course.slug}`);
                          }}
                          className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-500"
                        >
                          Unlock Full Course ({formatInr(course.price_inr)})
                        </button>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="flex aspect-video flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center dark:border-slate-700 dark:bg-slate-800/50">
                    <PlayCircle className="h-10 w-10 text-indigo-500" />
                    <p className="mt-2 text-sm font-semibold">Full Lesson Locked</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Purchase this course for {formatInr(course.price_inr)} to unlock all full-length videos and live classes.
                    </p>
                  </div>
                )
              ) : (
                <p className="text-sm text-slate-500">No recorded lessons uploaded yet.</p>
              )}
            </div>

            <div className="space-y-2">
              {course.recorded_lessons.map((les) => {
                const done = completedLessons.includes(les.id);
                const selected = activeVideo?.id === les.id;
                return (
                  <button
                    key={les.id}
                    type="button"
                    onClick={() => setActiveVideo(les)}
                    className={`flex w-full items-center justify-between rounded-xl border p-3 text-left text-xs transition ${
                      selected
                        ? 'border-indigo-600 bg-indigo-50 dark:border-indigo-500 dark:bg-indigo-950/50'
                        : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="pr-2">
                      <div className="font-semibold">{les.title}</div>
                      <div className="mt-0.5 text-slate-500">{les.duration}</div>
                    </div>
                    {done ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
                    ) : (
                      <PlayCircle className="h-4 w-4 shrink-0 text-slate-400" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Syllabus & Weekly Schedule */}
        <div className="grid gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
            <h2 className="text-xl font-bold">Complete Syllabus</h2>
            <div className="mt-4 space-y-4">
              {course.syllabus.map((mod) => (
                <div key={mod.module} className="rounded-xl bg-slate-50 p-4 dark:bg-slate-800/50">
                  <h3 className="text-sm font-bold text-indigo-600 dark:text-indigo-400">{mod.module}</h3>
                  <ul className="mt-2 space-y-1 text-xs text-slate-600 dark:text-slate-300">
                    {mod.topics.map((t) => (
                      <li key={t} className="flex items-center gap-2">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" /> {t}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-6">
            {course.learning_objectives?.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
                <h2 className="text-xl font-bold">What You&apos;ll Learn</h2>
                <ul className="mt-3 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                  {course.learning_objectives.map((obj) => (
                    <li key={obj} className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-xl font-bold">Weekly Learning Schedule</h2>
              <div className="mt-4 space-y-3">
                {course.weekly_schedule.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between rounded-xl border border-slate-100 p-3 text-sm dark:border-slate-800"
                  >
                    <div>
                      <div className="font-semibold">{item.day}</div>
                      <div className="text-xs text-slate-500">{item.activity}</div>
                    </div>
                    <span className="rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                      {item.time}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
              <h2 className="text-xl font-bold">Instructor</h2>
              <div className="mt-3 flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-600 font-bold text-white">
                  {(course.instructor_name || 'C')[0]}
                </div>
                <div>
                  <div className="font-bold">{course.instructor_name || 'Courseera Faculty'}</div>
                  <div className="text-xs text-indigo-600 dark:text-indigo-400">
                    {course.instructor_expertise || 'Senior Software Engineer'}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {course.instructor_bio || 'Experienced mentor guiding beginners and advanced learners.'}
                  </p>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Upcoming Live Classes, Tests & Assignments Summary */}
        <div className="grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-bold">Live Classes ({liveClasses.length})</h3>
            <p className="mt-1 text-xs text-slate-500">Join scheduled sessions or watch recordings.</p>
            <Link to="/live-classes" className="mt-3 inline-block text-xs font-semibold text-indigo-600">
              Open Live Classes →
            </Link>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-bold">Weekly Tests ({tests.length})</h3>
            <p className="mt-1 text-xs text-slate-500">Auto-evaluated MCQs & coding assessments.</p>
            <Link to="/tests" className="mt-3 inline-block text-xs font-semibold text-indigo-600">
              Take Weekly Tests →
            </Link>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-slate-900">
            <h3 className="font-bold">Assignments ({assignments.length})</h3>
            <p className="mt-1 text-xs text-slate-500">Submit practical projects for mentor grading.</p>
            <Link to="/assignments" className="mt-3 inline-block text-xs font-semibold text-indigo-600">
              View Assignments →
            </Link>
          </div>
        </div>

        {/* Student Reviews & Ratings */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-bold">
              Student Reviews ({data.reviews?.length || 0}) • ★ {Number(course.rating_avg || 4.8).toFixed(1)}
            </h2>
          </div>

          {enrollment && (
            <form onSubmit={handleSubmitReview} className="mt-4 space-y-3 rounded-xl bg-slate-50 p-4 dark:bg-slate-800/60">
              <div className="flex items-center gap-3 text-xs font-semibold">
                <span>Your Rating:</span>
                <select
                  value={reviewRating}
                  onChange={(e) => setReviewRating(Number(e.target.value))}
                  className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 dark:border-slate-700 dark:bg-slate-900"
                >
                  {[5, 4, 3, 2, 1].map((r) => (
                    <option key={r} value={r}>{r} Stars</option>
                  ))}
                </select>
              </div>
              <textarea
                rows={2}
                required
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                placeholder="Share your experience with this course..."
                className="w-full rounded-xl border border-slate-200 bg-white p-3 text-sm outline-none dark:border-slate-700 dark:bg-slate-900"
              />
              <button type="submit" className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-500">
                Submit Review
              </button>
            </form>
          )}

          <div className="mt-4 space-y-3">
            {(data.reviews || []).length === 0 ? (
              <p className="text-xs text-slate-500">No reviews yet. Be the first enrolled student to review!</p>
            ) : (
              data.reviews.map((rev) => (
                <div key={rev.id} className="rounded-xl border border-slate-100 p-4 text-sm dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold">{rev.student_name}</span>
                    <span className="font-bold text-amber-500">{'★'.repeat(rev.rating)}</span>
                  </div>
                  <p className="mt-1 text-slate-600 dark:text-slate-300">{rev.comment}</p>
                </div>
              ))
            )}
          </div>
        </section>
      </div>

      <CheckoutModal
        open={checkoutOpen}
        course={course}
        user={user}
        onClose={() => setCheckoutOpen(false)}
        onSuccess={() => {
          setCheckoutOpen(false);
          setMessage('Payment verified! You are now enrolled in ' + course.title);
          loadCourse();
        }}
      />
    </div>
  );
}
