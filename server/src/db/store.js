import fs from 'node:fs';
import path from 'node:path';
import pg from 'pg';
import { config } from '../config.js';

const { Pool } = pg;
const EMPTY_DB = { users: [], incidents: [], auditLogs: [], quizProgress: [], revokedTokens: [], authTokens: [] };
let writeQueue = Promise.resolve();
let pool = null;

function getPool() {
  if (!process.env.DATABASE_URL) return null;
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false }
    });
  }
  return pool;
}

function ensureStorage() {
  fs.mkdirSync(path.dirname(config.dataFile), { recursive: true });
  fs.mkdirSync(config.uploadsDir, { recursive: true });
  if (!fs.existsSync(config.dataFile)) fs.writeFileSync(config.dataFile, JSON.stringify(EMPTY_DB, null, 2), 'utf8');
}

export async function initDB() {
  ensureStorage();
  const dbPool = getPool();
  if (!dbPool) return;
  try {
    await dbPool.query(`
      CREATE TABLE IF NOT EXISTS cybershield_state (
        id INTEGER PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);
    const { rows } = await dbPool.query('SELECT payload FROM cybershield_state WHERE id = 1');
    if (rows.length > 0 && rows[0].payload) {
      writeAtomic({ ...EMPTY_DB, ...rows[0].payload });
    } else {
      const local = readDB();
      await dbPool.query(
        'INSERT INTO cybershield_state (id, payload, updated_at) VALUES (1, $1::jsonb, NOW()) ON CONFLICT (id) DO NOTHING',
        [JSON.stringify(local)]
      );
    }
  } catch (err) {
    console.error('[CyberShield DB] initDB failed, using local fallback:', err?.message || err);
  }
}

export function readDB() {
  ensureStorage();
  const parsed = JSON.parse(fs.readFileSync(config.dataFile, 'utf8'));
  return { ...EMPTY_DB, ...parsed };
}

function writeAtomic(data) {
  ensureStorage();
  const tmp = `${config.dataFile}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmp, config.dataFile);
}

export function updateDB(mutator) {
  const job = writeQueue.then(async () => {
    const db = readDB();
    const result = await mutator(db);
    const now = Date.now();
    db.revokedTokens = (db.revokedTokens || []).filter((t) => t.expMs > now);
    db.authTokens = (db.authTokens || []).filter((t) => t.expMs > now && !t.usedAt);
    writeAtomic(db);
    const dbPool = getPool();
    if (dbPool) {
      try {
        await dbPool.query(
          'INSERT INTO cybershield_state (id, payload, updated_at) VALUES (1, $1::jsonb, NOW()) ON CONFLICT (id) DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()',
          [JSON.stringify(db)]
        );
      } catch (err) {
        console.error('[CyberShield DB] sync failed:', err?.message || err);
      }
    }
    return result;
  });
  writeQueue = job.catch(() => {});
  return job;
}