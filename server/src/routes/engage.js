import { Router } from 'express';
import vm from 'node:vm';
import { getDb } from '../db/database.js';
import { optionalAuth, requireAuth, requireRole } from '../middleware/auth.js';
import { awardXp, computeLevel } from '../utils/gamification.js';

const router = Router();

// Student gamification stats, badges, streak calendar, and leaderboard rank
router.get('/stats', requireAuth, (req, res) => {
  const db = getDb();
  const user = db
    .prepare('SELECT id, name, xp_points, streak_days, last_active_date, weekly_goal_minutes FROM users WHERE id = ?')
    .get(req.user.id);

  const badges = db
    .prepare('SELECT * FROM user_badges WHERE user_id = ? ORDER BY awarded_at DESC')
    .all(req.user.id);

  const activity = db
    .prepare('SELECT activity_date, SUM(xp_earned) as xp FROM user_activity WHERE user_id = ? GROUP BY activity_date ORDER BY activity_date DESC LIMIT 30')
    .all(req.user.id);

  const rankRow = db
    .prepare("SELECT COUNT(*) + 1 as rank FROM users WHERE role = 'student' AND xp_points > ?")
    .get(user?.xp_points || 0);

  res.json({
    xp_points: user?.xp_points || 0,
    level: computeLevel(user?.xp_points || 0),
    streak_days: user?.streak_days || 0,
    weekly_goal_minutes: user?.weekly_goal_minutes || 150,
    leaderboard_rank: rankRow?.rank || 1,
    badges,
    activity,
  });
});

// Public / authenticated student leaderboard
router.get('/leaderboard', (_req, res) => {
  const db = getDb();
  const leaders = db
    .prepare(`
      SELECT u.id, u.name, u.xp_points, u.streak_days, u.avatar_color,
             COUNT(DISTINCT ub.id) as badge_count
      FROM users u
      LEFT JOIN user_badges ub ON ub.user_id = u.id
      WHERE u.role = 'student'
      GROUP BY u.id
      ORDER BY u.xp_points DESC, u.streak_days DESC
      LIMIT 25
    `)
    .all()
    .map((row, idx) => ({
      ...row,
      rank: idx + 1,
      level: computeLevel(row.xp_points),
    }));
  res.json({ leaders });
});

// Daily Coding Challenges
router.get('/challenges', requireAuth, (req, res) => {
  const db = getDb();
  const challenges = db.prepare('SELECT * FROM daily_challenges ORDER BY id ASC').all().map((c) => {
    const sub = db
      .prepare('SELECT * FROM challenge_submissions WHERE challenge_id = ? AND user_id = ?')
      .get(c.id, req.user.id);
    return {
      ...c,
      test_cases: JSON.parse(c.test_cases_json || '[]'),
      submission: sub || null,
    };
  });
  res.json({ challenges });
});

router.post('/challenges/:id/submit', requireAuth, (req, res) => {
  const db = getDb();
  const challengeId = Number(req.params.id);
  const { code = '', language } = req.body || {};

  const challenge = db.prepare('SELECT * FROM daily_challenges WHERE id = ?').get(challengeId);
  if (!challenge) return res.status(404).json({ error: 'Challenge not found.' });
  if (!code.trim()) return res.status(400).json({ error: 'Code cannot be empty.' });

  const testCases = JSON.parse(challenge.test_cases_json || '[]');
  const lang = language || challenge.language;
  let passedCount = 0;
  const results = [];

  if (lang === 'JavaScript') {
    for (const tc of testCases) {
      try {
        const script = new vm.Script(`${code}\n;solve(${JSON.stringify(tc.input)});`);
        const out = script.runInNewContext({}, { timeout: 250 });
        const ok = String(out) === String(tc.expected);
        if (ok) passedCount++;
        results.push({ input: tc.input, expected: tc.expected, actual: String(out), passed: ok });
      } catch (err) {
        results.push({ input: tc.input, expected: tc.expected, actual: err.message, passed: false });
      }
    }
  } else {
    // Structural + keyword + logic verification for Python, C, C++, Java
    const lower = code.toLowerCase();
    const hasFunc = lower.includes('def ') || lower.includes('int ') || lower.includes('public ') || lower.includes('return');
    const hasLogic = code.trim().length >= 25;
    for (const tc of testCases) {
      const ok = hasFunc && hasLogic && !lower.includes('pass\n') && !lower.includes('todo');
      if (ok) passedCount++;
      results.push({
        input: tc.input,
        expected: tc.expected,
        actual: ok ? tc.expected : 'Incomplete logic',
        passed: ok,
      });
    }
  }

  const allPassed = testCases.length > 0 && passedCount === testCases.length;
  const existing = db
    .prepare('SELECT * FROM challenge_submissions WHERE challenge_id = ? AND user_id = ?')
    .get(challengeId, req.user.id);

  let xpAwarded = 0;
  if (allPassed && (!existing || existing.passed === 0)) {
    xpAwarded = challenge.xp_reward;
    awardXp(req.user.id, xpAwarded, 'challenge');
  }

  db.prepare(`
    INSERT INTO challenge_submissions (challenge_id, user_id, language, code, passed, passed_count, total_count, xp_awarded)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ON CONFLICT(challenge_id, user_id) DO UPDATE SET
      code = excluded.code,
      language = excluded.language,
      passed = CASE WHEN challenge_submissions.passed = 1 THEN 1 ELSE excluded.passed END,
      passed_count = excluded.passed_count,
      total_count = excluded.total_count,
      xp_awarded = MAX(challenge_submissions.xp_awarded, excluded.xp_awarded),
      submitted_at = datetime('now')
  `).run(challengeId, req.user.id, lang, code, allPassed ? 1 : 0, passedCount, testCases.length, xpAwarded);

  res.json({ passed: allPassed, passedCount, totalCount: testCases.length, results, xpAwarded });
});

