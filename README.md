# SketchLog

Bitácora digital para registrar y dar seguimiento a obras de arte, bocetos, ilustraciones y animaciones (sesión, CSRF, MongoDB Atlas, React/Vite/Tailwind y Electron).

## Desarrollo web
1. pnpm install
2. pnpm dev:server
3. pnpm dev:client

## Versión de escritorio (Electron)
pnpm build
$env:SKETCHLOG_DESKTOP_DIST="1"; npx electron .

## Despliegue en Vercel
1. Importa el repositorio completo en Vercel y elige **Import multi-service project**. `vercel.json` configura el cliente Vite y la API Express como servicios con rutas compartidas.
2. Configura `MONGODB_URI` y `SESSION_SECRET` en las variables de entorno de Vercel para Preview y Production. Usa una URI de MongoDB Atlas accesible desde Vercel y un secreto largo y aleatorio.
3. Despliega el proyecto. `/api/health` debe responder con `{"status":"ok","app":"SketchLog"}` y el resto de rutas `/api/*` se dirige al backend.
