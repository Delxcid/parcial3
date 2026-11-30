import 'dotenv/config';
import mongoose from 'mongoose';
import { seedCatalogs } from '../src/catalogs.js';

const uri = process.env.MONGODB_URI;
if (!uri) {
  console.error('Falta MONGODB_URI en server/.env');
  process.exit(1);
}

await mongoose.connect(uri);
await seedCatalogs();
console.log('Catálogos de SketchLog (técnicas y estilos) listos.');
await mongoose.disconnect();