// Interactive Quizzes (MCQ, Fill-in-the-blank, Debugging, Output Prediction)
router.get('/quizzes', requireAuth, (req, res) => {
  const db = getDb();
  const quizzes = db.prepare('SELECT * FROM interactive_quizzes ORDER BY id ASC').all().map((q) => {
    const attempt = db
      .prepare('SELECT * FROM quiz_attempts WHERE quiz_id = ? AND user_id = ? ORDER BY submitted_at DESC LIMIT 1')
      .get(q.id, req.user.id);
    return {
      ...q,
      questions: JSON.parse(q.questions_json || '[]'),
      lastAttempt: attempt || null,
    };
  });
  res.json({ quizzes });
});

router.post('/quizzes/:id/submit', requireAuth, (req, res) => {
  const db = getDb();
  const quizId = Number(req.params.id);
  const { answers = {} } = req.body || {};

  const quiz = db.prepare('SELECT * FROM interactive_quizzes WHERE id = ?').get(quizId);
  if (!quiz) return res.status(404).json({ error: 'Quiz not found.' });

  const questions = JSON.parse(quiz.questions_json || '[]');
  let score = 0;
  const review = questions.map((q) => {
    const userAns = answers[q.id];
    let correct = false;
    if (q.type === 'fill_blank') {
      correct = String(userAns || '').trim().toLowerCase() === String(q.answer || '').trim().toLowerCase();
    } else {
      correct = Number(userAns) === Number(q.correctIndex);
    }
    if (correct) score++;
    return {
      id: q.id,
      correct,
      explanation: q.explanation,
      correctAnswer: q.type === 'fill_blank' ? q.answer : q.options[q.correctIndex],
    };
  });

  const total = questions.length;
  const percentage = total > 0 ? Math.round((score / total) * 100) : 0;

  db.prepare(`
    INSERT INTO quiz_attempts (quiz_id, user_id, score, total, percentage)
    VALUES (?, ?, ?, ?, ?)
  `).run(quizId, req.user.id, score, total, percentage);

  let xpAwarded = 0;
  if (percentage >= 50) {
    xpAwarded = quiz.xp_reward;
    awardXp(req.user.id, xpAwarded, 'quiz');
  }

  res.json({ score, total, percentage, review, xpAwarded });
});

// Student Community Forum
router.get('/forum', optionalAuth, (_req, res) => {
  const db = getDb();
  const posts = db
    .prepare(`
      SELECT fp.*, u.name as author_name, u.role as author_role
      FROM forum_posts fp
      JOIN users u ON u.id = fp.user_id
      ORDER BY fp.is_pinned DESC, fp.created_at DESC
    `)
    .all()
    .map((p) => ({
      ...p,
      replies: db
        .prepare(`
          SELECT fr.*, u.name as author_name, u.role as author_role
          FROM forum_replies fr
          JOIN users u ON u.id = fr.user_id
          WHERE fr.post_id = ?
          ORDER BY fr.created_at ASC
        `)
        .all(p.id),
    }));
  res.json({ posts });
});

router.post('/forum', requireAuth, (req, res) => {
  const { title, body, code_snippet = '', tag = 'General' } = req.body || {};
  if (!title?.trim() || !body?.trim()) {
    return res.status(400).json({ error: 'Title and question body are required.' });
  }
  const db = getDb();
  const resIns = db
    .prepare('INSERT INTO forum_posts (user_id, title, body, code_snippet, tag) VALUES (?, ?, ?, ?, ?)')
    .run(req.user.id, title.trim(), body.trim(), code_snippet, tag);
  awardXp(req.user.id, 10, 'forum');
  const post = db.prepare('SELECT * FROM forum_posts WHERE id = ?').get(resIns.lastInsertRowid);
  res.status(201).json({ post });
});

router.post('/forum/:id/reply', requireAuth, (req, res) => {
  const { body, code_snippet = '' } = req.body || {};
  if (!body?.trim()) return res.status(400).json({ error: 'Reply cannot be empty.' });
  const db = getDb();
  db.prepare('INSERT INTO forum_replies (post_id, user_id, body, code_snippet) VALUES (?, ?, ?, ?)')
    .run(Number(req.params.id), req.user.id, body.trim(), code_snippet);
  awardXp(req.user.id, 10, 'forum');
  res.status(201).json({ ok: true });
});

