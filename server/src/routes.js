import { Router } from 'express';
import { z, ZodError } from 'zod';
import { STATES } from './artworks.js';

const idSchema = z.string().regex(/^[a-fA-F0-9]{24}$/, 'Identificador inválido.');

export function extractYoutubeId(rawUrl) {
  const value = (rawUrl || '').trim();
  if (!value) return '';
  try {
    const url = new URL(value);
    if (url.protocol !== 'https:') return null;
    const host = url.hostname.replace(/^www\./, '');
    if (host === 'youtu.be') {
      const code = url.pathname.slice(1).split('/')[0];
      return /^[a-zA-Z0-9_-]{6,20}$/.test(code) ? code : null;
    }
    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = url.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) return v;
      const parts = url.pathname.split('/').filter(Boolean);
      if ((parts[0] === 'embed' || parts[0] === 'shorts') && /^[a-zA-Z0-9_-]{6,20}$/.test(parts[1] || '')) {
        return parts[1];
      }
    }
    return null;
  } catch {
    return null;
  }
}

const inputSchema = z.strictObject({
  title: z.string().trim().min(1).max(120),
  medium: idSchema,
  style: idSchema,
  state: z.enum(STATES).default('Boceto'),
  description: z.string().trim().max(1000).default(''),
  notes: z.string().trim().max(1000).default(''),
  coverUrl: z.string().trim().max(500).default(''),
  tags: z
    .array(z.string().trim().min(1).max(30))
    .max(20)
    .default([])
    .transform((list) => [...new Map(list.map((t) => [t.toLocaleLowerCase('es'), t])).values()]),
  youtubeUrl: z
    .string()
    .trim()
    .max(300)
    .default('')
    .refine((val) => extractYoutubeId(val) !== null, 'Usa un enlace HTTPS válido de YouTube.'),
});

const querySchema = z.strictObject({
  page: z.string().regex(/^[1-9]\d{0,5}$/).transform(Number).optional().default(1),
  q: z.string().trim().max(120).optional(),
  medium: idSchema.transform((v) => v.toLowerCase()).optional(),
  style: idSchema.transform((v) => v.toLowerCase()).optional(),
  state: z.enum(STATES).optional(),
});

export function collectionRoutes({ catalogs, artworks }) {
  const router = Router();

  router.get('/catalogs', async (_req, res) => {
    res.json(await catalogs.list());
  });

  router.get('/dashboard', async (req, res) => {
    res.json(await artworks.stats(String(req.user._id)));
  });

  router.get('/artworks', async (req, res) => {
    const parsed = querySchema.safeParse(req.query);
    if (!parsed.success) {
      return res.status(400).json({ message: 'Revisa la búsqueda, los filtros o el número de página.' });
    }
    res.json(await artworks.list(String(req.user._id), parsed.data));
  });

  router.get('/artworks/:id', async (req, res) => {
    const recordId = idSchema.parse(req.params.id);
    const item = await artworks.get(String(req.user._id), recordId);
    if (!item) return res.status(404).json({ message: 'Obra no encontrada.' });
    res.json({ artwork: item });
  });

  async function parsePayload(body) {
    const data = inputSchema.parse(body);
    const valid = await catalogs.valid(data.medium, data.style);
    if (!valid) {
      throw new ZodError([{ code: 'custom', path: ['medium'], message: 'Selecciona técnica y estilo válidos.' }]);
    }
    const { youtubeUrl, ...rest } = data;
    return { ...rest, youtubeId: extractYoutubeId(youtubeUrl) };
  }

  router.post('/artworks', async (req, res) => {
    const created = await artworks.create(String(req.user._id), await parsePayload(req.body));
    res.status(201).json({ artwork: created });
  });

  router.put('/artworks/:id', async (req, res) => {
    const recordId = idSchema.parse(req.params.id);
    const owner = String(req.user._id);
    if (!(await artworks.get(owner, recordId))) {
      return res.status(404).json({ message: 'Obra no encontrada.' });
    }
    const updated = await artworks.update(owner, recordId, await parsePayload(req.body));
    if (!updated) return res.status(404).json({ message: 'Obra no encontrada.' });
    res.json({ artwork: updated });
  });

  router.delete('/artworks/:id', async (req, res) => {
    const recordId = idSchema.parse(req.params.id);
    const removed = await artworks.remove(String(req.user._id), recordId);
    if (!removed) return res.status(404).json({ message: 'Obra no encontrada.' });
    res.sendStatus(204);
  });

  router.use((err, _req, res, next) => {
    if (err instanceof ZodError) {
      return res.status(400).json({
        message: 'Revisa los datos: título (1-120), técnica y estilo válidos, estado permitido, textos hasta 1000 chars y URL HTTPS de YouTube.',
      });
    }
    next(err);
  });

  return router;
}
