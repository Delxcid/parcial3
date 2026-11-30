import mongoose from 'mongoose';
import { namePattern, pageResult, PAGE_SIZE, RECENT_LIMIT, summarize } from './exploration.js';

export const STATES = ['Boceto', 'En proceso', 'Terminado'];

const schema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, immutable: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    medium: { type: mongoose.Schema.Types.ObjectId, ref: 'Medium', required: true },
    style: { type: mongoose.Schema.Types.ObjectId, ref: 'Style', required: true },
    description: { type: String, trim: true, maxlength: 1000, default: '' },
    notes: { type: String, trim: true, maxlength: 1000, default: '' },
    tags: { type: [String], default: [] },
    youtubeId: { type: String, default: '' },
    coverUrl: { type: String, trim: true, maxlength: 500, default: '' },
    deleted: { type: Boolean, default: false },
    state: { type: String, enum: STATES, required: true, default: 'Boceto' },
  },
  { timestamps: true }
);

schema.index({ owner: 1, createdAt: -1, _id: -1 });

export const Artwork = mongoose.model('Artwork', schema);

const populate = (query) => query.populate('medium', 'name').populate('style', 'name').lean();

export function publicArtwork(doc) {
  const opt = (val) => (val ? { id: String(val._id), name: val.name } : null);
  return {
    id: String(doc._id),
    title: doc.title,
    medium: opt(doc.medium),
    style: opt(doc.style),
    description: doc.description || '',
    notes: doc.notes || '',
    tags: doc.tags || [],
    youtubeId: doc.youtubeId || '',
    coverUrl: doc.coverUrl || '',
    state: doc.state,
    createdAt: doc.createdAt,
    updatedAt: doc.updatedAt,
  };
}

export const artworks = {
  async list(owner, { page, q, medium, style, state }) {
    const filter = { owner, deleted: { $ne: true } };
    if (q) filter.title = { $regex: namePattern(q), $options: 'i' };
    if (medium) filter.medium = medium;
    if (style) filter.style = style;
    if (state) filter.state = state;

    const [docs, total] = await Promise.all([
      populate(
        Artwork.find(filter)
          .sort({ createdAt: -1, _id: -1 })
          .skip((page - 1) * PAGE_SIZE)
          .limit(PAGE_SIZE)
      ),
      Artwork.countDocuments(filter),
    ]);
    return pageResult(docs.map(publicArtwork), total, page);
  },

  async stats(owner) {
    const [result] = await Artwork.aggregate([
      { $match: { owner: new mongoose.Types.ObjectId(owner), deleted: { $ne: true } } },
      { $sort: { createdAt: -1, _id: -1 } },
      {
        $facet: {
          states: [{ $group: { _id: '$state', count: { $sum: 1 } } }],
          mediums: [
            { $group: { _id: '$medium', count: { $sum: 1 } } },
            { $lookup: { from: 'media', localField: '_id', foreignField: '_id', as: 'medium' } },
            {
              $project: {
                _id: 0,
                name: { $ifNull: [{ $first: '$medium.name' }, 'Técnica no disponible'] },
                count: 1,
              },
            },
            { $group: { _id: '$name', count: { $sum: '$count' } } },
            { $sort: { _id: 1 } },
            { $project: { _id: 0, name: '$_id', count: 1 } },
          ],
          recent: [{ $limit: RECENT_LIMIT }, { $project: { title: 1, state: 1, createdAt: 1 } }],
        },
      },
    ]);
    return summarize(result.states, result.mediums, result.recent);
  },

  async get(owner, id) {
    const doc = await populate(Artwork.findOne({ _id: id, owner, deleted: { $ne: true } }));
    return doc ? publicArtwork(doc) : null;
  },

  async create(owner, input) {
    const doc = await Artwork.create({ ...input, owner });
    return this.get(owner, doc._id);
  },

  async update(owner, id, input) {
    const doc = await populate(
      Artwork.findOneAndUpdate(
        { _id: id, owner, deleted: { $ne: true } },
        { $set: input },
        { returnDocument: 'after', runValidators: true }
      )
    );
    return doc ? publicArtwork(doc) : null;
  },

  async remove(owner, id) {
    return Boolean(await Artwork.findOneAndDelete({ _id: id, owner, deleted: { $ne: true } }));
  },
};
