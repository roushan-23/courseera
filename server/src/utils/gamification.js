import { getDb } from '../db/database.js';

export function computeLevel(xp) {
  return Math.floor(Number(xp || 0) / 100) + 1;
}

/**
 * Awards XP, updates daily learning streak, logs activity, and unlocks badges.
 */
export function awardXp(userId, xp, activityType) {
  if (!userId || !xp) return null;
  const db = getDb();
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400 * 1000).toISOString().slice(0, 10);

  const user = db.prepare('SELECT id, xp_points, streak_days, last_active_date FROM users WHERE id = ?').get(userId);
  if (!user) return null;

  let newStreak = user.streak_days || 0;
  if (user.last_active_date === yesterday) {
    newStreak += 1;
  } else if (user.last_active_date !== today) {
    newStreak = 1;
  }

  const newXp = (user.xp_points || 0) + Number(xp);
  db.prepare(`
    UPDATE users SET xp_points = ?, streak_days = ?, last_active_date = ? WHERE id = ?
  `).run(newXp, newStreak, today, userId);

  db.prepare(`
    INSERT INTO user_activity (user_id, activity_date, activity_type, xp_earned)
    VALUES (?, ?, ?, ?)
    ON CONFLICT(user_id, activity_date, activity_type) DO UPDATE SET
      xp_earned = xp_earned + excluded.xp_earned
  `).run(userId, today, activityType, Number(xp));

  // Unlock milestone badges
  const unlockBadge = (key, title, desc) => {
    db.prepare(`
      INSERT OR IGNORE INTO user_badges (user_id, badge_key, title, description)
      VALUES (?, ?, ?, ?)
    `).run(userId, key, title, desc);
  };

  if (newXp >= 20) unlockBadge('first_steps', 'First Steps', 'Earned your first 20 XP on Courseera');
  if (newXp >= 150) unlockBadge('code_warrior', 'Code Warrior', 'Reached 150+ XP across lessons, challenges, and quizzes');
  if (newXp >= 400) unlockBadge('master_coder', 'Master Coder', 'Reached 400+ XP and Level 5');
  if (newStreak >= 3) unlockBadge('streak_3', '3-Day Streak', 'Maintained a 3-day consecutive learning streak');
  if (activityType === 'challenge') unlockBadge('challenger', 'Daily Challenger', 'Solved a Daily Coding Challenge');
  if (activityType === 'quiz') unlockBadge('quiz_ace', 'Quiz Ace', 'Completed an Interactive Quiz');
  if (activityType === 'showcase') unlockBadge('builder', 'Project Builder', 'Shared a project in the Student Showcase');

  return { xp_points: newXp, level: computeLevel(newXp), streak_days: newStreak };
}
