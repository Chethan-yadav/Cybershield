import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import dotenv from 'dotenv';
import { initDB, updateDB } from '../db/store.js';
import { isStrongPassword } from '../utils/security.js';

dotenv.config();

async function seed() {
  await initDB().catch(() => {});
    const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminPassword = process.env.ADMIN_PASSWORD || '';
  const adminName = process.env.ADMIN_NAME || 'DSCE Cyber Admin';

  if (!adminEmail || !isStrongPassword(adminPassword)) {
    console.error(
      'ERROR: Set valid ADMIN_EMAIL and strong ADMIN_PASSWORD (10+ chars, upper/lower/digit/symbol) in server/.env before seeding.'
    );
    process.exit(1);
  }

  const adminHash = await bcrypt.hash(adminPassword, 12);

  await updateDB((db) => {
    db.users = db.users.filter((u) => !u.email.endsWith('.demo@dsce.edu.in'));
    const existing = db.users.find((u) => u.email === adminEmail);

    if (!existing) {
      db.users.push({
        id: crypto.randomUUID(),
        fullName: adminName,
        email: adminEmail,
        usn: null,
        role: 'admin',
        passwordHash: adminHash,
        status: 'active',
        emailVerified: true,
        tokenVersion: 1,
        createdAt: new Date().toISOString(),
        lastLoginAt: null,
        flaggedReason: null,
      });
      console.log('Created initial admin account:', adminEmail);
    } else {
      existing.passwordHash = adminHash;
      existing.role = 'admin';
      console.log('Updated admin password hash for:', adminEmail);
    }

    db.auditLogs.unshift({
      id: crypto.randomUUID(),
      actorId: null,
      actorEmail: 'system',
      action: 'ADMIN_SEEDED',
      targetType: 'system',
      targetId: adminEmail,
      details: 'Admin-only seed executed; zero demo student accounts created.',
      createdAt: new Date().toISOString(),
    });
  });

  console.log('Seed complete. Zero demo students or fake incidents created.');
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});