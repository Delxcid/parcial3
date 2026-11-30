import crypto from 'node:crypto';
import mongoose from 'mongoose';
import argon2 from 'argon2';
import session from 'express-session';
import MongoStore from 'connect-mongo';
import { Router } from 'express';
import { z } from 'zod';

const userSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true }
);

export const User = mongoose.model('User', userSchema);

export function sessionMiddleware({ mongoUri, sessionSecret, isProd }) {
  return session({
    name: 'sketchlog.sid',
    secret: sessionSecret,
    resave: false,
    saveUninitialized: true,
    store: MongoStore.create({
      mongoUrl: mongoUri,
      ttl: 60 * 60 * 24 * 7,
    }),
    cookie: {
      httpOnly: true,
      sameSite: isProd ? 'none' : 'lax',
      secure: isProd,
      path: '/api',
      maxAge: 1000 * 60 * 60 * 24 * 7,
    },
  });
}

function syncCsrfCookie(req, res) {
  const isProd = process.env.NODE_ENV === 'production';
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(24).toString('hex');
  }
  res.cookie('csrf_token', req.session.csrfToken, {
    httpOnly: false,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    path: '/',
    maxAge: 1000 * 60 * 60 * 24 * 7,
  });
  return req.session.csrfToken;
}

export function csrfProtection(req, res, next) {
  if (!req.session) return res.status(500).json({ message: 'SesiÃ³n no inicializada.' });
  const token = syncCsrfCookie(req, res);
  const safe = req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS';
  if (safe) return next();

  const headerToken = req.get('x-csrf-token');
  if (!headerToken || headerToken !== token) {
    return res.status(403).json({ message: 'Token CSRF invÃ¡lido o ausente.' });
  }
  next();
}

export async function requireAuth(req, res, next) {
  if (!req.session?.userId) {
    return res.status(401).json({ message: 'Inicia sesiÃ³n para continuar.' });
  }
  const user = await User.findById(req.session.userId).select('_id username email').lean();
  if (!user) {
    return res.status(401).json({ message: 'SesiÃ³n no vÃ¡lida.' });
  }
  req.user = user;
  next();
}

const registerSchema = z.object({
  username: z.string().trim().min(3).max(30).regex(/^[a-zA-Z0-9_-]+$/),
  email: z.string().trim().email().max(254),
  password: z.string().min(12).max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email().max(254),
  password: z.string().min(1).max(128),
});

export function authRoutes() {
  const router = Router();

  router.get('/csrf', (req, res, next) => {
    const csrfToken = syncCsrfCookie(req, res);
    req.session.save((err) => {
      if (err) return next(err);
      res.json({ csrfToken });
    });
  });

  router.get('/me', async (req, res) => {
    if (!req.session?.userId) return res.status(401).json({ user: null });
    const user = await User.findById(req.session.userId).select('_id username email').lean();
    if (!user) return res.status(401).json({ user: null });
    res.json({ user: { id: String(user._id), username: user.username, email: user.email } });
  });

  router.post('/register', async (req, res, next) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Revisa usuario (3-30 chars), correo y contraseÃ±a (mÃ­n. 12).' });
    }
    const { username, email, password } = parsed.data;
    const exists = await User.findOne({
      $or: [{ email: email.toLowerCase() }, { username: username.toLowerCase() }],
    }).lean();
    if (exists) {
      return res.status(409).json({ message: 'El correo o nombre de usuario ya estÃ¡ registrado.' });
    }
    const passwordHash = await argon2.hash(password);
    const created = await User.create({ username, email, passwordHash });
    req.session.userId = String(created._id);
    req.session.csrfToken = crypto.randomBytes(24).toString('hex');
    const csrfToken = syncCsrfCookie(req, res);
    req.session.save((err) => {
      if (err) return next(err);
      res.status(201).json({
        user: { id: String(created._id), username: created.username, email: created.email },
        csrfToken,
      });
    });
  });

  router.post('/login', async (req, res, next) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Correo o contraseÃ±a invÃ¡lidos.' });
    }
    const { email, password } = parsed.data;
    const user = await User.findOne({ email: email.toLowerCase() });
    if (!user || !(await argon2.verify(user.passwordHash, password))) {
      return res.status(401).json({ message: 'Credenciales incorrectas.' });
    }
    req.session.userId = String(user._id);
    req.session.csrfToken = crypto.randomBytes(24).toString('hex');
    const csrfToken = syncCsrfCookie(req, res);
    req.session.save((err) => {
      if (err) return next(err);
      res.json({
        user: { id: String(user._id), username: user.username, email: user.email },
        csrfToken,
      });
    });
  });

  router.post('/logout', (req, res) => {
    req.session.destroy(() => {
      res.clearCookie('sketchlog.sid', { path: '/api' });
      res.clearCookie('csrf_token', { path: '/' });
      res.status(204).end();
    });
  });

  return router;
}