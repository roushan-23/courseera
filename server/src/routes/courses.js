import { Router } from 'express';
import { getDb } from '../db/database.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { awardXp } from '../utils/gamification.js';

const router = Router();

function extractYouTubeId(input = '') {
  const trimmed = String(input).trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const url = new URL(trimmed);
    if (url.hostname.includes('youtu.be')) {
      return url.pathname.replace('/', '').slice(0, 11);
    }
    if (url.searchParams.get('v')) {
      return url.searchParams.get('v').slice(0, 11);
    }
    const embedMatch = url.pathname.match(/\/embed\/([a-zA-Z0-9_-]{11})/);
    if (embedMatch) return embedMatch[1];
  } catch {}
  return '';
}

async function verifyYouTubeEmbed(input) {
  const videoId = extractYouTubeId(input);
  if (!videoId) {
    return { valid: false, error: 'Invalid YouTube URL or 11-character video ID.' };
  }
  try {
    const resp = await fetch(
      `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}&format=json`
    );
    if (!resp.ok) {
      return {
        valid: false,
        error: `YouTube video (${videoId}) is unavailable or embedding is disabled (HTTP ${resp.status}).`,
      };
    }
    const data = await resp.json();
    return {
      valid: true,
      videoId,
      title: data.title,
      channelName: data.author_name,
      embedUrl: `https://www.youtube.com/embed/${videoId}`,
    };
  } catch {
    return { valid: false, error: 'Could not reach YouTube oEmbed API to verify video.' };
  }
}

function formatCourse(row) {
  if (!row) return null;
  return {
    ...row,
    syllabus: JSON.parse(row.syllabus_json || '[]'),
    weekly_schedule: JSON.parse(row.weekly_schedule_json || '[]'),
    recorded_lessons: JSON.parse(row.recorded_lessons_json || '[]'),
    learning_objectives: JSON.parse(row.learning_objectives_json || '[]'),
    requirements: JSON.parse(row.requirements_json || '[]'),
    completion_criteria: JSON.parse(row.completion_criteria_json || '{}'),
  };
}

router.get('/', optionalAuth, (req, res) => {
  const db = getDb();
  const { search = '', level = '', category = '', sort = 'popular', minRating = 0 } = req.query;

  let sql = `
    SELECT c.*, u.name as instructor_name, u.bio as instructor_bio, u.expertise as instructor_expertise
    FROM courses c
    LEFT JOIN users u ON u.id = c.instructor_id
    WHERE c.is_published = 1
  `;
  const params = [];

  if (search.trim()) {
    sql += ` AND (LOWER(c.title) LIKE ? OR LOWER(c.description) LIKE ? OR LOWER(c.language_tag) LIKE ? OR LOWER(COALESCE(u.name,'')) LIKE ?)`;
    const q = `%${search.trim().toLowerCase()}%`;
    params.push(q, q, q, q);
  }
  if (level && level !== 'All') {
    sql += ` AND c.level = ?`;
    params.push(level);
  }
  if (category && category !== 'All') {
    sql += ` AND c.category = ?`;
    params.push(category);
  }
  if (Number(minRating) > 0) {
    sql += ` AND c.rating_avg >= ?`;
    params.push(Number(minRating));
  }

  const sortMap = {
    popular: 'c.review_count DESC, c.id ASC',
    rating: 'c.rating_avg DESC, c.review_count DESC',
    price_asc: 'c.price_inr ASC',
    price_desc: 'c.price_inr DESC',
    newest: 'c.id DESC',
  };
  sql += ` ORDER BY ${sortMap[sort] || sortMap.popular}`;
  const rows = db.prepare(sql).all(...params);
  const courses = rows.map(formatCourse);

  let enrolledCourseIds = [];
  let wishlistCourseIds = [];
  if (req.user) {
    enrolledCourseIds = db
      .prepare('SELECT course_id FROM enrollments WHERE student_id = ?')
      .all(req.user.id)
      .map((r) => r.course_id);
    wishlistCourseIds = db
      .prepare('SELECT course_id FROM wishlists WHERE student_id = ?')
      .all(req.user.id)
      .map((r) => r.course_id);
  }

  res.json({ courses, enrolledCourseIds, wishlistCourseIds });
});

router.get('/wishlist/my', requireAuth, (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(`
      SELECT c.*, w.created_at as wishlisted_at, u.name as instructor_name
      FROM wishlists w
      JOIN courses c ON c.id = w.course_id
      LEFT JOIN users u ON u.id = c.instructor_id
      WHERE w.student_id = ?
      ORDER BY w.created_at DESC
    `)
    .all(req.user.id);

  res.json({ courses: rows.map(formatCourse) });
});

