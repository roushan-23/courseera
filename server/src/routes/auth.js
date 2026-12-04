import { Router } from 'express';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { getDb } from '../db/database.js';
import { requireAuth, signToken } from '../middleware/auth.js';

const router = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const INDIAN_PHONE_RE = /^(\+91[\s-]?)?[6-9]\d{9}$/;
const IS_PROD = process.env.NODE_ENV === 'production';

function sanitizeUser(row) {
  if (!row) return null;
  const {
    password_hash: _,
    verification_token: __,
    reset_token: ___,
    reset_token_expires: ____,
    ...safe
  } = row;
  return safe;
}

router.post('/register', (req, res) => {
  try {
    const {
      name,
      email,
      password,
      confirmPassword,
      phone = '',
      termsAccepted,
    } = req.body || {};

    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
    }
    if (!email || !EMAIL_RE.test(email.trim())) {
      return res.status(400).json({ error: 'Please provide a valid email address.' });
    }
    const cleanPhone = String(phone).replace(/\s+/g, '');
    if (!INDIAN_PHONE_RE.test(cleanPhone)) {
      return res.status(400).json({ error: 'Please enter a valid 10-digit Indian mobile number (+91).' });
    }
    if (!password || typeof password !== 'string' || password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ error: 'Passwords do not match.' });
    }
    if (termsAccepted === false) {
      return res.status(400).json({ error: 'You must accept the Terms & Conditions and Privacy Policy.' });
    }

    const db = getDb();
    const normalizedEmail = email.trim().toLowerCase();
    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalizedEmail);
    if (existing) {
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const formattedPhone = cleanPhone.startsWith('+91') ? cleanPhone : `+91${cleanPhone}`;
    const passwordHash = bcrypt.hashSync(password, 10);
    const verificationToken = crypto.randomBytes(24).toString('hex');
    const colors = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899'];
    const avatarColor = colors[Math.floor(Math.random() * colors.length)];

    // Public registration strictly creates 'student' accounts only
    const result = db
      .prepare(`
        INSERT INTO users (
          name, email, password_hash, role, phone, avatar_color,
          email_verified, verification_token, auth_provider
        )
        VALUES (?, ?, ?, 'student', ?, ?, 0, ?, 'local')
      `)
      .run(name.trim(), normalizedEmail, passwordHash, formattedPhone, avatarColor, verificationToken);

    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(result.lastInsertRowid);
    const user = sanitizeUser(userRow);

    db.prepare(`
      INSERT INTO notifications (user_id, title, message, type)
      VALUES (?, 'Welcome to Courseera!', 'Verify your email and explore our INR courses (₹2,500 – ₹5,000).', 'class')
    `).run(user.id);

    const token = signToken(user, '7d');
    res.status(201).json({
      token,
      user,
      ...(IS_PROD ? {} : { verificationToken }),
    });
  } catch (err) {
    console.error('Register error:', err);
    res.status(500).json({ error: 'Registration failed.' });
  }
});

router.post('/verify-email', (req, res) => {
  const { token } = req.body || {};
  if (!token || typeof token !== 'string') {
    return res.status(400).json({ error: 'Verification token is required.' });
  }

  const db = getDb();
  const userRow = db
    .prepare('SELECT * FROM users WHERE verification_token = ?')
    .get(token.trim());

  if (!userRow) {
    return res.status(400).json({ error: 'Invalid or already used verification token.' });
  }

  db.prepare("UPDATE users SET email_verified = 1, verification_token = '' WHERE id = ?").run(userRow.id);
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(userRow.id);

  res.json({ verified: true, user: sanitizeUser(updated) });
});

router.post('/resend-verification', requireAuth, (req, res) => {
  const db = getDb();
  const token = crypto.randomBytes(24).toString('hex');
  db.prepare('UPDATE users SET verification_token = ? WHERE id = ?').run(token, req.user.id);
  res.json({
    ok: true,
    message: 'Verification link generated.',
    ...(IS_PROD ? {} : { verificationToken: token }),
  });
});

