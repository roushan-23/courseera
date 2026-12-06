import bcrypt from 'bcryptjs';
import { getDb } from './database.js';
import { CATALOG_COURSES } from './catalogData.js';

export function seedDatabase({ force = false } = {}) {
  const db = getDb();

  const existingUsers = db.prepare('SELECT COUNT(*) as count FROM users').get();
  if (existingUsers.count > 0 && !force) {
    return;
  }

  if (force) {
    db.exec(`
      DELETE FROM showcase_comments;
      DELETE FROM showcase_projects;
      DELETE FROM live_chat_messages;
      DELETE FROM live_poll_votes;
      DELETE FROM live_polls;
      DELETE FROM forum_replies;
      DELETE FROM forum_posts;
      DELETE FROM quiz_attempts;
      DELETE FROM interactive_quizzes;
      DELETE FROM challenge_submissions;
      DELETE FROM daily_challenges;
      DELETE FROM user_badges;
      DELETE FROM user_activity;
      DELETE FROM youtube_videos;
      DELETE FROM learning_materials;
      DELETE FROM live_attendance;
      DELETE FROM reviews;
      DELETE FROM notifications;
      DELETE FROM certificates;
      DELETE FROM assignment_submissions;
      DELETE FROM assignments;
      DELETE FROM test_submissions;
      DELETE FROM weekly_tests;
      DELETE FROM live_questions;
      DELETE FROM live_classes;
      DELETE FROM enrollments;
      DELETE FROM payments;
      DELETE FROM courses;
      DELETE FROM users;
    `);
  }

  const hash = (pw) => bcrypt.hashSync(pw, 10);

  const insertUser = db.prepare(`
    INSERT INTO users (name, email, password_hash, role, phone, bio, expertise, avatar_color, email_verified, is_approved)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 1)
  `);

  insertUser.run(
    'Vikram Mehta',
    'admin@codecraft.in',
    hash('Admin@123'),
    'admin',
    '+91 98765 00001',
    'Platform Administrator & Curriculum Director at Courseera.',
    'Platform Operations, Curriculum Architecture',
    '#4f46e5'
  );

  const instructorsSpec = [
    ['Meera Krishnan', 'ananya@codecraft.in', 'Python, Data Science, Machine Learning'],
    ['Siddharth Verma', 'rohan@codecraft.in', 'C, C++, Data Structures & Algorithms'],
    ['Kavya Nair', 'kavya@codecraft.in', 'Java, Spring Boot, Kotlin'],
    ['Arjun Deshmukh', 'arjun@codecraft.in', 'JavaScript, TypeScript, Full Stack'],
    ['Neha Gupta', 'neha@codecraft.in', 'HTML5, CSS3, Bootstrap, Tailwind CSS'],
    ['Aditya Joshi', 'aditya@codecraft.in', 'React.js, Next.js, Vue.js, Angular'],
    ['Priyanka Iyer', 'priyanka@codecraft.in', 'Node.js, Express.js, REST APIs, Auth'],
    ['Rahul Chatterjee', 'rahul@codecraft.in', 'SQL, MySQL, PostgreSQL, DBA'],
    ['Sneha Reddy', 'sneha@codecraft.in', 'MongoDB, Redis, Database Design'],
    ['Vikash Tiwari', 'vikash@codecraft.in', 'PHP, Laravel, Go, Rust, Swift, C#'],
    ['Divya Menon', 'divya@codecraft.in', 'Deep Learning, Generative AI, Analytics'],
    ['Karan Malhotra', 'karan@codecraft.in', 'Git, Linux, Docker, Cloud, Testing, Networks'],
  ];

  const instructorIds = instructorsSpec.map(([name, email, expertise], i) =>
    insertUser.run(
      name,
      email,
      hash('Instructor@123'),
      'instructor',
      `+91 98765 000${String(i + 2).padStart(2, '0')}`,
      `Senior Software Engineer & Mentor specializing in ${expertise}.`,
      expertise,
      '#0ea5e9'
    ).lastInsertRowid
  );
  const inst1Id = instructorIds[0];
  const inst2Id = instructorIds[1];

  const studentId = insertUser.run(
    'Roushan Kumar',
    'student@codecraft.in',
    hash('Student@123'),
    'student',
    '+91 98765 11111',
    'Aspiring Full Stack & Python developer learning from scratch.',
    'Beginner Programmer',
    '#8b5cf6'
  ).lastInsertRowid;

  insertUser.run(
    'Priya Nair',
    'priya@codecraft.in',
    hash('Student@123'),
    'student',
    '+91 98765 22222',
    'Computer science undergrad focusing on Backend & SQL.',
    'Intermediate Learner',
    '#ec4899'
  );

  const insertCourse = db.prepare(`
    INSERT INTO courses (
      slug, title, category, level, description, duration,
      price_inr, original_price_inr, discount_percent, instructor_id,
      live_schedule, thumbnail_gradient, language_tag,
      syllabus_json, weekly_schedule_json, recorded_lessons_json,
      learning_objectives_json, requirements_json, completion_criteria_json
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertYt = db.prepare(`
    INSERT INTO youtube_videos (
      course_id, module_name, lesson_title, youtube_video_id, channel_name,
      duration, language, description, code_example, expected_output, notes_summary, sort_order
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMaterial = db.prepare(`
    INSERT INTO learning_materials (course_id, module_name, title, material_type, content_preview, uploaded_by)
    VALUES (?, ?, ?, ?, ?, ?)
  `);

  const courseIds = {};
  for (let i = 0; i < CATALOG_COURSES.length; i++) {
    const c = CATALOG_COURSES[i];
    const instId = instructorIds[i % instructorIds.length];
    const res = insertCourse.run(
      c.slug,
      c.title,
      c.category,
      c.level,
      c.description,
      c.duration,
      c.price_inr,
      c.original_price_inr,
      c.discount_percent,
      instId,
      c.live_schedule,
      c.thumbnail_gradient,
      c.language_tag,
      JSON.stringify(c.syllabus),
      JSON.stringify(c.weekly_schedule),
      JSON.stringify(c.recorded_lessons),
      JSON.stringify(c.learning_objectives || []),
      JSON.stringify(c.requirements || []),
      JSON.stringify(c.completion_criteria)
    );
    const cid = res.lastInsertRowid;
    courseIds[c.slug] = cid;

    c.recorded_lessons.forEach((les, idx) => {
      insertYt.run(
        cid,
        les.module_name,
        les.title,
        les.youtube_video_id || les.videoUrl || '',
        les.channel_name,
        les.duration,
        les.language || 'English',
        les.description,
        les.code_example || '',
        les.expected_output || '',
        les.notes_summary || '',
        idx + 1
      );
    });

    const firstLes = c.recorded_lessons[0];
    insertMaterial.run(
      cid,
      'Module 1: Introduction & Setup',
      `${c.title} — Complete Study Notes.pdf`,
      'PDF',
      `${c.title} Study Guide\n\nOverview: ${c.description}\n\nKey Syntax & Example:\n${firstLes?.code_example || ''}\n\nExpected Output:\n${firstLes?.expected_output || ''}`,
      instId
    );
    insertMaterial.run(
      cid,
      'Module 2: Core Syntax & Data Types',
      `${c.title} — Quick Revision Cheat Sheet.pdf`,
      'Cheat Sheet',
      `${c.title} Quick Revision Cheat Sheet\n\n1. Environment Setup & Core Syntax\n2. Variables, Types & Control Flow\n3. Functions, Collections & Error Handling\n\nStarter Snippet:\n${firstLes?.code_example || ''}`,
      instId
    );
    insertMaterial.run(
      cid,
      'Module 3: Practical Code Examples',
      `${c.slug}-starter-examples.txt`,
      'Code',
      `// ${c.title} — Verified Code Example\n${firstLes?.code_example || ''}\n\n/* Expected Output:\n${firstLes?.expected_output || ''}\n*/`,
      instId
    );
    insertMaterial.run(
      cid,
      'Module 4: Practice & Interview Prep',
      `${c.title} — Practice Exercises & Interview Q&A.pdf`,
      'Practice Questions',
      `${c.title} Practice Worksheet\n\nQ1. Explain the core architecture and use-cases of ${c.language_tag}.\nQ2. Write a small ${c.language_tag} program demonstrating functions and error handling.\nQ3. What are common debugging pitfalls in ${c.title}?\nQ4. Build a mini CLI/web project using ${c.language_tag}.`,
      instId
    );
  }

  // Demo payments & enrollments for Roushan Kumar (Python completed, HTML5 active)
  const insertPayment = db.prepare(`
    INSERT INTO payments (student_id, course_id, amount_inr, currency, verified, payment_method, razorpay_order_id, razorpay_payment_id, razorpay_signature, status, paid_at)
    VALUES (?, ?, ?, 'INR', 1, ?, ?, ?, ?, 'paid', datetime('now', '-14 days'))
  `);

  const pyPayId = insertPayment.run(
    studentId,
    courseIds['python'],
    3000,
    'UPI',
    'order_demo_py_1001',
    'pay_demo_py_1001',
    'verified_demo_sig_1001'
  ).lastInsertRowid;

  const htmlPayId = insertPayment.run(
    studentId,
    courseIds['html5'],
    2500,
    'Debit Card',
    'order_demo_html_1002',
    'pay_demo_html_1002',
    'verified_demo_sig_1002'
  ).lastInsertRowid;

  const insertEnrollment = db.prepare(`
    INSERT INTO enrollments (student_id, course_id, payment_id, progress_percent, completed_lessons_json, status, enrolled_at, completed_at)
    VALUES (?, ?, ?, ?, ?, ?, datetime('now', '-14 days'), ?)
  `);

  insertEnrollment.run(
    studentId,
    courseIds['python'],
    pyPayId,
    100,
    JSON.stringify(['python-1', 'python-2', 'python-3']),
    'completed',
    new Date().toISOString()
  );

  insertEnrollment.run(
    studentId,
    courseIds['html5'],
    htmlPayId,
    50,
    JSON.stringify(['html5-1']),
    'active',
    null
  );

  // Live Classes
  const insertLiveClass = db.prepare(`
    INSERT INTO live_classes (course_id, instructor_id, title, topic, scheduled_at, duration_minutes, meeting_room, status, recording_url)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const now = Date.now();
  const inTwoHours = new Date(now + 2 * 3600 * 1000).toISOString();
  const tomorrow = new Date(now + 24 * 3600 * 1000).toISOString();
  const inThreeDays = new Date(now + 72 * 3600 * 1000).toISOString();
  const yesterday = new Date(now - 24 * 3600 * 1000).toISOString();

  const lc1Id = insertLiveClass.run(
    courseIds['python'],
    inst1Id,
    'Python Live Workshop: Building REST API Clients',
    'Working with requests, JSON parsing, error handling, and CLI formatting',
    inTwoHours,
    90,
    'Courseera-Python-Live-101',
    'live',
    ''
  ).lastInsertRowid;

  insertLiveClass.run(
    courseIds['html5'],
    inst1Id,
    'HTML5 Semantic Forms & Accessibility Live Session',
    'Building accessible forms, validation, and ARIA landmarks',
    tomorrow,
    75,
    'Courseera-HTML5-Live-202',
    'upcoming',
    ''
  );

  insertLiveClass.run(
    courseIds['full-stack-development'],
    inst1Id,
    'Full Stack Architecture: React + Express + SQL',
    'End-to-end authentication and protected API routes',
    inThreeDays,
    90,
    'Courseera-FullStack-Live-303',
    'upcoming',
    ''
  );

  insertLiveClass.run(
    courseIds['python'],
    inst1Id,
    'Python OOP & Decorators (Recorded)',
    'Classes, inheritance, dunder methods, and practical decorators',
    yesterday,
    85,
    'Courseera-Python-Rec-100',
    'completed',
    '/api/videos/lesson-1.mp4'
  );

  db.prepare(`
    INSERT INTO live_questions (live_class_id, user_id, question, answer, is_answered)
    VALUES (?, ?, ?, ?, 1)
  `).run(
    lc1Id,
    studentId,
    'Should we use response.raise_for_status() before parsing JSON in Python requests?',
    'Yes! Calling response.raise_for_status() ensures HTTP 4xx/5xx errors raise an HTTPError cleanly before response.json().'
  );

  // Weekly Tests
  const insertTest = db.prepare(`
    INSERT INTO weekly_tests (course_id, week_number, title, description, duration_minutes, passing_score, questions_json, scheduled_date, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const pyTestId = insertTest.run(
    courseIds['python'],
    1,
    'Week 1 Assessment: Python Basics & Data Structures',
    'Covers variables, loops, functions, lists, tuples, and a short coding challenge.',
    30,
    60,
    JSON.stringify([
      {
        id: 'q1',
        type: 'mcq',
        prompt: 'What is the output of len({1, 2, 2, 3, 3, 3}) in Python?',
        options: ['6', '3', '2', 'TypeError'],
        correctIndex: 1,
        points: 25,
      },
      {
        id: 'q2',
        type: 'mcq',
        prompt: 'Which keyword is used to handle exceptions in Python?',
        options: ['catch', 'except', 'handle', 'rescue'],
        correctIndex: 1,
        points: 25,
      },
      {
        id: 'q3',
        type: 'true_false',
        prompt: 'In Python, a tuple is immutable after creation.',
        options: ['True', 'False'],
        correctIndex: 0,
        points: 25,
      },
      {
        id: 'q4',
        type: 'programming',
        prompt: 'Write a Python function `sum_even(nums)` that returns the sum of all even numbers in a list.',
        starterCode: 'def sum_even(nums):\n    # Write your code here\n    pass',
        expectedKeywords: ['def sum_even', 'return', '% 2 == 0'],
        points: 25,
      },
    ]),
    new Date(now + 48 * 3600 * 1000).toISOString().slice(0, 10),
    inst1Id
  ).lastInsertRowid;

  insertTest.run(
    courseIds['html5'],
    1,
    'Week 1 Quiz: Semantic HTML5',
    'Evaluate your understanding of semantic tags and accessibility landmarks.',
    20,
    60,
    JSON.stringify([
      {
        id: 'hq1',
        type: 'mcq',
        prompt: 'Which HTML element represents the dominant content of the document body?',
        options: ['<section>', '<article>', '<main>', '<header>'],
        correctIndex: 2,
        points: 50,
      },
      {
        id: 'hq2',
        type: 'true_false',
        prompt: 'Every HTML5 page should have a <title> inside <head>.',
        options: ['True', 'False'],
        correctIndex: 0,
        points: 50,
      },
    ]),
    new Date(now + 72 * 3600 * 1000).toISOString().slice(0, 10),
    inst1Id
  );

  db.prepare(`
    INSERT INTO test_submissions (test_id, student_id, answers_json, objective_score, programming_score, total_score, max_score, percentage, passed, feedback)
    VALUES (?, ?, ?, 75, 25, 100, 100, 100, 1, 'Excellent mastery of Python collections and clean function logic!')
  `).run(
    pyTestId,
    studentId,
    JSON.stringify({ q1: 1, q2: 1, q3: 0, q4: 'def sum_even(nums):\n    return sum(n for n in nums if n % 2 == 0)' })
  );

  // Assignments
  const insertAssignment = db.prepare(`
    INSERT INTO assignments (course_id, week_number, title, description, instructions, due_date, max_marks, created_by)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const pyAssignId = insertAssignment.run(
    courseIds['python'],
    2,
    'Build a CLI Expense Tracker & Number Guessing Game',
    'Create a command-line expense tracker that saves transactions to a JSON file and prints category totals.',
    'Include functions for add_expense, list_expenses, and category_summary. Handle invalid numeric input gracefully.',
    new Date(now + 5 * 24 * 3600 * 1000).toISOString().slice(0, 10),
    100,
    inst1Id
  ).lastInsertRowid;

  insertAssignment.run(
    courseIds['html5'],
    1,
    'Semantic Portfolio Landing Page',
    'Build an accessible HTML5 landing page with header, nav, main, article, and contact form.',
    'Use semantic HTML5 tags and proper form labels.',
    new Date(now + 6 * 24 * 3600 * 1000).toISOString().slice(0, 10),
    100,
    inst1Id
  );

  db.prepare(`
    INSERT INTO assignment_submissions (assignment_id, student_id, submission_text, code_snippet, repo_or_link, marks, feedback, status, graded_at)
    VALUES (?, ?, ?, ?, ?, 94, 'Clean JSON persistence and great error handling on non-numeric amounts.', 'graded', datetime('now', '-2 days'))
  `).run(
    pyAssignId,
    studentId,
    'Implemented CLI expense tracker with JSON file persistence and category breakdown.',
    'import json\n\ndef add_expense(items, title, amount):\n    items.append({"title": title, "amount": float(amount)})\n    return items',
    'local://projects/python-expense-tracker'
  );

  db.prepare(`
    INSERT INTO certificates (certificate_uid, student_id, course_id, instructor_name, completion_date)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    'CC-2026-PY-1001',
    studentId,
    courseIds['python'],
    'Meera Krishnan',
    new Date().toISOString().slice(0, 10)
  );

  const insertNotif = db.prepare(`
    INSERT INTO notifications (user_id, title, message, type)
    VALUES (?, ?, ?, ?)
  `);
  insertNotif.run(
    studentId,
    'Live Class Starting Soon',
    'Python Live Workshop: Building REST API Clients is live now with Meera Krishnan.',
    'class'
  );
  insertNotif.run(
    studentId,
    'Certificate Issued!',
    'Congratulations! Your certificate CC-2026-PY-1001 for Python Programming is ready to download.',
    'certificate'
  );

  db.prepare(`
    INSERT INTO reviews (course_id, student_id, rating, comment)
    VALUES (?, ?, 5, 'Best Python course for beginners! Real YouTube lessons, PDF notes, and weekly tests helped me build confidence.')
  `).run(courseIds['python'], studentId);
  db.prepare('UPDATE courses SET rating_avg = 5.0, review_count = 1 WHERE id = ?').run(courseIds['python']);

  // Seed Gamification XP, Streaks & Badges for Roushan Kumar
  db.prepare("UPDATE users SET xp_points = 180, streak_days = 4, last_active_date = date('now') WHERE id = ?").run(studentId);
  db.prepare("INSERT INTO user_badges (user_id, badge_key, title, description) VALUES (?, 'first_steps', 'First Steps', 'Earned your first 20 XP')").run(studentId);
  db.prepare("INSERT INTO user_badges (user_id, badge_key, title, description) VALUES (?, 'code_warrior', 'Code Warrior', 'Reached 150+ XP across lessons and tests')").run(studentId);
  db.prepare("INSERT INTO user_badges (user_id, badge_key, title, description) VALUES (?, 'streak_3', '3-Day Streak', 'Maintained a 3-day learning streak')").run(studentId);
  db.prepare("INSERT INTO user_activity (user_id, activity_date, activity_type, xp_earned) VALUES (?, date('now'), 'lesson', 60)").run(studentId);
  db.prepare("INSERT INTO user_activity (user_id, activity_date, activity_type, xp_earned) VALUES (?, date('now', '-1 day'), 'test', 80)").run(studentId);
  db.prepare("INSERT INTO user_activity (user_id, activity_date, activity_type, xp_earned) VALUES (?, date('now', '-2 days'), 'assignment', 40)").run(studentId);

  // Seed Daily Coding Challenges (JavaScript, Python, C, C++, Java)
  const insertChallenge = db.prepare(`
    INSERT INTO daily_challenges (title, difficulty, language, prompt, starter_code, test_cases_json, hint, solution_code, xp_reward)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  insertChallenge.run(
    'Sum of Even Numbers',
    'Easy',
    'JavaScript',
    'Write a function `solve(arr)` that returns the sum of all even integers in the array `arr`.',
    'function solve(arr) {\n  // Return sum of even numbers\n  return 0;\n}',
    JSON.stringify([
      { input: [1, 2, 3, 4, 6], expected: 12 },
      { input: [5, 7, 9], expected: 0 },
      { input: [10, 20], expected: 30 },
    ]),
    'Use arr.filter(n => n % 2 === 0).reduce((a, b) => a + b, 0)',
    'function solve(arr) {\n  return arr.filter(n => n % 2 === 0).reduce((a, b) => a + b, 0);\n}',
    50
  );

  insertChallenge.run(
    'Reverse a String',
    'Easy',
    'Python',
    'Write a Python function `solve(s)` that returns the reversed version of string `s`.',
    'def solve(s):\n    # Write your Python solution\n    return ""',
    JSON.stringify([
      { input: 'codecraft', expected: 'tfarcedoc' },
      { input: 'python', expected: 'nohtyp' },
    ]),
    'Use Python slicing: s[::-1]',
    'def solve(s):\n    return s[::-1]',
    50
  );

  insertChallenge.run(
    'Find Maximum Element',
    'Medium',
    'C++',
    'Write a C++ function `int solve(vector<int>& nums)` that returns the largest element in `nums`.',
    '#include <vector>\nint solve(std::vector<int>& nums) {\n    // Your code here\n    return 0;\n}',
    JSON.stringify([
      { input: [3, 9, 2, 7], expected: 9 },
      { input: [-5, -1, -10], expected: -1 },
    ]),
    'Track maxVal = nums[0] and iterate through the vector.',
    'int solve(std::vector<int>& nums) {\n    int m = nums[0];\n    for (int x : nums) if (x > m) m = x;\n    return m;\n}',
    60
  );

  insertChallenge.run(
    'Count Vowels in String',
    'Easy',
    'Java',
    'Write a Java method `public static int solve(String s)` that counts vowels (a,e,i,o,u) in `s`.',
    'public class Solution {\n  public static int solve(String s) {\n    return 0;\n  }\n}',
    JSON.stringify([
      { input: 'programming', expected: 3 },
      { input: 'java', expected: 2 },
    ]),
    'Loop through s.toLowerCase().toCharArray() and check "aeiou".indexOf(c) != -1.',
    'public static int solve(String s) {\n  int count = 0;\n  for (char c : s.toLowerCase().toCharArray()) if ("aeiou".indexOf(c) != -1) count++;\n  return count;\n}',
    50
  );

  insertChallenge.run(
    'Factorial Calculation',
    'Easy',
    'C',
    'Write a C function `long solve(int n)` that returns n! (factorial of n).',
    'long solve(int n) {\n    // Write your C code\n    return 1;\n}',
    JSON.stringify([
      { input: 5, expected: 120 },
      { input: 0, expected: 1 },
    ]),
    'Multiply res *= i for i from 2 to n.',
    'long solve(int n) {\n    long res = 1;\n    for (int i = 2; i <= n; i++) res *= i;\n    return res;\n}',
    50
  );

  // Seed Interactive Quizzes (MCQ, Fill-in-the-Blank, Debugging, Output Prediction)
  db.prepare(`
    INSERT INTO interactive_quizzes (title, category, questions_json, xp_reward)
    VALUES (?, ?, ?, ?)
  `).run(
    'Python & JavaScript Mastery Quiz',
    'Programming Languages',
    JSON.stringify([
      {
        id: 'iq1',
        type: 'mcq',
        prompt: 'Which HTTP status code indicates an unauthorized request?',
        options: ['200', '401', '404', '500'],
        correctIndex: 1,
        explanation: 'HTTP 401 Unauthorized indicates missing or invalid authentication credentials.',
      },
      {
        id: 'iq2',
        type: 'fill_blank',
        prompt: 'In Python, the keyword used to define a function is ____.',
        answer: 'def',
        explanation: 'Python functions are declared using the `def` keyword followed by the function name.',
      },
      {
        id: 'iq3',
        type: 'debugging',
        prompt: 'Spot the bug: `const x = 10; x = 20; console.log(x);` — Why does this fail?',
        options: [
          'const variables cannot be reassigned',
          'console.log requires parentheses',
          'Missing semicolon',
          'Numbers cannot be 20',
        ],
        correctIndex: 0,
        explanation: 'Variables declared with `const` cannot be reassigned; use `let` if reassignment is needed.',
      },
      {
        id: 'iq4',
        type: 'output_prediction',
        prompt: 'What is the output of `print(2 ** 3)` in Python?',
        options: ['6', '8', '9', '5'],
        correctIndex: 1,
        explanation: 'The `**` operator performs exponentiation in Python: 2 raised to the power 3 equals 8.',
      },
    ]),
    40
  );

  // Seed Community Forum Post & Reply
  const fpId = db.prepare(`
    INSERT INTO forum_posts (user_id, title, body, code_snippet, tag, is_pinned)
    VALUES (?, ?, ?, ?, ?, 1)
  `).run(
    studentId,
    'Best way to handle async/await errors in Express?',
    'Should I wrap every async route in try/catch or use a helper?',
    'app.get("/api/data", async (req, res) => {\n  try { /* ... */ } catch (e) { res.status(500).json({ error: e.message }); }\n});',
    'Node.js'
  ).lastInsertRowid;

  db.prepare(`
    INSERT INTO forum_replies (post_id, user_id, body)
    VALUES (?, ?, ?)
  `).run(
    fpId,
    inst1Id,
    'Great question! Wrapping async handlers with try/catch (or an asyncHandler utility) ensures unhandled rejections never crash your Express server.'
  );

  // Seed Live Poll & Chat on Live Class 1
  db.prepare(`
    INSERT INTO live_polls (live_class_id, created_by, question, options_json)
    VALUES (?, ?, ?, ?)
  `).run(
    lc1Id,
    inst1Id,
    'Which topic should we cover in the bonus workshop this Sunday?',
    JSON.stringify(['REST APIs with Python', 'React Hooks Deep Dive', 'SQL Query Optimization'])
  );

  db.prepare(`
    INSERT INTO live_chat_messages (live_class_id, user_id, message)
    VALUES (?, ?, ?)
  `).run(lc1Id, inst1Id, 'Welcome everyone! Drop your questions in chat or Q&A anytime.');

  // Seed Project Showcase
  db.prepare(`
    INSERT INTO showcase_projects (user_id, title, description, tech_stack, screenshot_url, repo_url)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(
    studentId,
    'CLI Expense Tracker & Budget Analyzer',
    'Built during Python Module 9: tracks daily expenses in JSON and prints category breakdowns.',
    'Python, JSON, CLI',
    '',
    'local://projects/python-expense-tracker'
  );
}

if (process.argv[1] && process.argv[1].endsWith('seed.js')) {
  seedDatabase({ force: true });
  console.log('Database seeded successfully with', CATALOG_COURSES.length, 'courses.');
}