router.post('/:id/wishlist', requireAuth, (req, res) => {
  const db = getDb();
  const courseId = Number(req.params.id);
  const course = db.prepare('SELECT id FROM courses WHERE id = ?').get(courseId);
  if (!course) {
    return res.status(404).json({ error: 'Course not found.' });
  }

  const existing = db
    .prepare('SELECT id FROM wishlists WHERE student_id = ? AND course_id = ?')
    .get(req.user.id, courseId);

  if (existing) {
    db.prepare('DELETE FROM wishlists WHERE id = ?').run(existing.id);
    return res.json({ wishlisted: false, courseId });
  }

  db.prepare('INSERT INTO wishlists (student_id, course_id) VALUES (?, ?)').run(req.user.id, courseId);
  res.json({ wishlisted: true, courseId });
});

router.delete('/:id/wishlist', requireAuth, (req, res) => {
  const db = getDb();
  const courseId = Number(req.params.id);
  db.prepare('DELETE FROM wishlists WHERE student_id = ? AND course_id = ?').run(req.user.id, courseId);
  res.json({ wishlisted: false, courseId });
});

router.get('/:courseId/notes', requireAuth, (req, res) => {
  const db = getDb();
  const courseId = Number(req.params.courseId);
  const { lessonId } = req.query;

  const notes = lessonId
    ? db
        .prepare(
          'SELECT * FROM lesson_notes WHERE student_id = ? AND course_id = ? AND lesson_id = ? ORDER BY timestamp_seconds ASC, id DESC'
        )
        .all(req.user.id, courseId, String(lessonId))
    : db
        .prepare(
          'SELECT * FROM lesson_notes WHERE student_id = ? AND course_id = ? ORDER BY lesson_id ASC, timestamp_seconds ASC, id DESC'
        )
        .all(req.user.id, courseId);

  res.json({ notes });
});

