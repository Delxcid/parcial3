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
1. Configura el **Root Directory** del proyecto como `.` (raíz del repositorio), no `client`.
2. Usa `pnpm build` como Build Command y `client/dist` como Output Directory. `vercel.json` ya contiene estos valores.
3. Configura `MONGODB_URI` y `SESSION_SECRET` en las variables de entorno de Vercel para Preview y Production. Usa una URI de MongoDB Atlas accesible desde Vercel y un secreto largo y aleatorio.
4. Despliega de nuevo. La función `api/[...path].mjs` atiende las rutas `/api/*`; `/api/auth/csrf` debe responder antes de probar el registro.