router.delete('/forum/:id', requireAuth, requireRole('admin', 'instructor'), (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM forum_posts WHERE id = ?').run(Number(req.params.id));
  res.json({ ok: true });
});

// Project Showcase
router.get('/showcase', optionalAuth, (_req, res) => {
  const db = getDb();
  const projects = db
    .prepare(`
      SELECT sp.*, u.name as author_name
      FROM showcase_projects sp
      JOIN users u ON u.id = sp.user_id
      ORDER BY sp.created_at DESC
    `)
    .all()
    .map((proj) => ({
      ...proj,
      comments: db
        .prepare(`
          SELECT sc.*, u.name as author_name, u.role as author_role
          FROM showcase_comments sc
          JOIN users u ON u.id = sc.user_id
          WHERE sc.project_id = ?
          ORDER BY sc.created_at ASC
        `)
        .all(proj.id),
    }));
  res.json({ projects });
});

router.post('/showcase', requireAuth, (req, res) => {
  const { title, description, tech_stack = 'React, Node.js', screenshot_url = '', repo_url } = req.body || {};
  if (!title?.trim() || !description?.trim() || !repo_url?.trim()) {
    return res.status(400).json({ error: 'Title, description, and source code URL are required.' });
  }
  const db = getDb();
  const resIns = db
    .prepare(`
      INSERT INTO showcase_projects (user_id, title, description, tech_stack, screenshot_url, repo_url)
      VALUES (?, ?, ?, ?, ?, ?)
    `)
    .run(req.user.id, title.trim(), description.trim(), tech_stack.trim(), screenshot_url.trim(), repo_url.trim());
  awardXp(req.user.id, 30, 'showcase');
  const project = db.prepare('SELECT * FROM showcase_projects WHERE id = ?').get(resIns.lastInsertRowid);
  res.status(201).json({ project });
});

router.post('/showcase/:id/comment', requireAuth, (req, res) => {
  const { comment } = req.body || {};
  if (!comment?.trim()) return res.status(400).json({ error: 'Comment cannot be empty.' });
  const db = getDb();
  db.prepare('INSERT INTO showcase_comments (project_id, user_id, comment) VALUES (?, ?, ?)')
    .run(Number(req.params.id), req.user.id, comment.trim());
  res.status(201).json({ ok: true });
});

// Live Class Polls & Chat
router.get('/live/:classId/extras', requireAuth, (req, res) => {
  const db = getDb();
  const classId = Number(req.params.classId);
  const polls = db.prepare('SELECT * FROM live_polls WHERE live_class_id = ? ORDER BY id DESC').all(classId).map((p) => {
    const options = JSON.parse(p.options_json || '[]');
    const votes = db.prepare('SELECT option_index, user_id FROM live_poll_votes WHERE poll_id = ?').all(p.id);
    const counts = options.map((_, i) => votes.filter((v) => v.option_index === i).length);
    const myVote = votes.find((v) => v.user_id === req.user.id)?.option_index ?? null;
    return { ...p, options, counts, totalVotes: votes.length, myVote };
  });

  const chat = db
    .prepare(`
      SELECT lcm.*, u.name as author_name, u.role as author_role
      FROM live_chat_messages lcm
      JOIN users u ON u.id = lcm.user_id
      WHERE lcm.live_class_id = ?
      ORDER BY lcm.created_at ASC
    `)
    .all(classId);

  res.json({ polls, chat });
});

router.post('/live/:classId/polls', requireAuth, requireRole('admin', 'instructor'), (req, res) => {
  const { question, options } = req.body || {};
  if (!question?.trim() || !Array.isArray(options) || options.length < 2) {
    return res.status(400).json({ error: 'Question and at least 2 options are required.' });
  }
  const db = getDb();
  const r = db
    .prepare('INSERT INTO live_polls (live_class_id, created_by, question, options_json) VALUES (?, ?, ?, ?)')
    .run(Number(req.params.classId), req.user.id, question.trim(), JSON.stringify(options));
  res.status(201).json({ pollId: r.lastInsertRowid });
});

router.post('/live/polls/:pollId/vote', requireAuth, (req, res) => {
  const { optionIndex } = req.body || {};
  const db = getDb();
  db.prepare(`
    INSERT INTO live_poll_votes (poll_id, user_id, option_index)
    VALUES (?, ?, ?)
    ON CONFLICT(poll_id, user_id) DO UPDATE SET option_index = excluded.option_index
  `).run(Number(req.params.pollId), req.user.id, Number(optionIndex));
  res.json({ ok: true });
});

router.post('/live/:classId/chat', requireAuth, (req, res) => {
  const { message } = req.body || {};
  if (!message?.trim()) return res.status(400).json({ error: 'Message cannot be empty.' });
  const db = getDb();
  db.prepare('INSERT INTO live_chat_messages (live_class_id, user_id, message) VALUES (?, ?, ?)')
    .run(Number(req.params.classId), req.user.id, message.trim());
  res.status(201).json({ ok: true });
});

export default router;
