import mongoose from 'mongoose';

export const MEDIUM_NAMES = [
  'Ilustración Digital',
  'Animación 2D',
  'Pintura Acrílica',
  'Boceto / Lineart',
  'Estudio de Color',
  'Pintura Digital',
];

export const STYLE_NAMES = [
  'Anime Painterly',
  'Rough Sketch',
  'Personaje',
  'Escenario / Fondo',
  'Chibi / Stylized',
];

const mediumSchema = new mongoose.Schema({ name: { type: String, required: true, unique: true, trim: true } });
const styleSchema = new mongoose.Schema({ name: { type: String, required: true, unique: true, trim: true } });

export const Medium = mongoose.model('Medium', mediumSchema);
export const Style = mongoose.model('Style', styleSchema);

export async function seedCatalogs() {
  for (const name of MEDIUM_NAMES) {
    await Medium.updateOne({ name }, { $setOnInsert: { name } }, { upsert: true });
  }
  for (const name of STYLE_NAMES) {
    await Style.updateOne({ name }, { $setOnInsert: { name } }, { upsert: true });
  }
}

export const catalogs = {
  async list() {
    const [mediums, styles] = await Promise.all([
      Medium.find().sort({ name: 1 }).lean(),
      Style.find().sort({ name: 1 }).lean(),
    ]);
    return {
      mediums: mediums.map((m) => ({ id: String(m._id), name: m.name })),
      styles: styles.map((s) => ({ id: String(s._id), name: s.name })),
    };
  },
  async valid(mediumId, styleId) {
    const [m, s] = await Promise.all([
      Medium.exists({ _id: mediumId }),
      Style.exists({ _id: styleId }),
    ]);
    return Boolean(m && s);
  },
};
