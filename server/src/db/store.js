import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config.js';

const EMPTY_DB = {
  users: [],
  incidents: [],
  auditLogs: [],
  quizProgress: [],
  revokedTokens: [],
  authTokens: [],
};

let writeQueue = Promise.resolve();

function ensureStorage() {
  fs.mkdirSync(path.dirname(config.dataFile), { recursive: true });
  fs.mkdirSync(config.uploadsDir, { recursive: true });
  if (!fs.existsSync(config.dataFile)) {
    fs.writeFileSync(config.dataFile, JSON.stringify(EMPTY_DB, null, 2), 'utf8');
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
    return result;
  });
  writeQueue = job.catch(() => {});
  return job;
}