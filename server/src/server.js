import { initDB } from './db/store.js';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import { config } from './config.js';
import authRoutes from './routes/auth.js';
import incidentRoutes from './routes/incidents.js';
import adminRoutes from './routes/admin.js';
import academyRoutes from './routes/academy.js';

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'same-origin' }, contentSecurityPolicy: false }));
app.use(
  cors({
    origin: config.clientOrigin,
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'X-CyberShield-CSRF'],
  })
);
app.use(express.json({ limit: '100kb' }));
app.use(cookieParser());
app.use(
  '/api',
  rateLimit({
    windowMs: 900000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Rate limit exceeded.' },
  })
);

app.get('/api/health', (_req, res) =>
  res.json({ status: 'ok', service: 'CyberShield API', timestamp: new Date().toISOString() })
);

app.use('/api/auth', authRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/academy', academyRoutes);
app.use('/api/*', (_req, res) => res.status(404).json({ error: 'API endpoint not found.' }));

app.use((err, _req, res, _next) => {
  if (err?.code === 'LIMIT_FILE_SIZE') return res.status(400).json({ error: 'Uploaded image exceeds the 3 MB limit.' });
  if (!config.isProd) console.error('[CyberShield Error]', err);
  return res.status(500).json({ error: 'An unexpected server error occurred.' });
});

initDB().catch((e) => console.error('[CyberShield DB] init failed:', e?.message || e));
app.listen(config.port, () =>
  console.log(`CyberShield API listening on http://localhost:${config.port} | Origin: ${config.clientOrigin}`)
);