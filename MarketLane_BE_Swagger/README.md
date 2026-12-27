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

## Swagger / OpenAPI documentation

Start the backend normally, then open:

- **Swagger UI:** http://localhost:4000/api-docs
- **OpenAPI JSON:** http://localhost:4000/openapi.json (import into Postman)
- **Offline reference:** http://localhost:4000/api-docs/reference (no CDN or external scripts)

The OpenAPI 3.0.3 contract (`src/docs/openapi.json`) includes all 43 existing HTTP operations, request schemas, named request/response examples, query/path parameters, JWT authorization, staff permissions and multipart upload instructions.

### Interactive API lab

1. Run `npm run seed`. Open Swagger UI and execute GET /api/category. Copy an actual category _id.
2. Execute POST /api/auth/signup using a test email and password, then POST /api/auth/verify with the actual six-digit OTP (local terminal or SMTP message).
3. Execute POST /api/auth/login. Copy the returned `data.token`, select **Authorize**, and paste the token only (no Bearer prefix). Use a disposable seller account.
4. POST /api/ads: select a request example, replace category ID with the real one. Copy data._id.
5. POST /api/ads/{id}/images: paste the ad ID; choose genuine image file(s) under the multipart `images` field. Five files per batch, 5 MB each, eight total per ad.
6. POST /api/ads/{id}/publish: listing becomes pending. Sign in with a separately promoted admin account and replace the authorization token. PATCH /api/market/moderation/ads/{id} with decision approve.
7. GET /api/ads: try q, city, category, condition, minPrice, maxPrice, sort, page and limit.
8. Sign in as a separate buyer, replace the authorization token, save the listing, open a conversation and send a message. The chat message endpoints use the conversation ID, not the listing ID.
9. Experiment with the request and response example selectors. Example IDs, OTPs, credentials and image URLs are illustrative; replace them with actual test values. Error examples explain common failure cases.

### UI assets and configuration

By default the interactive Swagger UI loads pinned swagger-ui-dist 5.17.14 files from jsDelivr. API requests themselves use this same backend origin. The JSON and offline reference page work without internet. The UI never persists authorization and external validation is disabled.

For local-only UI assets, after `npm ci` install the optional package on your development machine:

```bash
npm install --no-save --package-lock=false swagger-ui-dist@5.17.14
```

Restart the server; it automatically uses locally installed assets. If you want to persist the dependency in your project, use `npm install --save-exact swagger-ui-dist@5.17.14` instead. Use local assets for authenticated testing where possible. This optional approach preserves the original lockfile and avoids a new mandatory dependency. Documentation is enabled by default in development; set ENABLE_SWAGGER=false to disable it. Production defaults to disabled unless ENABLE_SWAGGER=true; restrict access appropriately and do not expose sensitive test credentials.

Run the dependency-free OpenAPI checks with `node --test test/openapi.test.js`. The full test suite still requires the original dependencies and MongoDB runtime. The environment used to prepare this ZIP blocked npm downloads; full Swagger browser and database integration remain to be verified locally.