router.post('/:courseId/notes', requireAuth, (req, res) => {
  const db = getDb();
  const courseId = Number(req.params.courseId);
  const { lessonId, timestampSeconds = 0, note = '' } = req.body || {};

  const trimmedNote = String(note).trim();
  if (!lessonId || !trimmedNote) {
    return res.status(400).json({ error: 'Lesson ID and note text are required.' });
  }

  const ts = Math.max(0, Math.floor(Number(timestampSeconds) || 0));
  const result = db
    .prepare(
      'INSERT INTO lesson_notes (student_id, course_id, lesson_id, timestamp_seconds, note) VALUES (?, ?, ?, ?, ?)'
    )
    .run(req.user.id, courseId, String(lessonId), ts, trimmedNote);

  const created = db.prepare('SELECT * FROM lesson_notes WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json({ note: created });
});

router.delete('/:courseId/notes/:noteId', requireAuth, (req, res) => {
  const db = getDb();
  const courseId = Number(req.params.courseId);
  const noteId = Number(req.params.noteId);
  const info = db
    .prepare('DELETE FROM lesson_notes WHERE id = ? AND course_id = ? AND student_id = ?')
    .run(noteId, courseId, req.user.id);

  if (info.changes === 0) {
    return res.status(404).json({ error: 'Note not found.' });
  }
  res.json({ ok: true });
});

router.get('/enrolled/my', requireAuth, (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(`
      SELECT e.*, c.title, c.slug, c.level, c.duration, c.language_tag, c.thumbnail_gradient,
             c.live_schedule, c.recorded_lessons_json, u.name as instructor_name
      FROM enrollments e
      JOIN courses c ON c.id = e.course_id
      LEFT JOIN users u ON u.id = c.instructor_id
      WHERE e.student_id = ?
      ORDER BY e.enrolled_at DESC
    `)
    .all(req.user.id);

  const enrollments = rows.map((r) => ({
    ...r,
    completed_lessons: JSON.parse(r.completed_lessons_json || '[]'),
    recorded_lessons: JSON.parse(r.recorded_lessons_json || '[]'),
  }));

  res.json({ enrollments });
});

router.get('/:idOrSlug', optionalAuth, (req, res) => {
  const db = getDb();
  const key = req.params.idOrSlug;
  const isNum = /^\d+$/.test(key);
  const row = db
    .prepare(`
      SELECT c.*, u.name as instructor_name, u.bio as instructor_bio, u.expertise as instructor_expertise
      FROM courses c
      LEFT JOIN users u ON u.id = c.instructor_id
      WHERE ${isNum ? 'c.id = ?' : 'c.slug = ?'}
    `)
    .get(isNum ? Number(key) : key);

  if (!row) {
    return res.status(404).json({ error: 'Course not found.' });
  }

  const course = formatCourse(row);
  let enrollment = null;
  if (req.user) {
    const enr = db
      .prepare('SELECT * FROM enrollments WHERE student_id = ? AND course_id = ?')
      .get(req.user.id, course.id);
    if (enr) {
      enrollment = {
        ...enr,
        completed_lessons: JSON.parse(enr.completed_lessons_json || '[]'),
      };
    }
  }

  const hasFullAccess =
    Boolean(enrollment) || req.user?.role === 'admin' || req.user?.role === 'instructor';

  if (!hasFullAccess && Array.isArray(course.recorded_lessons)) {
    course.recorded_lessons = course.recorded_lessons.map((les, idx) =>
      idx === 0
        ? { ...les, is_demo_preview: true, demo_seconds: 300 }
        : {
            id: les.id,
            module_name: les.module_name,
            title: les.title,
            duration: les.duration,
            locked: true,
          }
    );
  }

  const liveClasses = db
    .prepare(`
      SELECT lc.*, u.name as instructor_name
      FROM live_classes lc
      LEFT JOIN users u ON u.id = lc.instructor_id
      WHERE lc.course_id = ?
      ORDER BY lc.scheduled_at ASC
    `)
    .all(course.id);

  const tests = db
    .prepare('SELECT id, course_id, week_number, title, description, duration_minutes, passing_score, scheduled_date FROM weekly_tests WHERE course_id = ? ORDER BY week_number ASC')
    .all(course.id);

  const assignments = db
    .prepare('SELECT * FROM assignments WHERE course_id = ? ORDER BY week_number ASC')
    .all(course.id);

  const reviews = db
    .prepare(`
      SELECT r.*, u.name as student_name
      FROM reviews r
      JOIN users u ON u.id = r.student_id
      WHERE r.course_id = ?
      ORDER BY r.updated_at DESC
    `)
    .all(course.id);

  let isWishlisted = false;
  if (req.user) {
    isWishlisted = Boolean(
      db.prepare('SELECT id FROM wishlists WHERE student_id = ? AND course_id = ?').get(req.user.id, course.id)
    );
  }

  res.json({ course, enrollment, isWishlisted, liveClasses, tests, assignments, reviews });
});

// Enrolled students: submit or update course review & rating (1-5 stars)
router.post('/:courseId/reviews', requireAuth, (req, res) => {
  const db = getDb();
  const courseId = Number(req.params.courseId);
  const { rating, comment = '' } = req.body || {};

  const numRating = Number(rating);
  if (Number.isNaN(numRating) || numRating < 1 || numRating > 5) {
    return res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
  }

  const enrollment = db
    .prepare('SELECT id FROM enrollments WHERE student_id = ? AND course_id = ?')
    .get(req.user.id, courseId);

  if (!enrollment) {
    return res.status(403).json({ error: 'Only enrolled students can review this course.' });
  }

  db.prepare(`
    INSERT INTO reviews (course_id, student_id, rating, comment)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(course_id, student_id) DO UPDATE SET
      rating = excluded.rating,
      comment = excluded.comment,
      updated_at = datetime('now')
  `).run(courseId, req.user.id, numRating, comment.trim());

  const stats = db
    .prepare('SELECT ROUND(AVG(rating), 1) as avg, COUNT(*) as cnt FROM reviews WHERE course_id = ?')
    .get(courseId);

  db.prepare('UPDATE courses SET rating_avg = ?, review_count = ? WHERE id = ?')
    .run(stats.avg || 4.8, stats.cnt || 0, courseId);

  const reviews = db
    .prepare(`
      SELECT r.*, u.name as student_name
      FROM reviews r JOIN users u ON u.id = r.student_id
      WHERE r.course_id = ? ORDER BY r.updated_at DESC
    `)
    .all(courseId);

  res.status(201).json({ reviews, rating_avg: stats.avg, review_count: stats.cnt });
});

// Mark a recorded lesson as completed
router.post('/:courseId/lessons/:lessonId/complete', requireAuth, (req, res) => {
  const db = getDb();
  const courseId = Number(req.params.courseId);
  const lessonId = req.params.lessonId;

  const enrollment = db
    .prepare('SELECT * FROM enrollments WHERE student_id = ? AND course_id = ?')
    .get(req.user.id, courseId);

  if (!enrollment) {
    return res.status(403).json({ error: 'You must be enrolled in this course to track progress.' });
  }

  const course = db.prepare('SELECT recorded_lessons_json FROM courses WHERE id = ?').get(courseId);
  const lessons = JSON.parse(course?.recorded_lessons_json || '[]');
  const completed = new Set(JSON.parse(enrollment.completed_lessons_json || '[]'));
  completed.add(lessonId);

  const total = Math.max(lessons.length, 1);
  const progress = Math.min(100, Math.round((completed.size / total) * 100));

  db.prepare(`
    UPDATE enrollments
    SET completed_lessons_json = ?, progress_percent = ?
    WHERE id = ?
  `).run(JSON.stringify([...completed]), progress, enrollment.id);

  awardXp(req.user.id, 20, 'lesson');

  res.json({
    completed_lessons: [...completed],
    progress_percent: progress,
  });
});

// Save last watched lesson and playback position for video resume
router.post('/:courseId/lessons/:lessonId/progress', requireAuth, (req, res) => {
  const db = getDb();
  const courseId = Number(req.params.courseId);
  const lessonId = req.params.lessonId;
  const positionSeconds = Math.max(0, Number(req.body?.positionSeconds || 0));

  const enrollment = db
    .prepare('SELECT id FROM enrollments WHERE student_id = ? AND course_id = ?')
    .get(req.user.id, courseId);

  if (!enrollment) {
    return res.status(403).json({ error: 'Enrollment required.' });
  }

  db.prepare(`
    UPDATE enrollments SET last_lesson_id = ?, last_position_seconds = ? WHERE id = ?
  `).run(lessonId, positionSeconds, enrollment.id);

  res.json({ ok: true, last_lesson_id: lessonId, last_position_seconds: positionSeconds });
});

// Student: Unenroll / remove course from My Courses
router.delete('/:courseId/enroll', requireAuth, (req, res) => {
  const db = getDb();
  const courseId = Number(req.params.courseId);
  const info = db
    .prepare('DELETE FROM enrollments WHERE student_id = ? AND course_id = ?')
    .run(req.user.id, courseId);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Enrollment not found.' });
  }
  res.json({ ok: true });
});

