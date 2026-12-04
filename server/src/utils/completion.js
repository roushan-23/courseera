import crypto from 'node:crypto';
import { getDb } from '../db/database.js';

/**
 * Evaluates whether a student satisfies all completion criteria for a course:
 * 1. Enrolled in the course
 * 2. Completed >= minLessonsPercent of recorded lessons
 * 3. Passed >= minTestsPassed weekly tests (or all available if fewer exist)
 * 4. Graded >= minAssignmentsGraded assignments (or all available if fewer exist)
 */
export function evaluateCourseCompletion(studentId, courseId) {
  const db = getDb();

  const enrollment = db
    .prepare('SELECT * FROM enrollments WHERE student_id = ? AND course_id = ?')
    .get(studentId, courseId);

  if (!enrollment) {
    return { eligible: false, reason: 'Student is not enrolled in this course.' };
  }

  const course = db.prepare('SELECT * FROM courses WHERE id = ?').get(courseId);
  if (!course) {
    return { eligible: false, reason: 'Course not found.' };
  }

  const criteria = JSON.parse(
    course.completion_criteria_json || '{"minLessonsPercent":75,"minTestsPassed":1,"minAssignmentsGraded":1}'
  );

  const totalTests = db
    .prepare('SELECT COUNT(*) as count FROM weekly_tests WHERE course_id = ?')
    .get(courseId).count;

  const passedTests = db
    .prepare(`
      SELECT COUNT(*) as count
      FROM test_submissions ts
      JOIN weekly_tests wt ON wt.id = ts.test_id
      WHERE ts.student_id = ? AND wt.course_id = ? AND ts.passed = 1
    `)
    .get(studentId, courseId).count;

  const totalAssignments = db
    .prepare('SELECT COUNT(*) as count FROM assignments WHERE course_id = ?')
    .get(courseId).count;

  const gradedAssignments = db
    .prepare(`
      SELECT COUNT(*) as count
      FROM assignment_submissions asub
      JOIN assignments a ON a.id = asub.assignment_id
      WHERE asub.student_id = ? AND a.course_id = ? AND asub.status = 'graded'
    `)
    .get(studentId, courseId).count;

  const requiredTests = Math.min(criteria.minTestsPassed ?? 1, totalTests);
  const requiredAssignments = Math.min(criteria.minAssignmentsGraded ?? 1, totalAssignments);
  const requiredLessons = criteria.minLessonsPercent ?? 75;

  const checks = {
    lessonsProgress: enrollment.progress_percent,
    requiredLessons,
    lessonsMet: enrollment.progress_percent >= requiredLessons,
    passedTests,
    requiredTests,
    testsMet: passedTests >= requiredTests,
    gradedAssignments,
    requiredAssignments,
    assignmentsMet: gradedAssignments >= requiredAssignments,
  };

  const eligible = checks.lessonsMet && checks.testsMet && checks.assignmentsMet;

  let reason = 'All completion criteria met.';
  if (!checks.lessonsMet) {
    reason = `Complete at least ${requiredLessons}% of lessons (currently ${enrollment.progress_percent}%).`;
  } else if (!checks.testsMet) {
    reason = `Pass at least ${requiredTests} weekly test(s) (currently ${passedTests}).`;
  } else if (!checks.assignmentsMet) {
    reason = `Have at least ${requiredAssignments} assignment(s) graded (currently ${gradedAssignments}).`;
  }

  return { eligible, reason, checks, enrollment, course };
}

/**
 * Generates a unique certificate ID and inserts a certificate record if eligible.
 */
export function issueCertificateIfEligible(studentId, courseId) {
  const db = getDb();
  const existing = db
    .prepare('SELECT * FROM certificates WHERE student_id = ? AND course_id = ?')
    .get(studentId, courseId);

  if (existing) {
    return { issued: true, certificate: existing, alreadyExists: true };
  }

  const evaluation = evaluateCourseCompletion(studentId, courseId);
  if (!evaluation.eligible) {
    return { issued: false, reason: evaluation.reason, checks: evaluation.checks };
  }

  const instructor = evaluation.course.instructor_id
    ? db.prepare('SELECT name FROM users WHERE id = ?').get(evaluation.course.instructor_id)
    : null;

  const tag = (evaluation.course.language_tag || 'CC')
    .replace(/[^A-Za-z]/g, '')
    .toUpperCase()
    .slice(0, 3) || 'CC';
  const year = new Date().getFullYear();
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  const certificateUid = `CC-${year}-${tag}-${rand}`;
  const completionDate = new Date().toISOString().slice(0, 10);

  db.prepare(`
    UPDATE enrollments SET status = 'completed', completed_at = datetime('now')
    WHERE student_id = ? AND course_id = ?
  `).run(studentId, courseId);

  const res = db
    .prepare(`
      INSERT INTO certificates (certificate_uid, student_id, course_id, instructor_name, completion_date)
      VALUES (?, ?, ?, ?, ?)
    `)
    .run(
      certificateUid,
      studentId,
      courseId,
      instructor?.name || 'Courseera Faculty',
      completionDate
    );

  db.prepare(`
    INSERT INTO notifications (user_id, title, message, type)
    VALUES (?, ?, ?, 'certificate')
  `).run(
    studentId,
    'Certificate Earned!',
    `Your certificate ${certificateUid} for ${evaluation.course.title} is now available.`
  );

  const cert = db.prepare('SELECT * FROM certificates WHERE id = ?').get(res.lastInsertRowid);
  return { issued: true, certificate: cert, alreadyExists: false };
}