router.post('/login', (req, res) => {
  try {
    const { email, password, expectedRole, rememberMe = false } = req.body || {};
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }

    const db = getDb();
    const userRow = db
      .prepare('SELECT * FROM users WHERE email = ?')
      .get(email.trim().toLowerCase());

    if (!userRow || !bcrypt.compareSync(password, userRow.password_hash)) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    if (expectedRole && userRow.role !== expectedRole) {
      return res.status(403).json({
        error: `This portal is for ${expectedRole}s. Your account role is ${userRow.role}.`,
      });
    }

    const user = sanitizeUser(userRow);
    const token = signToken(user, rememberMe ? '30d' : '1d');
    res.json({ token, user });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed.' });
  }
});

router.post('/forgot-password', (req, res) => {
  const { email } = req.body || {};
  if (!email || !EMAIL_RE.test(email.trim())) {
    return res.status(400).json({ error: 'Please provide a valid email address.' });
  }

  const db = getDb();
  const userRow = db.prepare('SELECT id, email FROM users WHERE email = ?').get(email.trim().toLowerCase());

  if (!userRow) {
    // Do not leak user existence in production
    return res.json({
      ok: true,
      message: 'If an account exists with that email, a password reset link has been generated.',
    });
  }

  const resetToken = crypto.randomBytes(24).toString('hex');
  const expiresAt = new Date(Date.now() + 30 * 60 * 1000).toISOString();

  db.prepare('UPDATE users SET reset_token = ?, reset_token_expires = ? WHERE id = ?')
    .run(resetToken, expiresAt, userRow.id);

  res.json({
    ok: true,
    message: 'Password reset link generated (valid for 30 minutes).',
    ...(IS_PROD ? {} : { resetToken }),
  });
});

router.post('/reset-password', (req, res) => {
  const { token, newPassword, confirmPassword } = req.body || {};
  if (!token || !newPassword) {
    return res.status(400).json({ error: 'Reset token and new password are required.' });
  }
  if (newPassword.length < 8) {
    return res.status(400).json({ error: 'New password must be at least 8 characters.' });
  }
  if (confirmPassword !== undefined && newPassword !== confirmPassword) {
    return res.status(400).json({ error: 'Passwords do not match.' });
  }

  const db = getDb();
  const userRow = db.prepare('SELECT * FROM users WHERE reset_token = ?').get(token.trim());
  if (!userRow || !userRow.reset_token_expires || new Date(userRow.reset_token_expires) < new Date()) {
    return res.status(400).json({ error: 'Invalid or expired password reset token.' });
  }

  const hash = bcrypt.hashSync(newPassword, 10);
  db.prepare("UPDATE users SET password_hash = ?, reset_token = '', reset_token_expires = '' WHERE id = ?")
    .run(hash, userRow.id);

  res.json({ ok: true, message: 'Password has been reset successfully. You can now log in.' });
});

// Google OAuth 2.0: returns real Google consent URL when configured, or signals local auto-login
router.get('/google/start', (req, res) => {
  const clientId = process.env.GOOGLE_CLIENT_ID || '';
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET || '';
  const redirectUri = process.env.GOOGLE_REDIRECT_URI || `${process.env.CLIENT_URL || 'http://localhost:5174'}/auth/google/callback`;

  if (clientId && clientSecret) {
    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      access_type: 'offline',
      prompt: 'select_account',
    });
    return res.json({
      configured: true,
      url: `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`,
    });
  }

  return res.json({ configured: false });
});

// Exchanges real Google OAuth authorization code for user info
router.post('/google/callback', async (req, res) => {
  try {
    const { code } = req.body || {};
    const clientId = process.env.GOOGLE_CLIENT_ID || '';
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET || '';
    const redirectUri = process.env.GOOGLE_REDIRECT_URI || `${process.env.CLIENT_URL || 'http://localhost:5174'}/auth/google/callback`;

    if (!code || !clientId || !clientSecret) {
      return res.status(400).json({ error: 'Missing Google OAuth code or server credentials.' });
    }

    const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
    });

    if (!tokenResp.ok) {
      return res.status(401).json({ error: 'Failed to exchange Google authorization code.' });
    }

    const tokenData = await tokenResp.json();
    const userInfoResp = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userInfoResp.ok) {
      return res.status(401).json({ error: 'Failed to fetch Google user profile.' });
    }

    const profile = await userInfoResp.json();
    const verifiedEmail = String(profile.email || '').toLowerCase();
    const verifiedName = profile.name || verifiedEmail.split('@')[0];

    const db = getDb();
    let userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(verifiedEmail);

    if (userRow && userRow.role !== 'student') {
      return res.status(403).json({
        error: 'Google sign-in is only available for Student accounts.',
      });
    }

    if (!userRow) {
      const randomPassHash = bcrypt.hashSync(crypto.randomBytes(20).toString('hex'), 10);
      const resInsert = db
        .prepare(`
          INSERT INTO users (name, email, password_hash, role, email_verified, auth_provider, avatar_color)
          VALUES (?, ?, ?, 'student', 1, 'google', '#6366f1')
        `)
        .run(verifiedName, verifiedEmail, randomPassHash);
      userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(resInsert.lastInsertRowid);
    }

    const user = sanitizeUser(userRow);
    const token = signToken(user, '7d');
    res.json({ token, user });
  } catch (err) {
    console.error('Google callback error:', err);
    res.status(500).json({ error: 'Google OAuth callback failed.' });
  }
});

