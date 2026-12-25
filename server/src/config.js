import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT_DIR = path.resolve(__dirname, '..');
const isProd = process.env.NODE_ENV === 'production';

function requiredSecret(name, devFallback) {
  const val = process.env[name];
  if (val && val.length >= 24) return val;
  if (isProd) throw new Error(`Missing or weak required env variable: ${name}`);
  console.warn(`[CyberShield] Warning: ${name} missing or weak; using dev fallback.`);
  return devFallback;
}

export const config = {
  isProd,
  port: Number(process.env.PORT || 5000),
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  jwtSecret: requiredSecret('JWT_SECRET', 'dev-only-jwt-secret-change-immediately-987654'),
  captchaSecret: requiredSecret('CAPTCHA_SECRET', 'dev-only-captcha-secret-change-immediately-1234'),
  jwtExpiresIn: '4h',
  cookieName: 'cs_session',
  maxReportsPerHour: Number(process.env.MAX_REPORTS_PER_HOUR || 5),
  maxReportsPerDay: Number(process.env.MAX_REPORTS_PER_DAY || 15),
  dataFile: path.join(ROOT_DIR, 'data', 'db.json'),
  uploadsDir: path.join(ROOT_DIR, 'uploads'),
};