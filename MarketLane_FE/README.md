# MarketLane Web

React + Vite + Tailwind CSS + existing shadcn components + React Hook Form + Axios + React Router, using the supplied FE starter. Original marketplace interface rather than a copy of OLX.

## Start
- Node.js 24+.
- Start and seed the backend on port 4000.
- Run `npm ci`, optionally copy `.env.example` to `.env`, then `npm run dev`.
- Open http://localhost:5173. Vite proxies /api and /uploads to the backend by default.
- For deployment, set VITE_API_URL to the API origin plus /api, configure the backend CLIENT_ORIGIN, and configure SPA history fallback.

## Scripts
- `npm run dev`: development.
- `npm run build`: production build.
- `npm run preview`: preview build.
- `npm run lint`: lint with the supplied Oxlint config.

See the separate development guide for architecture, example code and manual acceptance tests. This source was not built in the authoring environment because npm tarball downloads were blocked.