// Automatic one-click Google Sign-In / Sign-Up (Student role only)
router.post('/google', async (req, res) => {
  try {
    const { idToken, email, name } = req.body || {};
    const googleClientId = process.env.GOOGLE_CLIENT_ID || '';

    let verifiedEmail = '';
    let verifiedName = '';

    if (idToken && googleClientId) {
      const resp = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
      if (!resp.ok) {
        return res.status(401).json({ error: 'Invalid Google ID token.' });
      }
      const payload = await resp.json();
      if (payload.aud !== googleClientId) {
        return res.status(401).json({ error: 'Google token audience mismatch.' });
      }
      verifiedEmail = String(payload.email || '').toLowerCase();
      verifiedName = payload.name || verifiedEmail.split('@')[0];
    } else {
      if (IS_PROD) {
        return res.status(503).json({ error: 'Google OAuth is not configured on the server.' });
      }
      verifiedEmail = (email && EMAIL_RE.test(email.trim()))
        ? email.trim().toLowerCase()
        : 'student.google@codecraft.in';
      verifiedName = (name && name.trim()) || 'Roushan Kumar';
    }

    const db = getDb();
    let userRow = db.prepare('SELECT * FROM users WHERE email = ?').get(verifiedEmail);

    if (userRow && userRow.role !== 'student') {
      return res.status(403).json({
        error: 'Google sign-in is only available for Student accounts. Please use email & password.',
      });
    }

    let isNewUser = false;
    if (!userRow) {
      isNewUser = true;
      const randomPassHash = bcrypt.hashSync(crypto.randomBytes(20).toString('hex'), 10);
      const resInsert = db
        .prepare(`
          INSERT INTO users (name, email, password_hash, role, email_verified, auth_provider, avatar_color)
          VALUES (?, ?, ?, 'student', 1, 'google', '#6366f1')
        `)
        .run(verifiedName, verifiedEmail, randomPassHash);
      userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(resInsert.lastInsertRowid);
    } else if (userRow.name === 'Google Student' || userRow.name === 'Google Learner') {
      db.prepare('UPDATE users SET name = ? WHERE id = ?').run('Roushan Kumar', userRow.id);
      userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userRow.id);
    }

    const user = sanitizeUser(userRow);
    const token = signToken(user, '7d');
    res.json({ token, user, isNewUser });
  } catch (err) {
    console.error('Google auth error:', err);
    res.status(500).json({ error: 'Google authentication failed.' });
  }
});

router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

router.patch('/profile', requireAuth, (req, res) => {
  const { name, phone = '' } = req.body || {};
  if (!name || typeof name !== 'string' || name.trim().length < 2) {
    return res.status(400).json({ error: 'Full name must be at least 2 characters.' });
  }
  const db = getDb();
  db.prepare('UPDATE users SET name = ?, phone = ? WHERE id = ?').run(
    name.trim(),
    String(phone).trim(),
    req.user.id
  );
  const updated = db.prepare('SELECT * FROM users WHERE id = ?').get(req.user.id);
  res.json({ user: sanitizeUser(updated) });
});

router.get('/notifications', requireAuth, (req, res) => {
  const db = getDb();
  const notifications = db
    .prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 25')
    .all(req.user.id);
  res.json({ notifications });
});

router.patch('/notifications/:id/read', requireAuth, (req, res) => {
  const db = getDb();
  db.prepare('UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?').run(
    Number(req.params.id),
    req.user.id
  );
  res.json({ ok: true });
});

export default router;
