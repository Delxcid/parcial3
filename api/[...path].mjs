import app, { initializeDatabase } from '../server/src/index.js';

let databaseReady;

export default async function handler(req, res) {
  try {
    if (!databaseReady) {
      databaseReady = initializeDatabase().catch((error) => {
        databaseReady = undefined;
        throw error;
      });
    }
    await databaseReady;
  } catch (error) {
    console.error('No se pudo inicializar la API de SketchLog:', error);
    return res.status(500).json({ message: 'No se pudo conectar con la base de datos.' });
  }

  return app(req, res);
}
