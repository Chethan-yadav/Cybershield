import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { readDB } from '../db/store.js';

export function requireCsrfHeader(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  if (req.get('X-CyberShield-CSRF') !== '1') {
    return res.status(403).json({ error: 'Missing required CSRF protection header.' });
  }
  return next();
}

export function requireAuth(req, res, next) {
  const token = req.cookies?.[config.cookieName];
  if (!token) return res.status(401).json({ error: 'Authentication required. Please log in.' });

  try {
    const payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
    const db = readDB();
    if (db.revokedTokens.some((t) => t.jti === payload.jti)) {
      return res.status(401).json({ error: 'Session expired or logged out.' });
    }
    const user = db.users.find((u) => u.id === payload.sub);
    if (!user) return res.status(401).json({ error: 'Account no longer exists.' });
    if (user.status === 'suspended') {
      res.clearCookie(config.cookieName, {
        httpOnly: true,
        sameSite: 'lax',
        secure: config.isProd,
        path: '/',
      });
      return res.status(403).json({ error: 'Your account is temporarily suspended pending administrator review.' });
    }
    if (user.tokenVersion !== payload.tv) {
      return res.status(401).json({ error: 'Session invalidated. Please sign in again.' });
    }
    req.user = user;
    req.authPayload = payload;
    return next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session.' });
  }
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Authentication required.' });
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Access denied: insufficient permissions.' });
    }
    return next();
  };
}