import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_PATH = path.resolve(__dirname, '../../study.db');

let dbInstance = null;

/**
 * Returns the singleton SQLite DatabaseSync instance and initializes schema.
 */
export function getDb() {
  if (dbInstance) return dbInstance;

  dbInstance = new DatabaseSync(DB_PATH);
  dbInstance.exec('PRAGMA foreign_keys = ON;');
  dbInstance.exec('PRAGMA journal_mode = WAL;');
  initSchema(dbInstance);
  return dbInstance;
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student', 'instructor', 'admin')),
      phone TEXT DEFAULT '',
      bio TEXT DEFAULT '',
      expertise TEXT DEFAULT '',
      avatar_color TEXT DEFAULT '#6366f1',
      email_verified INTEGER NOT NULL DEFAULT 0,
      is_approved INTEGER NOT NULL DEFAULT 1,
      verification_token TEXT DEFAULT '',
      reset_token TEXT DEFAULT '',
      reset_token_expires TEXT DEFAULT '',
      auth_provider TEXT NOT NULL DEFAULT 'local',
      xp_points INTEGER NOT NULL DEFAULT 0,
      streak_days INTEGER NOT NULL DEFAULT 0,
      last_active_date TEXT DEFAULT '',
      weekly_goal_minutes INTEGER NOT NULL DEFAULT 150,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS courses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      level TEXT NOT NULL CHECK(level IN ('Beginner', 'Intermediate', 'Advanced')),
      description TEXT NOT NULL,
      duration TEXT NOT NULL,
      price_inr INTEGER NOT NULL,
      original_price_inr INTEGER NOT NULL,
      discount_percent INTEGER NOT NULL DEFAULT 0,
      instructor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      live_schedule TEXT NOT NULL,
      last_enroll_date TEXT NOT NULL DEFAULT '7 Dec 2026',
      start_date TEXT NOT NULL DEFAULT '21 Dec 2026',
      thumbnail_gradient TEXT NOT NULL DEFAULT 'from-indigo-600 to-violet-600',
      language_tag TEXT NOT NULL,
      syllabus_json TEXT NOT NULL DEFAULT '[]',
      weekly_schedule_json TEXT NOT NULL DEFAULT '[]',
      recorded_lessons_json TEXT NOT NULL DEFAULT '[]',
      learning_objectives_json TEXT NOT NULL DEFAULT '[]',
      requirements_json TEXT NOT NULL DEFAULT '[]',
      completion_criteria_json TEXT NOT NULL DEFAULT '{"minLessonsPercent":80,"minTestsPassed":1,"minAssignmentsGraded":1}',
      rating_avg REAL NOT NULL DEFAULT 4.8,
      review_count INTEGER NOT NULL DEFAULT 0,
      is_published INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS payments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      amount_inr INTEGER NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'UPI',
      razorpay_order_id TEXT NOT NULL UNIQUE,
      razorpay_payment_id TEXT DEFAULT '',
      razorpay_signature TEXT DEFAULT '',
      currency TEXT NOT NULL DEFAULT 'INR',
      verified INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL CHECK(status IN ('created', 'paid', 'failed')) DEFAULT 'created',
      refund_status TEXT NOT NULL DEFAULT 'none',
      refund_reason TEXT DEFAULT '',
      refund_id TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      paid_at TEXT
    );

    CREATE TABLE IF NOT EXISTS enrollments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      payment_id INTEGER REFERENCES payments(id) ON DELETE SET NULL,
      progress_percent INTEGER NOT NULL DEFAULT 0,
      completed_lessons_json TEXT NOT NULL DEFAULT '[]',
      last_lesson_id TEXT DEFAULT '',
      last_position_seconds REAL NOT NULL DEFAULT 0,
      status TEXT NOT NULL CHECK(status IN ('active', 'completed')) DEFAULT 'active',
      enrolled_at TEXT NOT NULL DEFAULT (datetime('now')),
      completed_at TEXT,
      UNIQUE(student_id, course_id)
    );

    CREATE TABLE IF NOT EXISTS live_classes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      instructor_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
      title TEXT NOT NULL,
      topic TEXT NOT NULL,
      scheduled_at TEXT NOT NULL,
      duration_minutes INTEGER NOT NULL DEFAULT 60,
      meeting_room TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('upcoming', 'live', 'completed')) DEFAULT 'upcoming',
      recording_url TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS live_questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      live_class_id INTEGER NOT NULL REFERENCES live_classes(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      question TEXT NOT NULL,
      answer TEXT DEFAULT '',
      is_answered INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS weekly_tests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      week_number INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      duration_minutes INTEGER NOT NULL DEFAULT 30,
      passing_score INTEGER NOT NULL DEFAULT 60,
      questions_json TEXT NOT NULL DEFAULT '[]',
      scheduled_date TEXT NOT NULL,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS test_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      test_id INTEGER NOT NULL REFERENCES weekly_tests(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      answers_json TEXT NOT NULL DEFAULT '{}',
      objective_score INTEGER NOT NULL DEFAULT 0,
      programming_score INTEGER NOT NULL DEFAULT 0,
      total_score INTEGER NOT NULL DEFAULT 0,
      max_score INTEGER NOT NULL DEFAULT 100,
      percentage INTEGER NOT NULL DEFAULT 0,
      passed INTEGER NOT NULL DEFAULT 0,
      feedback TEXT DEFAULT '',
      submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(test_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS assignments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      week_number INTEGER NOT NULL DEFAULT 1,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      instructions TEXT NOT NULL DEFAULT '',
      due_date TEXT NOT NULL,
      max_marks INTEGER NOT NULL DEFAULT 100,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS assignment_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      assignment_id INTEGER NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      submission_text TEXT NOT NULL DEFAULT '',
      code_snippet TEXT NOT NULL DEFAULT '',
      repo_or_link TEXT DEFAULT '',
      marks INTEGER,
      feedback TEXT DEFAULT '',
      status TEXT NOT NULL CHECK(status IN ('submitted', 'graded')) DEFAULT 'submitted',
      submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
      graded_at TEXT,
      UNIQUE(assignment_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS certificates (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      certificate_uid TEXT NOT NULL UNIQUE,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      instructor_name TEXT NOT NULL,
      completion_date TEXT NOT NULL,
      issued_at TEXT NOT NULL DEFAULT (datetime('now')),
      revoked INTEGER NOT NULL DEFAULT 0,
      UNIQUE(student_id, course_id)
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL DEFAULT 'class',
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL,
      subject TEXT NOT NULL,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      rating INTEGER NOT NULL CHECK(rating >= 1 AND rating <= 5),
      comment TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(course_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS live_attendance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      live_class_id INTEGER NOT NULL REFERENCES live_classes(id) ON DELETE CASCADE,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      joined_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(live_class_id, student_id)
    );

    CREATE TABLE IF NOT EXISTS payment_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_id TEXT UNIQUE,
      event_type TEXT NOT NULL,
      razorpay_order_id TEXT DEFAULT '',
      razorpay_payment_id TEXT DEFAULT '',
      payload_json TEXT NOT NULL DEFAULT '{}',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS learning_materials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      module_name TEXT NOT NULL,
      title TEXT NOT NULL,
      material_type TEXT NOT NULL DEFAULT 'PDF',
      file_url TEXT DEFAULT '',
      content_preview TEXT NOT NULL DEFAULT '',
      uploaded_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS youtube_videos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      module_name TEXT NOT NULL,
      lesson_title TEXT NOT NULL,
      youtube_video_id TEXT NOT NULL,
      channel_name TEXT NOT NULL DEFAULT '',
      duration TEXT NOT NULL DEFAULT '45 min',
      language TEXT NOT NULL DEFAULT 'English',
      description TEXT NOT NULL DEFAULT '',
      code_example TEXT NOT NULL DEFAULT '',
      expected_output TEXT NOT NULL DEFAULT '',
      notes_summary TEXT NOT NULL DEFAULT '',
      is_embeddable INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS user_activity (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      activity_date TEXT NOT NULL,
      activity_type TEXT NOT NULL,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, activity_date, activity_type)
    );

    CREATE TABLE IF NOT EXISTS user_badges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      badge_key TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      awarded_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, badge_key)
    );

    CREATE TABLE IF NOT EXISTS daily_challenges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      difficulty TEXT NOT NULL DEFAULT 'Easy',
      language TEXT NOT NULL,
      prompt TEXT NOT NULL,
      starter_code TEXT NOT NULL,
      test_cases_json TEXT NOT NULL DEFAULT '[]',
      hint TEXT NOT NULL DEFAULT '',
      solution_code TEXT NOT NULL DEFAULT '',
      xp_reward INTEGER NOT NULL DEFAULT 50,
      challenge_date TEXT NOT NULL DEFAULT (date('now'))
    );

    CREATE TABLE IF NOT EXISTS challenge_submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      challenge_id INTEGER NOT NULL REFERENCES daily_challenges(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      language TEXT NOT NULL,
      code TEXT NOT NULL,
      passed INTEGER NOT NULL DEFAULT 0,
      passed_count INTEGER NOT NULL DEFAULT 0,
      total_count INTEGER NOT NULL DEFAULT 0,
      xp_awarded INTEGER NOT NULL DEFAULT 0,
      submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(challenge_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS interactive_quizzes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Programming',
      questions_json TEXT NOT NULL DEFAULT '[]',
      xp_reward INTEGER NOT NULL DEFAULT 40,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS quiz_attempts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quiz_id INTEGER NOT NULL REFERENCES interactive_quizzes(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      score INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL DEFAULT 0,
      percentage INTEGER NOT NULL DEFAULT 0,
      submitted_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS forum_posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      code_snippet TEXT DEFAULT '',
      tag TEXT NOT NULL DEFAULT 'General',
      is_pinned INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS forum_replies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      post_id INTEGER NOT NULL REFERENCES forum_posts(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      body TEXT NOT NULL,
      code_snippet TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS live_polls (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      live_class_id INTEGER NOT NULL REFERENCES live_classes(id) ON DELETE CASCADE,
      created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
      question TEXT NOT NULL,
      options_json TEXT NOT NULL DEFAULT '[]',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS live_poll_votes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      poll_id INTEGER NOT NULL REFERENCES live_polls(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      option_index INTEGER NOT NULL,
      UNIQUE(poll_id, user_id)
    );

    CREATE TABLE IF NOT EXISTS live_chat_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      live_class_id INTEGER NOT NULL REFERENCES live_classes(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS showcase_projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      tech_stack TEXT NOT NULL DEFAULT 'React, Node.js',
      screenshot_url TEXT DEFAULT '',
      repo_url TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS showcase_comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER NOT NULL REFERENCES showcase_projects(id) ON DELETE CASCADE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      comment TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS wishlists (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(student_id, course_id)
    );

    CREATE TABLE IF NOT EXISTS lesson_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      course_id INTEGER NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
      lesson_id TEXT NOT NULL,
      timestamp_seconds INTEGER NOT NULL DEFAULT 0,
      note TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_enrollments_student ON enrollments(student_id);
    CREATE INDEX IF NOT EXISTS idx_courses_category ON courses(category);
    CREATE INDEX IF NOT EXISTS idx_reviews_course ON reviews(course_id);
    CREATE INDEX IF NOT EXISTS idx_wishlists_student ON wishlists(student_id);
    CREATE INDEX IF NOT EXISTS idx_lesson_notes_lookup ON lesson_notes(student_id, course_id, lesson_id);
  `);

  // Safe migrations for existing local study.db
  const cols = db.prepare('PRAGMA table_info(users)').all().map((c) => c.name);
  if (!cols.includes('email_verified')) {
    db.exec("ALTER TABLE users ADD COLUMN email_verified INTEGER NOT NULL DEFAULT 0;");
    db.exec("UPDATE users SET email_verified = 1 WHERE role IN ('admin', 'instructor');");
  }
  if (!cols.includes('is_approved')) {
    db.exec("ALTER TABLE users ADD COLUMN is_approved INTEGER NOT NULL DEFAULT 1;");
  }
  if (!cols.includes('verification_token')) {
    db.exec("ALTER TABLE users ADD COLUMN verification_token TEXT DEFAULT '';");
  }
  if (!cols.includes('reset_token')) {
    db.exec("ALTER TABLE users ADD COLUMN reset_token TEXT DEFAULT '';");
  }
  if (!cols.includes('reset_token_expires')) {
    db.exec("ALTER TABLE users ADD COLUMN reset_token_expires TEXT DEFAULT '';");
  }
  if (!cols.includes('auth_provider')) {
    db.exec("ALTER TABLE users ADD COLUMN auth_provider TEXT NOT NULL DEFAULT 'local';");
  }
  if (!cols.includes('xp_points')) {
    db.exec("ALTER TABLE users ADD COLUMN xp_points INTEGER NOT NULL DEFAULT 0;");
  }
  if (!cols.includes('streak_days')) {
    db.exec("ALTER TABLE users ADD COLUMN streak_days INTEGER NOT NULL DEFAULT 0;");
  }
  if (!cols.includes('last_active_date')) {
    db.exec("ALTER TABLE users ADD COLUMN last_active_date TEXT DEFAULT '';");
  }
  if (!cols.includes('weekly_goal_minutes')) {
    db.exec("ALTER TABLE users ADD COLUMN weekly_goal_minutes INTEGER NOT NULL DEFAULT 150;");
  }

  const courseCols = db.prepare('PRAGMA table_info(courses)').all().map((c) => c.name);
  if (!courseCols.includes('learning_objectives_json')) {
    db.exec("ALTER TABLE courses ADD COLUMN learning_objectives_json TEXT NOT NULL DEFAULT '[]';");
  }
  if (!courseCols.includes('requirements_json')) {
    db.exec("ALTER TABLE courses ADD COLUMN requirements_json TEXT NOT NULL DEFAULT '[]';");
  }
  if (!courseCols.includes('rating_avg')) {
    db.exec("ALTER TABLE courses ADD COLUMN rating_avg REAL NOT NULL DEFAULT 4.8;");
  }
  if (!courseCols.includes('review_count')) {
    db.exec("ALTER TABLE courses ADD COLUMN review_count INTEGER NOT NULL DEFAULT 0;");
  }
  if (!courseCols.includes('last_enroll_date')) {
    db.exec("ALTER TABLE courses ADD COLUMN last_enroll_date TEXT NOT NULL DEFAULT '7 Dec 2026';");
  }
  if (!courseCols.includes('start_date')) {
    db.exec("ALTER TABLE courses ADD COLUMN start_date TEXT NOT NULL DEFAULT '21 Dec 2026';");
  }

  const payCols = db.prepare('PRAGMA table_info(payments)').all().map((c) => c.name);
  if (!payCols.includes('refund_status')) {
    db.exec("ALTER TABLE payments ADD COLUMN refund_status TEXT NOT NULL DEFAULT 'none';");
  }
  if (!payCols.includes('currency')) {
    db.exec("ALTER TABLE payments ADD COLUMN currency TEXT NOT NULL DEFAULT 'INR';");
  }
  if (!payCols.includes('verified')) {
    db.exec("ALTER TABLE payments ADD COLUMN verified INTEGER NOT NULL DEFAULT 0;");
    db.exec("UPDATE payments SET verified = 1 WHERE status = 'paid';");
  }
  if (!payCols.includes('refund_reason')) {
    db.exec("ALTER TABLE payments ADD COLUMN refund_reason TEXT DEFAULT '';");
  }
  if (!payCols.includes('refund_id')) {
    db.exec("ALTER TABLE payments ADD COLUMN refund_id TEXT DEFAULT '';");
  }

  const enrCols = db.prepare('PRAGMA table_info(enrollments)').all().map((c) => c.name);
  if (!enrCols.includes('last_lesson_id')) {
    db.exec("ALTER TABLE enrollments ADD COLUMN last_lesson_id TEXT DEFAULT '';");
  }
  if (!enrCols.includes('last_position_seconds')) {
    db.exec("ALTER TABLE enrollments ADD COLUMN last_position_seconds REAL NOT NULL DEFAULT 0;");
  }
}
