import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mongoose from 'mongoose';
import { authRoutes, csrfProtection, requireAuth, sessionMiddleware } from './auth.js';
import { catalogs, seedCatalogs } from './catalogs.js';
import { artworks } from './artworks.js';
import { collectionRoutes } from './routes.js';

const PORT = Number(process.env.PORT || 3000);
const NODE_ENV = process.env.NODE_ENV || 'development';
const isProd = NODE_ENV === 'production';
const WEB_ORIGIN = (process.env.WEB_ORIGIN || 'http://localhost:5173').trim();
const MONGODB_URI = (process.env.MONGODB_URI || '').trim();
const SESSION_SECRET = (process.env.SESSION_SECRET || '').trim();

const app = express();
app.disable('x-powered-by');
if (isProd) app.set('trust proxy', 1);

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '..', '..', 'client', 'dist');
let databaseReady;

app.use(express.json({ limit: '512kb' }));

app.use(async (_req, _res, next) => {
  try {
    await initializeDatabase();
    next();
  } catch (error) {
    next(error);
  }
});

app.use((req, res, next) => {
  const origin = req.get('origin');
  const requestOrigin = `${req.protocol}://${req.get('host')}`;
  if (origin && (origin === WEB_ORIGIN || origin === requestOrigin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,X-CSRF-Token');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use((req, res, next) => {
  const safe = req.method === 'GET' || req.method === 'HEAD' || req.method === 'OPTIONS';
  if (safe) return next();
  const origin = req.get('origin');
  const requestOrigin = `${req.protocol}://${req.get('host')}`;
  if (origin && origin !== WEB_ORIGIN && origin !== requestOrigin) {
    return res.status(403).json({ message: 'Origen no permitido.' });
  }
  next();
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', app: 'SketchLog' });
});

app.use(sessionMiddleware({ mongoUri: MONGODB_URI, sessionSecret: SESSION_SECRET, isProd }));
app.use('/api', csrfProtection);
app.use('/api/auth', authRoutes());
app.use('/api', requireAuth, collectionRoutes({ catalogs, artworks }));

app.use(express.static(distDir));
app.use((req, res, next) => {
  if (req.method !== 'GET' || req.path.startsWith('/api/') || !req.accepts('html')) {
    return next();
  }
  res.sendFile(path.join(distDir, 'index.html'));
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ message: 'Error interno del servidor.' });
});

export async function initializeDatabase() {
  if (!MONGODB_URI || !SESSION_SECRET) {
    throw new Error('Faltan MONGODB_URI o SESSION_SECRET en la configuración.');
  }

  if (!databaseReady) {
    databaseReady = mongoose
      .connect(MONGODB_URI)
      .then(() => seedCatalogs())
      .catch((error) => {
        databaseReady = undefined;
        throw error;
      });
  }

  await databaseReady;
}

export default app;

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  try {
    await initializeDatabase();
    app.listen(PORT, () => {
      console.log(`SketchLog API escuchando en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('Error al iniciar SketchLog API:', error.message);
    process.exitCode = 1;
  }
}