// Admin: Create course
router.post('/', requireAuth, requireRole('admin'), (req, res) => {
  try {
    const {
      title,
      slug,
      category = 'Programming Languages',
      level = 'Beginner',
      description,
      duration = '8 Weeks',
      price_inr,
      original_price_inr,
      instructor_id,
      live_schedule = 'Sat & Sun • 7:00 PM IST',
      language_tag = 'Code',
      syllabus = [],
      weekly_schedule = [],
      recorded_lessons = [],
    } = req.body || {};

    if (!title || !description || price_inr === undefined) {
      return res.status(400).json({ error: 'Title, description, and price_inr are required.' });
    }

    const db = getDb();
    const computedSlug =
      (slug || title)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '') +
      '-' +
      Math.floor(100 + Math.random() * 900);

    const price = Number(price_inr);
    if (Number.isNaN(price) || price < 2500 || price > 5000) {
      return res.status(400).json({ error: 'Course price must be between ₹2,500 and ₹5,000.' });
    }
    const orig = Math.max(price, Number(original_price_inr || Math.round(price * 1.7)));
    const discount = orig > 0 ? Math.round(((orig - price) / orig) * 100) : 0;

    const result = db
      .prepare(`
        INSERT INTO courses (
          slug, title, category, level, description, duration,
          price_inr, original_price_inr, discount_percent, instructor_id,
          live_schedule, language_tag, syllabus_json, weekly_schedule_json, recorded_lessons_json
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        computedSlug,
        title.trim(),
        category,
        level,
        description.trim(),
        duration,
        price,
        orig,
        discount,
        instructor_id ? Number(instructor_id) : null,
        live_schedule,
        language_tag,
        JSON.stringify(syllabus),
        JSON.stringify(weekly_schedule),
        JSON.stringify(recorded_lessons)
      );

    const created = db.prepare('SELECT * FROM courses WHERE id = ?').get(result.lastInsertRowid);
    res.status(201).json({ course: formatCourse(created) });
  } catch (err) {
    console.error('Create course error:', err);
    res.status(500).json({ error: 'Failed to create course.' });
  }
});

// Admin: Update course (including price in INR)
router.put('/:id', requireAuth, requireRole('admin'), (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM courses WHERE id = ?').get(id);
  if (!existing) {
    return res.status(404).json({ error: 'Course not found.' });
  }

  const {
    title = existing.title,
    category = existing.category,
    level = existing.level,
    description = existing.description,
    duration = existing.duration,
    price_inr = existing.price_inr,
    original_price_inr = existing.original_price_inr,
    instructor_id = existing.instructor_id,
    live_schedule = existing.live_schedule,
    language_tag = existing.language_tag,
  } = req.body || {};

  const price = Number(price_inr);
  if (Number.isNaN(price) || price < 2500 || price > 5000) {
    return res.status(400).json({ error: 'Course price must be between ₹2,500 and ₹5,000.' });
  }
  const orig = Math.max(price, Number(original_price_inr));
  const discount = orig > 0 ? Math.round(((orig - price) / orig) * 100) : 0;

  db.prepare(`
    UPDATE courses
    SET title = ?, category = ?, level = ?, description = ?, duration = ?,
        price_inr = ?, original_price_inr = ?, discount_percent = ?,
        instructor_id = ?, live_schedule = ?, language_tag = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    title,
    category,
    level,
    description,
    duration,
    price,
    orig,
    discount,
    instructor_id ? Number(instructor_id) : null,
    live_schedule,
    language_tag,
    id
  );

  const updated = db.prepare('SELECT * FROM courses WHERE id = ?').get(id);
  res.json({ course: formatCourse(updated) });
});

