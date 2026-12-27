# MarketLane API

An Express / MongoDB classifieds API evolved from the supplied backend. Requires Node.js 24+, MongoDB replica set (for category state transactions), and npm.

1. Copy `.env.example` to `.env`; replace both secrets with independently generated values.
2. Start MongoDB (optional provided Docker Compose: `docker compose up -d --wait`).
3. Run `npm ci`, `npm run seed`, `npm run dev`.
4. API: http://localhost:4000/api ; health: http://localhost:4000/health
5. Register and verify an account (development mail prints OTP to terminal if SMTP not configured). Promote the verified account with `npm run admin -- your@email.test`.
6. Frontend runs independently on port 5173.

Local image storage is enabled by default. Cloudinary + SMTP are required in production; configure their documented environment variables. Do not commit .env. Store uploaded files on a persistent volume if using development local mode.

Tests: `node --test test/query.test.js` (dependency-free), `npm test` (integration tests require dependencies and MongoDB binary, downloaded by mongodb-memory-server). See the separate development guide for API contracts, security notes and verification limitations.
