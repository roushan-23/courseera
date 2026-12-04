import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getDb } from './db/database.js';
import { seedDatabase } from './db/seed.js';
import { createRateLimiter } from './middleware/rateLimit.js';
import authRoutes from './routes/auth.js';
import courseRoutes from './routes/courses.js';
import paymentRoutes from './routes/payments.js';
import liveClassRoutes from './routes/liveClasses.js';
import testRoutes from './routes/tests.js';
import assignmentRoutes from './routes/assignments.js';
import certificateRoutes from './routes/certificates.js';
import adminRoutes from './routes/admin.js';
import materialRoutes from './routes/materials.js';
import engageRoutes from './routes/engage.js';

const app = express();
const PORT = Number(process.env.PORT || 5000);

// Initialize SQLite and seed sample data on first run
getDb();
seedDatabase();

app.use(
  cors({
    origin: [process.env.CLIENT_URL || 'http://localhost:5174', 'http://localhost:5173', 'http://localhost:5174'],
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use('/api/auth', createRateLimiter({ windowMs: 60_000, max: 60 }));
app.use('/api', createRateLimiter({ windowMs: 60_000, max: 300 }));

const __dirname = path.dirname(fileURLToPath(import.meta.url));
app.use('/api/videos', express.static(path.resolve(__dirname, '../public/videos')));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, platform: 'Courseera API', timestamp: new Date().toISOString() });
});

app.use('/api/auth', authRoutes);
app.use('/api/courses', courseRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/live-classes', liveClassRoutes);
app.use('/api/tests', testRoutes);
app.use('/api/assignments', assignmentRoutes);
app.use('/api/certificates', certificateRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/materials', materialRoutes);
app.use('/api/engage', engageRoutes);

app.use((err, _req, res, _next) => {
  console.error('Unhandled server error:', err);
  res.status(500).json({ error: 'Internal server error.' });
});

app.listen(PORT, () => {
  console.log(`Courseera API listening on http://localhost:${PORT}`);
});