// Admin/Instructor: Add recorded lesson to a course
router.post('/:id/lessons', requireAuth, requireRole('admin', 'instructor'), (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(id);
  if (!course) return res.status(404).json({ error: 'Course not found.' });

  const { title, duration = '30 min', videoUrl } = req.body || {};
  if (!title || !videoUrl) {
    return res.status(400).json({ error: 'Lesson title and videoUrl are required.' });
  }

  const lessons = JSON.parse(course.recorded_lessons_json || '[]');
  const newLesson = {
    id: `les-${Date.now()}`,
    title: title.trim(),
    duration,
    videoUrl: videoUrl.trim(),
  };
  lessons.push(newLesson);

  db.prepare('UPDATE courses SET recorded_lessons_json = ?, updated_at = datetime(\'now\') WHERE id = ?')
    .run(JSON.stringify(lessons), id);

  res.status(201).json({ lesson: newLesson, recorded_lessons: lessons });
});

// Admin/Instructor: Validate a YouTube URL or ID via YouTube oEmbed
router.post('/validate-youtube', requireAuth, requireRole('admin', 'instructor'), async (req, res) => {
  const { urlOrId } = req.body || {};
  const result = await verifyYouTubeEmbed(urlOrId);
  if (!result.valid) {
    return res.status(400).json(result);
  }
  res.json(result);
});

// Admin/Instructor: Add a verified YouTube video lesson to a course
router.post('/:id/youtube-lessons', requireAuth, requireRole('admin', 'instructor'), async (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(id);
  if (!course) return res.status(404).json({ error: 'Course not found.' });

  const {
    youtubeUrl,
    module_name = 'Module 1: Introduction',
    title,
    duration = '40 min',
    language = 'English',
    description = '',
    code_example = '',
    expected_output = '',
    notes_summary = '',
  } = req.body || {};

  const check = await verifyYouTubeEmbed(youtubeUrl);
  if (!check.valid) {
    return res.status(400).json({ error: check.error });
  }

  const lessonTitle = (title && title.trim()) || check.title;
  const lessons = JSON.parse(course.recorded_lessons_json || '[]');
  const newLesson = {
    id: `yt-${Date.now()}`,
    module_name: module_name.trim(),
    title: lessonTitle,
    duration,
    youtube_video_id: check.videoId,
    channel_name: check.channelName,
    language,
    description,
    code_example,
    expected_output,
    notes_summary,
  };
  lessons.push(newLesson);

  db.prepare(`
    INSERT INTO youtube_videos (
      course_id, module_name, lesson_title, youtube_video_id, channel_name,
      duration, language, description, code_example, expected_output, notes_summary, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    newLesson.module_name,
    newLesson.title,
    check.videoId,
    check.channelName,
    duration,
    language,
    description,
    code_example,
    expected_output,
    notes_summary,
    lessons.length
  );

  db.prepare("UPDATE courses SET recorded_lessons_json = ?, updated_at = datetime('now') WHERE id = ?")
    .run(JSON.stringify(lessons), id);

  res.status(201).json({ lesson: newLesson, recorded_lessons: lessons });
});

// Admin: Delete course
router.delete('/:id', requireAuth, requireRole('admin'), (req, res) => {
  const db = getDb();
  const id = Number(req.params.id);
  const info = db.prepare('DELETE FROM courses WHERE id = ?').run(id);
  if (info.changes === 0) {
    return res.status(404).json({ error: 'Course not found.' });
  }
  res.json({ ok: true });
});

export default router;
