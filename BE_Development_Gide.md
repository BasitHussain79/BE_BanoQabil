# MarketLane — Backend Development Guide

**Beginner-to-project handbook | Express.js • MongoDB • Mongoose • JWT • Multer • Cloudinary**

**Build first, then connect the frontend.** This is a companion to the MarketLane backend ZIP, not a new or different API. Learn the architecture while recreating every source file.

### How to study this guide

1. Open this Markdown file in VS Code (Markdown preview: Ctrl+Shift+V).
2. Create a fresh folder called `marketlane-api` and open it in VS Code. Keep the original ZIP as a reference; do not overwrite it.
3. Follow the numbered chapters in order. Every heading “Create” gives the exact relative file path. Create missing parent folders first.
4. Read the explanation, copy the **entire** code block into the named file, save, and complete the chapter checkpoint. Do not paste the Markdown fences into your source.
5. Sections called practice labs are separate commands or temporary files, not part of the final application. Delete temporary files after the exercise.
6. In early chapters, check code syntax without running unconnected modules. Once the app is wired in Step 10, execute the API labs in Step 12.
7. Verify with Postman or Thunder Client, not just visual inspection. Use local disposable accounts and never commit real credentials.

### Roadmap

| Step | What you learn |
|---|---|
| 01 | Tooling, package.json, environment and local MongoDB |
| 02 | Express basics and syntax/connection smoke tests |
| 03 | Error handling, OTP hashing, pagination and validation |
| 04 | Schema, model, reference, index and document relationships |
| 05 | Dependency injection, email and image provider |
| 06 | Authentication service and JWT middleware |
| 07 | Users and categories (CRUD + permission checks) |
| 08 | Listing lifecycle, validation, file upload and cleanup |
| 09 | Favorites, chat, reporting and approval |
| 10 | Wire startup, router and middleware |
| 11 | Seed data and promote admin |
| 12 | Postman end-to-end verification |
| 13 | Automated tests and debugging |

### Core vocabulary

- **API:** a contract the browser uses to communicate with the backend.
- **Route:** the HTTP method and path, e.g. GET /api/category.
- **Middleware:** functions that run before a route; validation and authentication are examples.
- **Controller:** adapts the incoming request to a service call and produces a response.
- **Service:** business rules, such as allowing only the seller to edit their ad.
- **Model:** the Mongoose interface to a MongoDB collection.
- **ObjectId:** MongoDB's document identifier. A listing stores an owner's and category's ObjectId.
- **JWT:** a short-lived signed access token proving authentication, not an encrypted password.
- **OTP:** a one-time verification code. Only its HMAC hash is saved in the database.
- **multipart/form-data:** HTTP encoding for files, unlike JSON used for normal listing data.

```text
Browser/Postman -> Express route -> auth/validation -> respond controller
                                                  -> service -> Mongoose -> MongoDB
                                                             -> email / image adapter
```

## Step 01 — Prepare your project

Install Node.js 24+, npm, VS Code, Postman (or Thunder Client), and Docker Desktop with Compose. MongoDB Compass is optional. Node runs JavaScript on the server; npm installs dependencies; MongoDB stores documents. Docker runs a local replica-set database, which is required by category activation/deactivation transactions. Run commands from your new backend folder. On Windows use PowerShell.

### Create `package.json`

This manifest sets ES modules with type: module. Scripts expose dev/start/seed/admin/test. Dependencies include Express, Mongoose, bcrypt (password hashing), jsonwebtoken, express-validator, multer, file-type, Nodemailer, Cloudinary, and test tools.

**Copy the entire block into this file.**

````json
{
  "name": "classifieds-api",
  "version": "1.0.0",
  "description": "",
  "main": "src/server.js",
  "scripts": {
    "start": "node --env-file=.env src/server.js",
    "dev": "node --watch --env-file=.env src/server.js",
    "admin": "node --env-file=.env scripts/promote-admin.js",
    "seed": "node --env-file=.env scripts/seed.js",
    "test": "node --test"
  },
  "keywords": [],
  "author": "",
  "license": "ISC",
  "type": "module",
  "dependencies": {
    "bcrypt": "^6.0.0",
    "cloudinary": "^2.11.0",
    "express": "^5.3.0",
    "express-validator": "^7.3.2",
    "file-type": "^22.2.0",
    "jsonwebtoken": "^9.0.3",
    "mongoose": "^9.11.2",
    "multer": "^2.4.0",
    "nodemailer": "^10.1.6"
  },
  "devDependencies": {
    "mongodb-memory-server": "^11.3.0",
    "supertest": "^7.3.1"
  }
}
````

### Create `.gitignore`

Keeps secrets, dependencies, uploaded images and coverage out of Git.

**Copy the entire block into this file.**

````text
node_modules/
.env
uploads/
coverage/
````

### Create `.env.example`

Template only. Secrets must never be exposed in React code or committed to Git.

**Copy the entire block into this file.**

````dotenv
PORT=4000
MONGO_URI=mongodb://127.0.0.1:27017/classifieds?replicaSet=rs0
JWT_SECRET=replace-with-a-random-secret-at-least-32-characters
OTP_SECRET=replace-with-another-random-secret-at-least-32-characters
CLIENT_ORIGIN=http://localhost:5173
PUBLIC_API_ORIGIN=http://localhost:4000
IMAGE_DRIVER=local
UPLOAD_DIR=uploads
# For Cloudinary set IMAGE_DRIVER=cloudinary and add:
# CLOUDINARY_CLOUD_NAME=
# CLOUDINARY_API_KEY=
# CLOUDINARY_API_SECRET=
# SMTP_HOST=
# SMTP_PORT=587
# SMTP_USER=
# SMTP_PASS=
# MAIL_FROM=
````

### Create `compose.yaml`

Runs a single-node MongoDB replica set for local training, bound to localhost. A persistent volume retains the database. Do not use this unauthenticated configuration in production.

**Copy the entire block into this file.**

````yaml
services:
  mongo:
    image: mongo:8
    command: ["mongod", "--replSet", "rs0", "--bind_ip_all"]
    ports:
      - "127.0.0.1:27017:27017"
    volumes:
      - mongo-data:/data/db
    healthcheck:
      test: ["CMD-SHELL", "mongosh --quiet --eval 'try { rs.status().ok } catch (_) { rs.initiate({_id:\"rs0\",members:[{_id:0,host:\"127.0.0.1:27017\"}]}); 0 }' | grep 1"]
      interval: 5s
      timeout: 10s
      retries: 20
volumes:
  mongo-data:
````

### Verify before moving on

Run:

```bash
node -v
npm -v
docker compose version
docker compose up -d --wait
docker compose ps
```

Copy the ZIP's package-lock.json to the project root and run `npm ci`. If working exclusively from Markdown without the ZIP, run `npm install` to generate a lockfile instead; versions may resolve differently. Do not run both unnecessarily.

Create .env: `cp .env.example .env` (PowerShell: `Copy-Item .env.example .env`).

Generate a secret twice with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and put different values into JWT_SECRET and OTP_SECRET in .env. Keep IMAGE_DRIVER=local and leave SMTP unset for the first lab. Verification/reset codes will appear in the terminal during local development.

Expected: Node version 24 or later, MongoDB service healthy, node_modules produced, and .env exists. If npm cannot install, fix registry/network issues before proceeding. If the Mongo service is unhealthy, inspect `docker compose logs mongo`. For Atlas, set MONGO_URI to your replica-set connection string instead.

## Step 02 — Learn Express and connect MongoDB

An Express server listens on a port. GET retrieves data; POST creates or invokes an action; PATCH edits an existing record; DELETE removes it. Node parses module imports when executing; node --check checks syntax only, not whether imports or APIs work.

### Create `src/config/env.js`

The environment loader ensures essential connection/secret values exist; server startup will call it.

**Copy the entire block into this file.**

````javascript
export function loadEnv(env = process.env) {
  for (const key of ["MONGO_URI", "JWT_SECRET", "OTP_SECRET"]) {
    if (!env[key] || (key !== "MONGO_URI" && env[key].length < 32))
      throw new Error(`Configure ${key} in .env`);
  }
  return {
    mongoUri: env.MONGO_URI,
    jwtSecret: env.JWT_SECRET,
    otpSecret: env.OTP_SECRET,
    port: Number(env.PORT || 4000),
  };
}
````

### Verify before moving on

Before implementing actual routes, practice with this **temporary** file `practice-server.js` in the root:

```javascript
import express from "express";
import mongoose from "mongoose";
import { loadEnv } from "./src/config/env.js";
const config = loadEnv();
await mongoose.connect(config.mongoUri);
const app = express();
app.get("/practice", (_, res) => res.json({ ok: true }));
app.listen(4000, () => console.log("Practice server ready on port 4000"));
```

Run `node --env-file=.env practice-server.js`. Open http://localhost:4000/practice. Expected: `{"ok":true}`. Stop with Ctrl+C and delete practice-server.js. If it does not work, check MongoDB status, .env and port 4000. Do not leave this server running when starting the final application.

## Step 03 — Build shared helpers and validation

We want all routes to follow one response format. Successful requests return { data: ... }; failed requests return { error: "..." }. An exception travels to the error middleware. Validation prevents wrong IDs, prices and passwords reaching the database. Never trust browser validation as the only defense.

### Create `src/utils/errors.js`

AppError carries an HTTP status; assert throws when a business rule fails. publicUser exposes intended profile fields without the stored password or OTP.

**Copy the entire block into this file.**

````javascript
export class AppError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const assert = (condition, status, message) => {
  if (!condition) throw new AppError(status, message);
};
export const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  city: user.city,
  phone: user.phone,
  role: user.role,
  verified: user.verified,
  active: user.active
});

export const publicCategory = (data) => ({
  id: data.id,
  name: data.name,
  slug: data.slug,
  active: data.active
});
````

### Create `src/utils/otp.js`

Generates a random six-digit code and hashes it with HMAC. The hash depends on recipient and secret, so a database leak does not expose the plaintext code.

**Copy the entire block into this file.**

````javascript
import { randomInt, createHmac } from "node:crypto";

export const makeOtp = () => String(randomInt(100000, 1000000));

export const hashOtp = (email, code, secret) =>
  createHmac("sha256", secret).update(`${email}:${code}`).digest("hex");
````

### Create `src/utils/query.js`

Creates public listing filters and numeric skip/limit offsets. Search regex metacharacters are escaped. Page 2 with limit 12 skips 12 records.

**Copy the entire block into this file.**

````javascript
export const pagination = ({ page = 1, limit = 20 } = {}) => ({ skip: (Number(page) - 1) * Number(limit), limit: Number(limit) });

export function listingQuery(query) {
  const filter = { status: "published", deleted: false };
  if (query.q)
    filter.title = { $regex: query.q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" };
  if (query.condition) filter.condition = query.condition;
  if (query.city) filter.city = { $regex: "^" + query.city.replace(/[.*+?^$${}()|[\]\\]/g, "\\$&") + "$", $options: "i" };
  if (query.category) filter.category = query.category;
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    filter.price = {};
    if (query.minPrice !== undefined) filter.price.$gte = query.minPrice;
    if (query.maxPrice !== undefined) filter.price.$lte = query.maxPrice;
  }
  return filter;
}
````

### Create `src/controllers/http.js`

respond wraps async route handlers and uses the standard data envelope plus the supplied success status.

**Copy the entire block into this file.**

````javascript
// Controllers translate HTTP inputs into service calls. Services own business rules.
export const respond =
  (operation, status = 200) =>
  async (req, res) => {
    const data = await operation(req);
    res.status(status).json({ data });
  };
````

### Create `src/middleware/error.js`

Central error handling sanitizes errors and maps known failures to status codes. The rate limiter is local to the process and tracks IP requests.

**Copy the entire block into this file.**

````javascript
export function errors(error, req, res, next) {
  if (res.headersSent) return next(error);

  const status =
    error.status ||
    (error.code === 11000 || error.name === "VersionError"
      ? 409
      : ["CastError", "ValidationError"].includes(error.name)
        ? 422
        : error.name === "MulterError"
          ? 422
          : 500);
  // Never return stack traces, database queries, provider errors, passwords or tokens.

  res.status(status).json({
    error:
      error instanceof SyntaxError
        ? "Invalid JSON body"
        : status === 500
          ? "Internal server error"
          : error.status
            ? error.message
            : status === 409
              ? "Conflicting change or duplicate record"
              : "Invalid request",
  });
}

export function rateLimit({ max = 30, windowMs = 60000 } = {}) {
  const counts = new Map();

  return (req, res, next) => {
    const now = Date.now();

    for (const [key, value] of counts)
      if (value.until < now) counts.delete(key);
    const key = req.ip;
    const entry = counts.get(key) || { count: 0, until: now + windowMs };
    entry.count++;
    counts.set(key, entry);
    if (entry.count > max)
      return res.status(429).json({ error: "Too many requests; retry later" });
    next();
  };
}
````

### Create `src/validators/index.js`

Express-validator runs a list of checks; id() validates Mongo ObjectIds, credentials enforces passwords of 12–72 characters and 72 bytes maximum; listingRules handles title, description, city, price, condition and category.

**Copy the entire block into this file.**

````javascript
import { body, param, query, validationResult } from "express-validator";
import { AppError } from "../utils/errors.js";

export const validate = (rules) => [
  ...rules,
  (req, res, next) => {
    if (!validationResult(req).isEmpty())
      throw new AppError(
        422,
        "Invalid input; check required fields and limits",
      );
    next();
  },
];
export const id = (name = "id") => param(name).isMongoId();

export const onlyFields = (...allowedFields) => (req, res, next) => {
  if (Object.keys(req.body ?? {}).some((field) => !allowedFields.includes(field)))
    throw new AppError(422, "Invalid input; check required fields and limits");
  next();
};

export const credentials = [
  body("email").isEmail().normalizeEmail(),
  body("password")
    .isString()
    .isLength({ min: 12, max: 72 })
    .custom((v) => Buffer.byteLength(v) <= 72),
];

export const makeListingRules = (partial = false) => {
  const rules = [
    body("title").isString().trim().isLength({ min: 5, max: 100 }),
    body("description").isString().trim().isLength({ min: 20, max: 3000 }),
    body("price").isFloat({ min: 1, max: 1e9 }).toFloat(),
    body("city").isString().trim().isLength({ min: 2, max: 80 }),
    body("category").isMongoId(),
    body("condition").optional().isIn(["new", "used"]),
  ];
  return partial ? rules.map((rule) => rule.optional()) : rules;
};

export const listingRules = makeListingRules();

export const pageRules = [
  query("page").optional().isInt({ min: 1, max: 1000 }).toInt(),
  query("limit").optional().isInt({ min: 1, max: 50 }).toInt(),
  query("q").optional().isString().isLength({ max: 100 }),
  query("condition").optional().isIn(["new", "used"]),
  query("city").optional().isString().isLength({ max: 80 }),
  query("category").optional().isMongoId(),
  query("minPrice").optional().isFloat({ min: 0, max: 1e9 }).toFloat(),
  query("maxPrice").optional().isFloat({ min: 0, max: 1e9 }).toFloat(),
  query("sort").optional().isIn(["newest", "price-asc", "price-desc"]),
];
export { body };
````

### Verify before moving on

`node --check src/validators/index.js` and `node --check src/utils/query.js` should return silently with exit code 0. Try a real dependency-free calculation:

```bash
node --input-type=module -e "import {pagination} from './src/utils/query.js'; console.log(pagination({page:'2',limit:'12'}))"
```

Expected: skip 12, limit 12. In Step 12 send an invalid price or invalid ID to see a 422 response.

## Step 04 — Create the database models

A Schema defines fields, validation and indexes; a Model reads/writes documents. MongoDB references use ObjectIds, and populate() replaces selected references with related document fields. Indexes support queries and uniqueness. Mongoose timestamps track creation and updates.

| Collection/model | Key relationships and reason |
|---|---|
| User | Owns listings; has role, verified/active flags, password and OTP hashes |
| Category | Optional parent category; active, references and children counters |
| Listing | belongs to User and Category; price, condition, status and images |
| Favorite | unique (user, listing) pair |
| Conversation | unique (buyer, listing) pair, seller fixed from ad owner |
| Message | belongs to conversation, sender references User |
| Report | unique (reporter, listing) pair, resolved flag |
| Cleanup | provider publicId; tracks failed image deletion retries |

### Create `src/models/user/index.js`

Password and OTP/reset fields are excluded from normal queries. tokenVersion allows invalidating old access tokens after password changes.

**Copy the entire block into this file.**

````javascript
import mongoose from "mongoose";
const { Schema, model } = mongoose;

const ref = (name) => ({
  type: Schema.Types.ObjectId,
  ref: name,
  required: true,
});

const user = new Schema(
  {
    name: { type: String, required: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true, select: false },
    role: {
      type: String,
      enum: ["user", "moderator", "admin"],
      default: "user",
    },
    city: { type: String, maxlength: 80, default: "karachi" },
    phone: { type: String, maxlength: 20, default: "" },
    active: { type: Boolean, default: true },
    verified: { type: Boolean, default: false },
    otpHash: { type: String, select: false },
    otpExpires: Date,
    otpAttempts: { type: Number, default: 0 },
    otpSent: Date,
    resetHash: { type: String, select: false },
    resetExpires: Date,
    resetSent: Date,
    resetAttempts: { type: Number, default: 0 },
    tokenVersion: { type: Number, default: 0 },
  },
  { timestamps: true }, // created_at updated_at
);
export const User = model("User", user);
````

### Create `src/models/category/index.js`

Top-level categories and subcategories use a nullable parent reference. Counts protect categories still in use.

**Copy the entire block into this file.**

````javascript
import mongoose from "mongoose";

const { Schema, model } = mongoose;

const categorySchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    },

    active: {
      type: Boolean,
      default: true,
    },

    references: {
      type: Number,
      default: 0,
      min: 0,
    },

    children: {
      type: Number,
      default: 0,
      min: 0,
    },

    parent: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate names under the same parent
categorySchema.index(
  { name: 1, parent: 1 },
  { unique: true }
);

// Optimize finding child categories
categorySchema.index({ parent: 1 });

// Optimize active category queries
categorySchema.index({ active: 1, name: 1 });

export const Category = model("Category", categorySchema);
````

### Create `src/models/ad/index.js`

A listing references its seller and category and holds image {publicId,url} objects. A soft-delete flag hides archived ads.

**Copy the entire block into this file.**

````javascript
import mongoose from "mongoose";

const { Schema, model } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });

const adSchema = new Schema(
  {
    owner: ref("User"),
    category: ref("Category"),
    title: { type: String, required: true, minlength: 5, maxlength: 100 },
    description: { type: String, required: true, minlength: 20, maxlength: 3000 },
    price: { type: Number, min: 1, required: true },
    city: { type: String, required: true, maxlength: 80 },
    status: {
      type: String,
      enum: ["draft", "pending", "published", "rejected", "sold", "archived"],
      default: "draft",
    },
    condition: { type: String, enum: ["new", "used"], default: "used" },
    deleted: { type: Boolean, default: false },
    images: [{ publicId: String, url: String }],
  },
  { timestamps: true, optimisticConcurrency: true },
);

adSchema.index({ status: 1, deleted: 1, createdAt: -1 });

// Keep the established model and collection name for database compatibility.
export const Listing = model("Listing", adSchema);
````

### Create `src/models/index.js`

Exports the three base models and adds unique favorite/conversation/report indexes plus a message index and cleanup queue.

**Copy the entire block into this file.**

````javascript
import mongoose from "mongoose";
export { Listing } from "./ad/index.js";
export { Category } from "./category/index.js";
export { User } from "./user/index.js";

const { Schema, model } = mongoose;
const ref = (name) => ({ type: Schema.Types.ObjectId, ref: name, required: true });
const favorite = new Schema({ user: ref("User"), listing: ref("Listing") }, { timestamps: true });
favorite.index({ user: 1, listing: 1 }, { unique: true });

const conversation = new Schema(
  { buyer: ref("User"), seller: ref("User"), listing: ref("Listing") },
  { timestamps: true },
);
conversation.index({ buyer: 1, listing: 1 }, { unique: true });

const message = new Schema(
  {
    conversation: ref("Conversation"),
    sender: ref("User"),
    text: { type: String, required: true, maxlength: 2000 },
  },
  { timestamps: true },
);
message.index({ conversation: 1, createdAt: -1 });

const report = new Schema(
  {
    reporter: ref("User"),
    listing: ref("Listing"),
    reason: { type: String, required: true, maxlength: 1000 },
    resolved: { type: Boolean, default: false },
  },
  { timestamps: true },
);
report.index({ reporter: 1, listing: 1 }, { unique: true });

const cleanup = new Schema(
  {
    publicId: { type: String, unique: true },
    attempts: { type: Number, default: 0 },
    lastError: String,
  },
  { timestamps: true },
);

export const Favorite = model("Favorite", favorite);
export const Conversation = model("Conversation", conversation);
export const Message = model("Message", message);
export const Report = model("Report", report);
export const Cleanup = model("Cleanup", cleanup);
````

### Verify before moving on

With Mongo still running, import models and inspect registered paths without writing data:
```bash
node --input-type=module -e "import {Listing} from './src/models/index.js'; console.log(Object.keys(Listing.schema.paths))"
```
Expect title, category, owner, status and images among the printed keys. If you get module not found, check folder names, extensions and dependency installation. Open Compass with your MONGO_URI locally after Step 11 to inspect actual documents.

## Step 05 — Connect providers for OTP and images

An adapter provides a consistent interface even when providers differ. email.send() can send via SMTP or print a local development OTP. images.upload() returns a public ID and URL; images.destroy() removes the provider object. Dependency injection lets tests replace real providers with fakes so no paid account is required.

### Create `src/config/adapter.js`

Local mode writes UUID-named images under uploads; Cloudinary uses upload_stream and destroy. SMTP uses Nodemailer. Production intentionally requires Cloudinary and SMTP.

**Copy the entire block into this file.**

````javascript
import nodemailer from "nodemailer";
import { v2 as cloudinary } from "cloudinary";
import { mkdir, writeFile, unlink } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { fileTypeFromBuffer } from "file-type";

export function adapters(env = process.env) {
  const production = env.NODE_ENV === "production";
  const local = (env.IMAGE_DRIVER || "local") === "local";
  const uploadDir = path.resolve(env.UPLOAD_DIR || "uploads");
  const origin = (env.PUBLIC_API_ORIGIN || "http://localhost:4000").replace(/\/$/, "");
  if (production && (!env.SMTP_HOST || local)) throw new Error("Production requires SMTP and Cloudinary");
  if (!local) {
    for (const key of ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"])
      if (!env[key]) throw new Error("Missing " + key);
    cloudinary.config({ cloud_name: env.CLOUDINARY_CLOUD_NAME, api_key: env.CLOUDINARY_API_KEY, api_secret: env.CLOUDINARY_API_SECRET, secure: true });
  }
  const smtp = env.SMTP_HOST && nodemailer.createTransport({
    host: env.SMTP_HOST, port: Number(env.SMTP_PORT || 587), secure: env.SMTP_PORT === "465",
    ...(env.SMTP_USER ? { auth: { user: env.SMTP_USER, pass: env.SMTP_PASS } } : {}),
  });
  return {
    uploadDir: local ? uploadDir : undefined,
    email: { async send(to, code, purpose = "verification") {
      if (!smtp) { console.info("[development OTP]", to, code); return; }
      await smtp.sendMail({ from: env.MAIL_FROM, to, subject: purpose === "reset" ? "Reset your marketplace password" : "Verify your marketplace account", text: "Your code is " + code + ". It expires in ten minutes." });
    }},
    images: local ? {
      async upload(buffer) {
        const type = await fileTypeFromBuffer(buffer);
        const publicId = randomUUID() + "." + type.ext;
        await mkdir(uploadDir, { recursive: true });
        await writeFile(path.join(uploadDir, publicId), buffer, { flag: "wx" });
        return { publicId, url: origin + "/uploads/" + publicId };
      },
      async destroy(publicId) {
        if (!/^[a-f0-9-]+\.(jpg|png|webp)$/.test(publicId)) throw new Error("Invalid local image ID");
        await unlink(path.join(uploadDir, publicId)).catch(e => { if (e.code !== "ENOENT") throw e; });
      }
    } : {
      upload(buffer) {
        return new Promise((resolve, reject) => {
          cloudinary.uploader.upload_stream({ folder: "classifieds", resource_type: "image", allowed_formats: ["jpg", "jpeg", "png", "webp"] }, (error, result) => {
            if (error) return reject(error);
            resolve({ publicId: result.public_id, url: result.secure_url });
          }).end(buffer);
        });
      },
      async destroy(publicId) {
        const result = await cloudinary.uploader.destroy(publicId, { resource_type: "image", invalidate: true });
        if (!["ok", "not found"].includes(result.result)) throw new Error("Image deletion failed");
      }
    }
  };
}
````

### Verify before moving on

Run `node --check src/config/adapter.js`. With .env local, run the following from the root:

```bash
node --env-file=.env --input-type=module -e "import {adapters} from './src/config/adapter.js'; const a=adapters(); console.log(typeof a.images.upload, typeof a.email.send, Boolean(a.uploadDir))"
```

Expected: function function true. Do not paste Cloudinary/SMTP secrets into any source file. For cloud mode later change IMAGE_DRIVER=cloudinary, CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET; set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS and MAIL_FROM for delivery. Keep NODE_ENV unset/development while practicing. Changing providers for existing image IDs requires migration.

## Step 06 — Authentication, OTP and JWT

Authentication answers who is calling; authorization checks what they can do. bcrypt hashes passwords with salt, while JWT is signed and has a one-day expiry. Verify with OTP before login; reset OTP purpose differs from account verification. Codes expire in ten minutes, have five attempts and resend throttling.

### Create `src/services/auth/index.js`

signup stores the hashed password/code, verify consumes a correct OTP, login returns token and sanitized user. forgot/reset use separate purpose-scoped OTP hashes; resetting increments tokenVersion.

**Copy the entire block into this file.**

````javascript
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { User } from "../../models/user/index.js";
import { assert, publicUser } from "../../utils/errors.js";
import { makeOtp, hashOtp } from "../../utils/otp.js";

export function authService({ config, email, clock = () => new Date() }) {
  const token = (user) =>
    jwt.sign({ version: user.tokenVersion || 0 }, config.jwtSecret, {
      subject: user.id,
      algorithm: "HS256",
      issuer: "basit-marketplace",
      audience: "marketplace-client",
      expiresIn: "1d",
    });
  return {
    async signup({ name, email: address, password }) {
      const code = makeOtp();
      const now = clock(); // new Date()
      const user = await User.create({
        name,
        email: address,
        password: await bcrypt.hash(password, 12),
        otpHash: hashOtp(address, code, config.otpSecret),
        otpExpires: new Date(+now + 600000),
        otpSent: now,
      });
      await email.send(address, code);
      return publicUser(user);
    },
    async resend({ email: address }) {
      const now = clock();
      const code = makeOtp();
      const user = await User.findOneAndUpdate(
        {
          email: address,
          verified: false,
          active: true,
          otpSent: { $lte: new Date(+now - 60000) },
        },
        {
          $set: {
            otpHash: hashOtp(address, code, config.otpSecret),
            otpExpires: new Date(+now + 600000),
            otpSent: now,
            otpAttempts: 0,
          },
        },
        { new: true },
      );
      assert(user, 429, "Cannot resend yet; wait 60 seconds or check account");
      await email.send(address, code);
      return { message: "Code sent" };
    },
    async verify({ email: address, code }) {
      const now = clock();
      const user = await User.findOneAndUpdate(
        {
          email: address,
          verified: false,
          active: true,
          otpExpires: { $gt: now },
          otpAttempts: { $lt: 5 },
          otpHash: hashOtp(address, code, config.otpSecret),
        },
        { $set: { verified: true }, $unset: { otpHash: 1, otpExpires: 1 } },
        { new: true },
      );
      if (!user) {
        await User.updateOne(
          {
            email: address,
            verified: false,
            otpExpires: { $gt: now },
            otpAttempts: { $lt: 5 },
          },
          { $inc: { otpAttempts: 1 } },
        );
        assert(false, 400, "Invalid, expired or already used code");
      }
      return { user: publicUser(user) };
    },
    async forgot({ email: address }) {
      const now = clock(), code = makeOtp();
      const user = await User.findOneAndUpdate({
        email: address, active: true, verified: true,
        $or: [{ resetSent: { $exists: false } }, { resetSent: { $lte: new Date(+now - 60000) } }]
      }, { $set: { resetHash: hashOtp("reset:" + address, code, config.otpSecret), resetExpires: new Date(+now + 600000), resetSent: now, resetAttempts: 0 } });
      if (user) await email.send(address, code, "reset");
      return { message: "If the account can receive a reset code, one will be sent." };
    },
    async reset({ email: address, code, password }) {
      const now = clock();
      const hash = await bcrypt.hash(password, 12);
      const user = await User.findOneAndUpdate({
        email: address, active: true, verified: true, resetExpires: { $gt: now }, resetAttempts: { $lt: 5 },
        resetHash: hashOtp("reset:" + address, code, config.otpSecret)
      }, { $set: { password: hash }, $unset: { resetHash: 1, resetExpires: 1 }, $inc: { tokenVersion: 1 } });
      if (!user) {
        await User.updateOne({ email: address, resetExpires: { $gt: now }, resetAttempts: { $lt: 5 } }, { $inc: { resetAttempts: 1 } });
        assert(false, 400, "Invalid or expired reset code");
      }
      return { changed: true };
    },
    async login({ email: address, password }) {
      const user = await User.findOne({ email: address }).select("+password");
      assert(
        user && (await bcrypt.compare(password, user.password)),
        401,
        "Invalid credentials",
      );
      assert(
        user.active && user.verified,
        403,
        "Account must be active and verified",
      );
      return { token: token(user), user: publicUser(user) };
    },
  };
}
````

### Create `src/middleware/auth.js`

Reads Bearer token, verifies signature/issuer/audience, loads active verified user, checks tokenVersion, and provides role middleware for restricted operations.

**Copy the entire block into this file.**

````javascript
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { User } from "../models/user/index.js";
import { assert } from "../utils/errors.js";

export const authenticate = (config) => async (req, res, next) => {
  const bearer = req.headers.authorization;
  assert(bearer?.startsWith("Bearer "), 401, "Bearer token required");
  let decoded;
  try {
    decoded = jwt.verify(bearer.slice(7), config.jwtSecret, {
      algorithms: ["HS256"],
      issuer: "basit-marketplace",
      audience: "marketplace-client",
    });
  } catch {
    assert(false, 401, "Invalid or expired token");
  }
  assert(
    typeof decoded.sub === "string" && mongoose.isValidObjectId(decoded.sub),
    401,
    "Invalid token subject",
  );
  const user = await User.findById(decoded.sub);
  assert(user?.active && user.verified && (decoded.version || 0) === (user.tokenVersion || 0), 401, "Account unavailable");
  req.user = user;
  next();
}

export const roles =
  (...allowed) =>
  (req, res, next) => {
    assert(allowed.includes(req.user.role), 403, "Role not allowed");
    next();
  };
````

### Create `src/routes/auth/index.js`

POST signup/verify/resend/login/forgot/reset routes connect validation, rate limiting and the auth service.

**Copy the entire block into this file.**

````javascript
import { Router } from "express";

import {
  validate,
  id,
  credentials,
  listingRules,
  makeListingRules,
  pageRules,
  body,
} from "../../validators/index.js";
import { respond } from "../../controllers/http.js";
import { authService } from "../../services/auth/index.js";

import { publicUser } from "../../utils/errors.js";

import { rateLimit } from "../../middleware/error.js";

export function authRoutes(dependencies) {
  const router = Router();

  const authLimit = rateLimit();

  const account = authService(dependencies);

  router.post(
    "/signup",
    authLimit,
    validate([
      ...credentials,
      body("name").isString().trim().isLength({ min: 2, max: 80 }),
    ]),
    respond((req) => account.signup(req.body), 201),
  );
  router.post(
    "/verify",
    authLimit,
    validate([
      body("email").isEmail().normalizeEmail(),
      body("code").matches(/^\d{6}$/),
    ]),
    respond((req) => account.verify(req.body)),
  );
  router.post(
    "/resend",
    authLimit,
    validate([body("email").isEmail().normalizeEmail()]),
    respond((req) => account.resend(req.body)),
  );
  router.post(
    "/login",
    authLimit,
    validate(credentials),
    respond((req) => account.login(req.body)),
  );
  router.post("/forgot", authLimit, validate([body("email").isEmail().normalizeEmail()]), respond(req => account.forgot(req.body)));
  router.post("/reset", authLimit, validate([...credentials, body("code").matches(/^\d{6}$/)]), respond(req => account.reset(req.body)));
  return router;
}
const pickAd = (body) =>
  Object.fromEntries(
    ["title", "description", "price", "city", "category", "condition"]
      .filter((key) => body[key] !== undefined)
      .map((key) => [key, body[key]]),
  );
````

### Verify before moving on

Run `node --check src/services/auth/index.js`, `node --check src/middleware/auth.js`, `node --check src/routes/auth/index.js`. The actual signup → terminal OTP → verify → login → protected request lab is Step 12A. Until the router is mounted, do not expect HTTP endpoints to respond.

## Step 07 — User and category management

CRUD means Create, Read, Update, Delete. Users may change their profile but cannot grant themselves permissions. Category creation and edits are admin-only; public category search returns active categories. Category status changes cascade via transactions, and referenced categories are protected from deletion.

### Create `src/services/user/index.js`

Profile update, password change, account deactivation and administrator user management.

**Copy the entire block into this file.**

````javascript
import bcrypt from "bcrypt";
import { User } from "../../models/user/index.js";
import { assert, publicUser } from "../../utils/errors.js";
import { pagination } from "../../utils/query.js";

export const userService = {
  async deactivate(user) {
    await User.updateOne({ _id: user.id }, { $set: { active: false } });
    return { deactivated: true };
  },
  async profile(user, data) {
    Object.assign(user, data);
    
    return publicUser(await user.save());
  },
  async password(user, oldPassword, password) {
    const fresh = await User.findById(user.id).select("+password");
    const comparePassword = await bcrypt.compare(oldPassword, fresh.password);
    assert(comparePassword, 401, "Invalid credentials");
    
    fresh.password = await bcrypt.hash(password, 12);
    fresh.tokenVersion = (fresh.tokenVersion || 0) + 1;
    await fresh.save();
    return { changed: true, note: "Sign in again after changing the password" };
  },
  async users(query) {
    const { skip, limit } = pagination(query);
    return (await User.find().skip(skip).limit(limit)).map(publicUser);
  },
  async manageUser(actor, id, data) {
    assert(actor.id !== id, 409, "Use another admin to manage this account");
    const user = await User.findByIdAndUpdate(
      id,
      { $set: data },
      { new: true, runValidators: true },
    );
    assert(user, 404, "User missing");
    return publicUser(user);
  },
};
````

### Create `src/routes/user/index.js`

/me is for any authenticated account, while listing all users or administering another account uses the admin role.

**Copy the entire block into this file.**

````javascript
import { Router } from "express";
import { authenticate, roles } from "../../middleware/auth.js";
import { validate, id, pageRules, body } from "../../validators/index.js";
import { respond } from "../../controllers/http.js";
import { publicUser } from "../../utils/errors.js";
import { userService } from "../../services/user/index.js";

export function userRoutes(dependencies) {
  const router = Router();
  const auth = authenticate(dependencies.config);
  const admin = roles("admin");

  router.get("/me", auth, respond((req) => publicUser(req.user)));
  router.patch(
    "/me",
    auth,
    validate([
      body("name").isString().trim().isLength({ min: 2, max: 80 }),
      body("city").optional().isString().trim().isLength({ max: 80 }),
      body("phone").optional({ values: "falsy" }).matches(/^\+?[0-9 -]{7,20}$/),
    ]),
    respond((req) =>
      userService.profile(
        req.user,
        Object.fromEntries(
          ["name", "city", "phone"]
            .filter((key) => req.body[key] !== undefined)
            .map((key) => [key, req.body[key]]),
        ),
      ),
    ),
  );
  router.patch(
    "/me/password",
    auth,
    validate([
      body("oldPassword").isString(),
      body("password")
        .isString()
        .isLength({ min: 12, max: 72 })
        .custom((value) => Buffer.byteLength(value) <= 72),
    ]),
    respond((req) => userService.password(req.user, req.body.oldPassword, req.body.password)),
  );
  router.delete("/me", auth, respond((req) => userService.deactivate(req.user)));
  router.get("/", auth, admin, validate(pageRules), respond((req) => userService.users(req.query)));
  router.patch(
    "/:id",
    auth,
    admin,
    validate([id(), body("role").isIn(["user", "moderator", "admin"]), body("active").custom(value => typeof value === "boolean")]),
    respond((req) =>
      userService.manageUser(req.user, req.params.id, {
        role: req.body.role,
        active: req.body.active,
      }),
    ),
  );

  return router;
}
````

### Create `src/services/category/index.js`

Creates categories, supports nested categories, checks references/children, and propagates active state to descendants.

**Copy the entire block into this file.**

````javascript
import mongoose from "mongoose";
import { Category } from "../../models/category/index.js";
import { assert } from "../../utils/errors.js";

export const categoryService = {
async all() { return Category.find().sort({ name: 1 }).limit(500); },
async categories() {
    return Category.find({ active: true }).sort({ name: 1 }).limit(500);
  },
async createCategory(data) {
    let parent;
    if (data.parent) {
      parent = await Category.findOneAndUpdate(
        { _id: data.parent, active: true, parent: null },
        { $inc: { children: 1 } },
        { new: true },
      );
      assert(parent, 422, "Active top-level parent required");
    }
    try {
      return await Category.create({
        name: data.name,
        slug:
          data.slug ||
          data.name
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-|-$/g, ""),
        parent: data.parent || null,
      });
    } catch (error) {
      if (parent) await Category.updateOne({ _id: parent.id }, { $inc: { children: -1 } });
      throw error;
    }
  },
async editCategory(id, data) {
    const category = await Category.findByIdAndUpdate(
      id,
      { $set: data },
      { new: true, runValidators: true },
    );
    assert(category, 404, "Category missing");
    return category;
  },
async deleteCategory(id) {
    const category = await Category.findOneAndDelete({ _id: id, references: 0, children: 0 });
    assert(category, 409, "Category missing or still contains ads/children");
    if (category.parent)
      await Category.updateOne({ _id: category.parent }, { $inc: { children: -1 } });
    return { deleted: true };
  },
async manageCategory(id, data) {
  // 1. Validate category ID
  assert(
    mongoose.isObjectIdOrHexString(id),
    422,
    "Invalid category ID"
  );

  // 2. Validate active status
  assert(
    typeof data?.active === "boolean",
    422,
    "Active status must be true or false"
  );

  const { active } = data;

  // 3. Start transaction
  return mongoose.connection.transaction(async (session) => {

    // 4. Find category
    const category = await Category.findById(id)
      .session(session);

    assert(category, 404, "Category not found");

    const isParent = category.parent === null;

    // 5. Validate parent when activating a child
    if (!isParent && active) {
      const parent = await Category.findOneAndUpdate(
        {
          _id: category.parent,
          active: true,
          parent: null,
        },
        {
          $inc: { __v: 1 },
        },
        {
          new: true,
          session,
        }
      );

      assert(
        parent,
        409,
        "Parent category must be active before activating this category"
      );
    }

    // 6. Update selected category
    const updatedCategory = await Category.findByIdAndUpdate(
      id,
      {
        $set: { active },
        $inc: { __v: 1 },
      },
      {
        new: true,
        runValidators: true,
        session,
      }
    );

    assert(updatedCategory, 404, "Category not found");

    let updatedChildren = 0;

    // 7. Update all children if selected category is a parent
    if (isParent) {
      const result = await Category.updateMany(
        { parent: category._id },
        {
          $set: { active },
          $inc: { __v: 1 },
        },
        {
          session,
          runValidators: true,
        }
      );

      updatedChildren = result.matchedCount;
    }

    // 8. Return response
    return {
      message: `Category ${active ? "activated" : "deactivated"} successfully`,
      category: updatedCategory,
      updatedChildren,
    };
  });
},
};
````

### Create `src/routes/category/index.js`

Public GET and admin-only category create/rename/status/delete. The status endpoint avoids applying arbitrary client fields.

**Copy the entire block into this file.**

````javascript
import { Router } from "express";
import { respond } from "../../controllers/http.js";
import { authenticate, roles } from "../../middleware/auth.js";
import { categoryService } from "../../services/category/index.js";
import { body, id, onlyFields, validate } from "../../validators/index.js";

export function categoryRoutes(dependencies) {
const router = Router();
const auth = authenticate(dependencies.config);
const admin = roles("admin");

router.get(
    "/",
    respond(() => categoryService.categories()),
  );
router.get("/admin", auth, admin, respond(() => categoryService.all()));
router.post(
    "/",
    auth,
    admin,
    validate([
      body("name").isString().trim().isLength({ min: 2, max: 80 }),
      body("parent").optional({ values: "null" }).isMongoId(),
      body("slug")
        .optional()
        .isString()
        .toLowerCase()
        .matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    ]),
    respond((req) => categoryService.createCategory(req.body), 201),
  );
router.patch(
    "/:id",
    auth,
    admin,
    validate([
      id(),
      body("name").optional().isString().trim().isLength({ min: 2, max: 80 }),
      
    ]),
    respond((req) =>
      categoryService.editCategory(
        req.params.id,
        Object.fromEntries(
          ["name"]
            .filter((key) => req.body[key] !== undefined)
            .map((key) => [key, req.body[key]]),
        ),
      ),
    ),
  );
  router.patch(
    "/:id/status",
    auth,
    admin,
    validate([
      id(),
      onlyFields("active"),
      body("active").custom((value) => typeof value === "boolean"),
    ]),
    respond((req) => categoryService.manageCategory(req.params.id, req.body)),
  );

router.delete(
    "/:id",
    auth,
    admin,
    validate([id()]),
    respond((req) => categoryService.deleteCategory(req.params.id)),
  );
return router;
}
````

### Verify before moving on

Run `node --check src/services/user/index.js` and `node --check src/services/category/index.js`. Step 12B verifies that ordinary users get 403 when calling admin routes, and that a parent with children cannot simply be removed. Inspect the query conditions where references and child counts are checked.

## Step 08 — Listing CRUD, upload service and publication states

The ad owner can manage their listings. Model-level data and service-level rules both matter. A newly created listing is a draft. To submit it, add at least one image. Staff approval changes pending to published, rejection allows editing; sold and archived records are not publicly browsable. Editing pending/published/rejected listings returns them to draft; submit again.

```text
draft -> pending -> published -> sold -> archived
            |          |
         rejected    edit -> draft
            | 
         edit -> draft
```
In the upload flow, Multer reads multipart files into Buffer objects, enforces 5 MB each and 5 files per batch. The service validates magic bytes, limits total images to 8 and stores provider metadata. Provider errors trigger cleanup retries. Never accept an arbitrary file just because its extension says JPG.

### Create `src/services/ad/index.js`

Checks ownership and active category, implements search/filter, sorts results, edits data and enforces state transitions. Category reference counts are adjusted with compensation on ordinary failure.

**Copy the entire block into this file.**

````javascript
import { Listing } from "../../models/ad/index.js";
import { User } from "../../models/user/index.js";
import { Category } from "../../models/category/index.js";
import { assert } from "../../utils/errors.js";
import { listingQuery, pagination } from "../../utils/query.js";

export async function owned(id, user) {
  const ad = await Listing.findOne({ _id: id, owner: user.id, deleted: false });
  assert(ad, 404, "Ad unavailable");
  return ad;
}

export const adService = {
    async createAd(user, data) {
        const category = await Category.findOneAndUpdate(
        { _id: data.category, active: true },
        { $inc: { references: 1 } },
        { new: true },
        );
        assert(category, 422, "Active category required");
        try {
        return await Listing.create({ ...data, owner: user.id });
        } catch (error) {
        await Category.updateOne({ _id: category.id }, { $inc: { references: -1 } });
        throw error;
        }
    },
    async ads(query) {
        const { skip, limit } = pagination(query);
        const filter = listingQuery(query);
        const categories = await Category.find({ active: true, ...(query.category ? { $or: [{ _id: query.category }, { parent: query.category }] } : {}) }).select("_id");
        filter.category = { $in: categories.map(c => c._id) };
        filter.owner = { $in: await User.distinct("_id", { active: true, verified: true }) };
        return Listing.find(filter)
        .sort({
            [query.sort === "price-asc" || query.sort === "price-desc" ? "price" : "createdAt"]:
            query.sort === "price-asc" ? 1 : -1,
            _id: -1,
        })
        .skip(skip)
        .limit(limit)
        .select("-__v").populate("category", "name slug").populate("owner", "name");
    },
    async ad(id, user) {
        const ad = await Listing.findOne({
        _id: id,
        deleted: false,
        $or: [{ status: "published" }, ...(user ? [{ owner: user.id }] : [])],
        });
        assert(ad, 404, "Ad unavailable");
        if (!user || String(ad.owner) !== user.id) assert(await Category.exists({ _id: ad.category, active: true }) && await User.exists({ _id: ad.owner, active: true, verified: true }), 404, "Ad unavailable");
        return ad.populate([{ path: "category", select: "name slug" }, { path: "owner", select: "name city" }]);
    },
    async ownAd(user, id) { return (await owned(id, user)).populate("category", "name slug"); },
    async mine(user, query) {
        const { skip, limit } = pagination(query);
        return Listing.find({ owner: user.id, deleted: false })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit).populate("category", "name slug");
    },
    async editAd(user, id, data) {
        const ad = await owned(id, user);
        assert(
        ["draft", "pending", "published", "rejected"].includes(ad.status),
        409,
        "Cannot edit sold or archived ad",
        );
        const previous = String(ad.category);
        let reserved = false;
        if (data.category && data.category !== previous) {
        assert(
            await Category.findOneAndUpdate(
            { _id: data.category, active: true },
            { $inc: { references: 1 } },
            ),
            422,
            "Active category required",
        );
        reserved = true;
        }
        Object.assign(ad, data);
        if (["published", "rejected", "pending"].includes(ad.status)) ad.status = "draft";
        let result;
        try {
        result = await ad.save();
        } catch (error) {
        if (reserved) await Category.updateOne({ _id: data.category }, { $inc: { references: -1 } });
        throw error;
        }
        if (reserved) await Category.updateOne({ _id: previous }, { $inc: { references: -1 } });
        return result;
    },
    async transition(user, id, action) {
        const states = {
        publish: [["draft"], "pending"],
        sold: [["published"], "sold"],
        delete: [["draft", "pending", "published", "sold", "rejected"], "archived"],
        };
        const [from, to] = states[action];
        if (action === "publish") {
          const current = await owned(id, user);
          assert(await Category.exists({ _id: current.category, active: true }), 422, "Active category required");
        }
        const ad = await Listing.findOneAndUpdate(
        {
            _id: id,
            owner: user.id,
            deleted: false,
            status: { $in: from },
            ...(action === "publish" ? { "images.0": { $exists: true } } : {}),
        },
        { $set: { status: to, ...(action === "delete" ? { deleted: true } : {}) }, $inc: { __v: 1 } },
        { new: true },
        );
        assert(ad, 409, "Invalid transition or unavailable ad");
        if (action === "delete")
        await Category.updateOne({ _id: ad.category }, { $inc: { references: -1 } });
        return ad;
    }
};
````

### Create `src/services/images/index.js`

Validates actual bytes, uploads using injected provider, compensates after partial errors, removes image entries and retries failed deletion.

**Copy the entire block into this file.**

````javascript
import { fileTypeFromBuffer } from "file-type";
import { Cleanup } from "../../models/index.js";
import { assert } from "../../utils/errors.js";
import { owned } from "../ad/index.js";

export function imageService(images) {
  async function remove(publicId) {
    try {
      await images.destroy(publicId);
      await Cleanup.deleteOne({ publicId });
    } catch {
      await Cleanup.updateOne(
        { publicId },
        { $set: { lastError: "Provider cleanup failed" }, $inc: { attempts: 1 } },
        { upsert: true },
      );
    }
  }
  return {
    async add(user, id, files) {
      assert(files?.length > 0, 422, "Upload at least one image");
      const ad = await owned(id, user);
      assert(["draft", "pending", "published"].includes(ad.status), 409, "Ad is not editable");
      assert(ad.images.length + files.length <= 8, 422, "At most eight images per ad");
      for (const file of files) {
        const type = await fileTypeFromBuffer(file.buffer).catch(() => null);
        assert(
          type &&
            ["image/jpeg", "image/png", "image/webp"].includes(type.mime) &&
            type.mime === file.mimetype,
          422,
          "Image bytes do not match allowed content",
        );
      }
      const uploaded = [];
      try {
        for (const file of files) uploaded.push(await images.upload(file.buffer));
        ad.images.push(...uploaded);
        if (ad.status === "published" || ad.status === "pending") ad.status = "draft";
        await ad.save();
        return ad;
      } catch (error) {
        await Promise.all(uploaded.map((image) => remove(image.publicId)));
        throw error;
      }
    },
    async remove(user, id, publicId) {
      const ad = await owned(id, user);
      assert(["draft", "pending", "published"].includes(ad.status), 409, "Ad is not editable");
      assert(
        ad.images.some((image) => image.publicId === publicId),
        404,
        "Image missing",
      );
      ad.images = ad.images.filter((image) => image.publicId !== publicId);
      if (ad.status === "published" || ad.status === "pending") ad.status = "draft";
      await ad.save();
      await remove(publicId);
      return ad;
    },
    async cleanup(publicIds) {
      for (const publicId of publicIds) await remove(publicId);
    },
    async recover() {
      const jobs = await Cleanup.find().limit(100);
      for (const job of jobs) await remove(job.publicId);
      return { attempted: jobs.length };
    },
  };
}
````

### Create `src/routes/ad/index.js`

Routes public listing search and detail, private drafts and editing, publish/sold/delete actions plus multipart images. The field name is exactly images.

**Copy the entire block into this file.**

````javascript
import { Router } from "express";
import multer from "multer";
import { respond } from "../../controllers/http.js";
import { authenticate } from "../../middleware/auth.js";
import { adService } from "../../services/ad/index.js";
import { imageService } from "../../services/images/index.js";
import {
    body,
    id,
    listingRules,
    makeListingRules,
    pageRules,
    validate,
} from "../../validators/index.js";

const pickAd = (body) =>
  Object.fromEntries(
    ["title", "description", "price", "city", "category", "condition"]
      .filter((key) => body[key] !== undefined)
      .map((key) => [key, body[key]]),
  );

export function adRoutes(dependencies) {
const router = Router();
const auth = authenticate(dependencies.config);
const image = imageService(dependencies.images);
const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 ** 2, files: 5, fields: 0 },
  });
router.get(
    "/mine",
    auth,
    validate(pageRules),
    respond((req) => adService.mine(req.user, req.query)),
  );
router.get(
    "/",
    validate(pageRules),
    respond((req) => adService.ads(req.query)),
  );
router.post(
    "/",
    auth,
    validate(listingRules),
    respond((req) => adService.createAd(req.user, pickAd(req.body)), 201),
  );
router.get("/mine/:id", auth, validate([id()]), respond((req) => adService.ownAd(req.user, req.params.id)));
router.get(
    "/:id",
    validate([id()]),
    respond((req) => adService.ad(req.params.id)),
  );
router.patch(
    "/:id",
    auth,
    validate([id(), ...makeListingRules(true)]),
    respond((req) => adService.editAd(req.user, req.params.id, pickAd(req.body))),
  );
for (const action of ["publish", "sold", "delete"])
    router.post(
      `/:id/${action}`,
      auth,
      validate([id()]),
      respond(async (req) => {
        const ad = await adService.transition(req.user, req.params.id, action);
        if (action === "delete") await image.cleanup(ad.images.map((item) => item.publicId));
        return ad;
      }),
    );
router.post(
    "/:id/images",
    auth,
    validate([id()]),
    upload.array("images", 5),
    respond((req) => image.add(req.user, req.params.id, req.files), 201),
  );
router.delete(
    "/:id/images",
    auth,
    validate([id(), body("publicId").isString().isLength({ max: 250 })]),
    respond((req) => image.remove(req.user, req.params.id, req.body.publicId)),
  );

return router;
}
````

### Verify before moving on

Run `node --check src/services/ad/index.js` and `node --check src/routes/ad/index.js`. Trace the publish filter: draft + owner + non-deleted + at least one image. Step 12C uses the exact API body and a real test image. Then test a text file with a renamed .jpg extension and attempt a sixth file in one batch; both must be rejected.

## Step 09 — Marketplace interactions and moderation

Favorites are per user. A conversation is for a buyer and seller associated with a listing. Messages are only visible to participants. A report can be resolved by staff. Staff approval is server-side, not a UI flag.

### Create `src/services/marketplace/index.js`

Handles favorite upsert/removal, conversation creation and participant checks, message creation, pending ads, report resolving and moderator decisions.

**Copy the entire block into this file.**

````javascript
import { Category, Conversation, Favorite, Listing, Message, Report, User } from '../../models/index.js';
import { assert } from "../../utils/errors.js";
import { pagination } from "../../utils/query.js";

export async function participant(id, user) {
  const conversation = await Conversation.findOne({
    _id: id,
    $or: [{ buyer: user.id }, { seller: user.id }],
  });
  assert(conversation, 404, "Conversation unavailable");
  return conversation;
}
export const market = {
async favorite(user, id) {
    assert(
      await Listing.exists({ _id: id, status: "published", deleted: false }),
      404,
      "Ad unavailable",
    );
    return Favorite.findOneAndUpdate(
      { user: user.id, listing: id },
      { $setOnInsert: { user: user.id, listing: id } },
      { upsert: true, new: true },
    );
  },
async favorites(user, query) {
    const { skip, limit } = pagination(query);
    const records = await Favorite.find({ user: user.id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({ path: "listing", match: { status: "published", deleted: false } });
    return records.filter((record) => record.listing);
  },
async unfavorite(user, id) {
    await Favorite.deleteOne({ user: user.id, listing: id });
    return { removed: true };
  },
async openConversation(user, id) {
    const ad = await Listing.findOne({ _id: id, status: "published", deleted: false });
    assert(ad && await Category.exists({ _id: ad.category, active: true }) && await User.exists({ _id: ad.owner, active: true, verified: true }) && String(ad.owner) !== user.id, 404, "Ad unavailable for conversation");
    return Conversation.findOneAndUpdate(
      { buyer: user.id, listing: id },
      { $setOnInsert: { buyer: user.id, seller: ad.owner, listing: id } },
      { upsert: true, new: true },
    );
  },
async conversations(user, query) {
    const { skip, limit } = pagination(query);
    return Conversation.find({ $or: [{ buyer: user.id }, { seller: user.id }] })
      .sort({ updatedAt: -1 })
      .skip(skip)
      .limit(limit).populate("listing", "title images status").populate("buyer seller", "name");
  },
async messages(user, id, query) {
    await participant(id, user);
    const { skip, limit } = pagination(query);
    return Message.find({ conversation: id }).sort({ createdAt: -1 }).skip(skip).limit(limit);
  },
async send(user, id, text) {
    await participant(id, user);
    const message = await Message.create({ conversation: id, sender: user.id, text });
    await Conversation.updateOne({ _id: id }, { $set: { updatedAt: new Date() } });
    return message;
  },
async report(user, id, reason) {
    assert(
      await Listing.exists({ _id: id, status: "published", deleted: false }),
      404,
      "Ad unavailable",
    );
    return Report.create({ reporter: user.id, listing: id, reason });
  },
async reports(query) {
    const { skip, limit } = pagination(query);
    return Report.find({ resolved: false }).sort({ createdAt: -1 }).skip(skip).limit(limit).populate("listing", "title status").populate("reporter", "name");
  },
async resolve(id) {
    const report = await Report.findByIdAndUpdate(id, { resolved: true }, { new: true });
    assert(report, 404, "Report missing");
    return report;
  },
async pending(query) {
    const { skip, limit } = pagination(query);
    return Listing.find({ status: "pending", deleted: false }).sort({ createdAt: 1 }).skip(skip).limit(limit).populate("owner", "name").populate("category", "name");
  },
async moderate(id, decision) {
    if (decision === "approve") {
      const candidate = await Listing.findOne({ _id: id, status: "pending", deleted: false });
      assert(candidate && await Category.exists({ _id: candidate.category, active: true }) && await User.exists({ _id: candidate.owner, active: true, verified: true }), 409, "Seller or category unavailable");
    }
    const ad = await Listing.findOneAndUpdate(
      { _id: id, status: "pending", deleted: false, ...(decision === "approve" ? { "images.0": { $exists: true } } : {}) },
      { $set: { status: decision === "approve" ? "published" : "rejected" }, $inc: { __v: 1 } },
      { new: true },
    );
    assert(ad, 409, "Ad is no longer pending");
    return ad;
  }
};
````

### Create `src/routes/marketplace/index.js`

Mounts authenticated interaction endpoints and admin/moderator guards for reporting and approval operations.

**Copy the entire block into this file.**

````javascript
import { Router } from "express";
import { authenticate, roles } from "../../middleware/auth.js";
import { respond } from "../../controllers/http.js";
import { market } from "../../services/marketplace/index.js";
import { id, body, pageRules, validate } from "../../validators/index.js";
export function marketplaceRoutes(deps) {
  const r = Router();
  const staff = roles("admin", "moderator");
  r.use(authenticate(deps.config));
  r.get("/favorites", validate(pageRules), respond(req => market.favorites(req.user, req.query)));
  r.put("/favorites/:id", validate([id()]), respond(req => market.favorite(req.user, req.params.id)));
  r.delete("/favorites/:id", validate([id()]), respond(req => market.unfavorite(req.user, req.params.id)));
  r.post("/conversations/:id", validate([id()]), respond(req => market.openConversation(req.user, req.params.id), 201));
  r.get("/conversations", validate(pageRules), respond(req => market.conversations(req.user, req.query)));
  r.get("/conversations/:id/messages", validate([id(), ...pageRules]), respond(req => market.messages(req.user, req.params.id, req.query)));
  r.post("/conversations/:id/messages", validate([id(), body("text").isString().trim().isLength({min:1,max:2000})]), respond(req => market.send(req.user, req.params.id, req.body.text), 201));
  r.post("/reports/:id", validate([id(), body("reason").isString().trim().isLength({min:5,max:1000})]), respond(req => market.report(req.user, req.params.id, req.body.reason), 201));
  r.get("/moderation/reports", staff, validate(pageRules), respond(req => market.reports(req.query)));
  r.patch("/moderation/reports/:id", staff, validate([id()]), respond(req => market.resolve(req.params.id)));
  r.get("/moderation/pending", staff, validate(pageRules), respond(req => market.pending(req.query)));
  r.patch("/moderation/ads/:id", staff, validate([id(), body("decision").isIn(["approve","reject"])]), respond(req => market.moderate(req.params.id, req.body.decision)));
  return r;
}
````

### Verify before moving on

Run `node --check src/services/marketplace/index.js`. In Step 12D, use isolated buyer/seller/admin accounts: unauthorized actor must not be able to read a private conversation. Review the difference between current user ID, listing ID and conversation ID.

## Step 10 — Wire the complete application

Now every imported module exists. app.js builds an Express instance with dependency injection, CORS, rate limit, JSON parsing, static image paths, API routing and error handlers. server.js connects to MongoDB before listening, sets up cleanup and shuts down cleanly.

### Create `src/routes/index.js`

Mounts each route module under /api/auth, /api/users, /api/category, /api/ads, /api/market.

**Copy the entire block into this file.**

````javascript
import { Router } from "express";
import { authRoutes } from "./auth/index.js";
import { categoryRoutes } from "./category/index.js";
import { userRoutes } from "./user/index.js";
import { adRoutes } from "./ad/index.js";
import { marketplaceRoutes } from "./marketplace/index.js";

export function routes(dependencies) {
  const router = Router();
  
  router.use("/auth", authRoutes(dependencies));
  router.use("/users", userRoutes(dependencies));
  router.use("/category", categoryRoutes(dependencies));
  router.use("/ads", adRoutes(dependencies));
  router.use("/market", marketplaceRoutes(dependencies));
  
  return router;
}
````

### Create `src/app.js`

Defines /health and /test smoke endpoints, mounts routers and ends with a 404 and the error middleware.

**Copy the entire block into this file.**

````javascript
import express from "express";
import { routes } from "./routes/index.js";
import { errors, rateLimit } from "./middleware/error.js";

export function createApp(dependencies) {
  const app = express();
  app.disable("x-powered-by");
  const allowed = (process.env.CLIENT_ORIGIN || "http://localhost:5173").split(",").map(x => x.trim());
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    res.set("X-Content-Type-Options", "nosniff");
    res.vary("Origin");
    if (allowed.includes(origin)) {
      res.set("Access-Control-Allow-Origin", origin);
      res.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
      res.set("Access-Control-Allow-Methods", "GET, POST, PATCH, PUT, DELETE, OPTIONS");
    }
    if (req.method === "OPTIONS") return res.sendStatus(allowed.includes(origin) ? 204 : 403);
    next();
  });
  if (dependencies.uploadDir) app.use("/uploads", express.static(dependencies.uploadDir, { dotfiles: "deny", index: false }));
  app.use(rateLimit({ max: 300 }));
  app.use(express.json({ limit: "32kb" }));
  app.get("/health", (req, res) =>
    res.json({ status: "OK", uptime: process.uptime() }),
  );
  app.get("/test", rateLimit({ max: 3 }), (req, res) => {
    res.json({
      message: "Working",
    });
  });

  // routes
  app.use("/api", routes(dependencies));

  app.use((req, res) => res.status(404).json({ error: "Route not found" }));
  app.use(errors);
  return app;
}
````

### Create `src/server.js`

Loads configuration and adapters, connects database, starts HTTP listener and cleanup timer; database startup errors stop the process.

**Copy the entire block into this file.**

````javascript
import mongoose from "mongoose";
import { createApp } from "./app.js";
import { adapters } from "./config/adapter.js";
import { loadEnv } from "./config/env.js";

const config = loadEnv();

try {
  await mongoose.connect(config.mongoUri);
  console.log("MongoDB connected");
} catch (err) {
  console.error("MongoDB connection failed:", err.message);
  process.exit(1);
}

const deps = { config, ...adapters() };
const server = createApp(deps).listen(config.port, () =>
  console.log(`Marketplace listening on ${config.port}`),
);

const { imageService } = await import("./services/images/index.js");
const cleanup = setInterval(() => imageService(deps.images).recover().catch(() => console.error("Image cleanup failed")), 60000);
cleanup.unref();

for (const signal of ["SIGINT", "SIGTERM"])
  process.once(signal, () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  });
````

### Verify before moving on

```bash
npm run dev
```
Keep this terminal open. Open http://localhost:4000/health in browser or Postman. Expected: status OK and uptime. GET http://localhost:4000/test returns message Working (rate limited). GET /api/category returns an array inside data, possibly empty. Unknown /api/no-such-route should return 404. If route returns 500, inspect the server terminal.

## Step 11 — Seed categories and initialize the admin

Seeding writes repeatable starting data so the seller form has categories. An admin cannot be created by normal account registration, so a trusted operator promotes a verified account.

### Create `scripts/seed.js`

Upserts default categories by slug, allowing repeated seed runs without duplicates.

**Copy the entire block into this file.**

````javascript
import mongoose from "mongoose";
import { loadEnv } from "../src/config/env.js";
import { Category } from "../src/models/category/index.js";
await mongoose.connect(loadEnv().mongoUri);
try {
  for (const name of ["Mobiles","Vehicles","Property","Electronics","Furniture","Fashion","Jobs","Services","Sports","Pets"]) {
    await Category.updateOne({ slug: name.toLowerCase() }, { $setOnInsert: { name, slug: name.toLowerCase(), active: true } }, { upsert: true });
  }
  console.log("Categories seeded");
} finally { await mongoose.disconnect(); }
````

### Create `scripts/promote-admin.js`

Finds the verified user by email and changes their role to admin. Do not run against accounts you do not control.

**Copy the entire block into this file.**

````javascript
import mongoose from "mongoose";
import { loadEnv } from "../src/config/env.js";
import { User } from "../src/models/user/index.js";

const email = process.argv[2];

if (!email) throw new Error("Usage: npm run admin -- verified-user@example.test");

await mongoose.connect(loadEnv().mongoUri);

const result = await User.updateOne({ email, verified: true }, { $set: { role: "admin" } });

console.log({ promoted: result.modifiedCount });

await mongoose.disconnect();
````

### Verify before moving on

In a separate backend terminal, run `npm run seed`. Expected: Categories seeded. GET http://localhost:4000/api/category returns active category records with _id and name. Save one _id e.g. Electronics for later. After registering/verifying your local admin in Step 12A, run `npm run admin -- admin@example.test` then log in again to read the current role.

## Step 12 — Postman end-to-end practical lab

Run the complete backend first (Steps 10–11). Create a Postman environment with baseUrl=http://localhost:4000/api. Use variables sellerToken, buyerToken, adminToken, categoryId, adId, conversationId, reportId, publicId. Substitute values copied from responses; do not literally paste placeholder IDs. For GET/DELETE with no body select None. For JSON choose Body > raw > JSON. Protected requests need Authorization > Bearer Token, set the correct account token. Statuses below are expected from the implementation.

### Lab A — Account authentication

Register three accounts: seller@example.test, buyer@example.test, admin@example.test. Example password is only for local practice.

**POST {{baseUrl}}/auth/signup** (201)
```json
{"name":"Test Seller","email":"seller@example.test","password":"ExamplePassword123!"}
```
Read the code in backend terminal (in local mode, no SMTP).

**POST {{baseUrl}}/auth/verify** (200)
```json
{"email":"seller@example.test","code":"123456"}
```
Replace 123456 with the actual current OTP. Try an incorrect code first (400). The code cannot be reused. Repeat for buyer/admin. To resend after at least 60 seconds POST /auth/resend with email.

**POST {{baseUrl}}/auth/login** (200)
```json
{"email":"seller@example.test","password":"ExamplePassword123!"}
```
Copy data.token to sellerToken. Obtain buyerToken and adminToken likewise; promote admin with the terminal command from Step 11 before logging in again.

Expected response shape:
```json
{"data":{"token":"<signed token>","user":{"id":"<user id>","name":"Test Seller","email":"seller@example.test","role":"user","verified":true}}}
```
Actual user objects also include profile/active fields. GET /users/me with sellerToken returns profile; omit token to get 401. PATCH /users/me with name, city, phone updates profile.

### Lab B — Category CRUD and role checks

| Request | Auth/body | Expected |
|---|---|---|
| GET /category | None | 200 seeded list; choose a real _id for categoryId |
| POST /category | Seller; {"name":"Test category"} | 403 |
| POST /category | Admin; {"name":"Computers"} | 201 |
| POST /category | Admin; {"name":"Laptops","parent":"<Computers ID>"} | 201 |
| PATCH /category/:id | Admin; {"name":"Notebook computers"} | 200 |
| PATCH /category/:id/status | Admin; {"active":false} | 200; verify descendants are inactive |
| PATCH /category/:id/status | Admin; {"active":true} | 200 |
| DELETE /category/:id | Admin, unreferenced leaf | 200 |
| GET /category/admin | Admin | 200 with inactive and active records |

### Lab C — Ad, image, moderation, search

**POST /ads** with sellerToken (201):
```json
{
  "title":"Used laptop",
  "description":"Working laptop in good condition, available for inspection.",
  "price":45000,
  "city":"Karachi",
  "category":"<categoryId>",
  "condition":"used"
}
```
Copy data._id to adId. The new listing has status draft. GET /ads/mine as seller shows it. GET /ads/:id without authentication returns 404 while draft. PATCH /ads/:id as buyer returns 404.

**POST /ads/{{adId}}/images** with sellerToken (201):
- Postman Body > form-data.
- Key: images; change Text to File; pick a valid JPEG, PNG or WebP.
- Repeat key for more files (max 5 per request).
- Do not manually set Content-Type, Postman adds the multipart boundary.
- Copy the returned data.images[0].publicId to publicId. Open data.images[0].url in your browser; the image should appear. In local mode inspect uploads/.

**POST /ads/{{adId}}/publish** with sellerToken (200); state pending. With no photos, expected 409. Pending listing still is not public.

**GET /market/moderation/pending** with adminToken (200). Find listing.
**PATCH /market/moderation/ads/{{adId}}** with adminToken (200):
```json
{"decision":"approve"}
```
Expected: published. Repeat as buyer on another pending listing: 403.
**GET /ads?q=laptop&city=Karachi&sort=price-asc&page=1&limit=12** (200). Expect public record in data, with category and owner display fields. Test minPrice and maxPrice. A page uses skip/limit.
**GET /ads/{{adId}}** (200), see listing details.

Do not mark sold/delete until after buyer interaction lab. To practice image removal on a separate editable listing, DELETE /ads/:id/images with seller token and JSON {"publicId":"<image publicId>"}.

### Lab D — Buyer interactions and moderation

| Method/path | Auth/body | Expected |
|---|---|---|
| PUT /market/favorites/:adId | Buyer | Saved favorite |
| GET /market/favorites | Buyer | Saved listing in data |
| DELETE /market/favorites/:adId | Buyer | Removed |
| POST /market/conversations/:adId | Buyer | 201, copy data._id to conversationId |
| POST /market/conversations/:conversationId/messages | Buyer; {"text":"Is this still available?"} | 201 |
| GET /market/conversations | Seller | Conversation listed |
| GET /market/conversations/:conversationId/messages | Seller | Message visible |
| GET /market/conversations/:conversationId/messages | Admin not in conversation | 404 |
| POST /market/reports/:adId | Buyer; {"reason":"Please review this listing."} | 201, copy data._id as reportId |
| GET /market/moderation/reports | Admin | Report visible |
| PATCH /market/moderation/reports/:reportId | Admin | Resolved |

Now PATCH /ads/:adId as seller with {"price":42000}. Listing returns to draft; publish and approve again. POST /ads/:adId/sold removes it from public browse; POST /ads/:adId/delete archives it and attempts image cleanup.

### Lab E — Password management

PATCH /users/me/password as seller with {"oldPassword":"ExamplePassword123!","password":"NewExamplePass123!"}. The existing JWT no longer works. Log in with the new password.
POST /auth/forgot with {"email":"seller@example.test"}, read reset code and POST /auth/reset with email, actual code, and new password. Old tokens should fail; verified user can sign in using the latest password. Try reusing the code: 400.

## Step 13 — Automated tests, debugging and next steps

Tests compare actual results to expected behavior. Unit tests check individual helpers without MongoDB or npm dependencies. Integration tests call actual Express routes with a temporary MongoDB and fake image/mail providers.

### Create `test/query.test.js`

Dependency-free Node test runner covers search escaping, pagination, and purpose-scoped OTP digests.

**Copy the entire block into this file.**

````javascript
import {test} from "node:test";
import assert from "node:assert/strict";
import {listingQuery,pagination} from "../src/utils/query.js";
import {makeOtp,hashOtp} from "../src/utils/otp.js";
test("pagination converts HTTP strings",()=>assert.deepEqual(pagination({page:"2",limit:"12"}),{skip:12,limit:12}));
test("search escapes regular expression metacharacters",()=>{
 assert.equal(listingQuery({q:"a.*"}).title.$regex,"a\\.\\*");
 assert.equal(listingQuery({city:"Karachi"}).city.$regex,"^Karachi$");
 assert.deepEqual(listingQuery({minPrice:100,maxPrice:1000}).price,{$gte:100,$lte:1000});
});
test("OTP is six digits and digest is scoped to email and purpose",()=>{
 const code=makeOtp();assert.match(code,/^\d{6}$/);
 assert.equal(hashOtp("test@example.test",code,"secret"),hashOtp("test@example.test",code,"secret"));
 assert.notEqual(hashOtp("reset:test@example.test",code,"secret"),hashOtp("test@example.test",code,"secret"));
});
````

### Create `test/marketplace.test.js`

Supertest calls the Express instance with captured mail and fake images; mongodb-memory-server starts a test replica set. The suite exercises roles, invalid file rejection, publication, search, favorites, messages, report resolution, and cleanup.

**Copy the entire block into this file.**

````javascript
import { test } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import { MongoMemoryReplSet } from "mongodb-memory-server";
import supertest from "supertest";
import { createApp } from "../src/app.js";
import { User } from "../src/models/index.js";
import { listingQuery, pagination } from "../src/utils/query.js";
test("query sanitizes regex and pagination", () => {
  assert.equal(listingQuery({q:"a.*"}).title.$regex,"a\\.\\*");
  assert.deepEqual(pagination({page:"2",limit:"12"}),{skip:12,limit:12});
});
test("signup, authorization, moderation, images, favorites, conversations and reports", async () => {
  const mongo = await MongoMemoryReplSet.create({ replSet: { count:1 } });
  const codes = new Map(), stored = new Set();
  try {
    await mongoose.connect(mongo.getUri());
    const client = supertest(createApp({
      config:{jwtSecret:"a".repeat(40),otpSecret:"b".repeat(40)},
      email:{send:async(email,code)=>codes.set(email,code)},
      images:{upload:async()=>{const publicId="photo-"+stored.size;stored.add(publicId);return {publicId,url:"https://example.test/"+publicId};},destroy:async id=>stored.delete(id)}
    }));
    const password="StrongPassword123";
    const create = async (email,role) => {
      await client.post("/api/auth/signup").send({name:"Test user",email,password}).expect(201);
      await client.post("/api/auth/verify").send({email,code:codes.get(email)}).expect(200);
      if(role) await User.updateOne({email},{$set:{role}});
      const result=await client.post("/api/auth/login").send({email,password}).expect(200);
      return "Bearer "+result.body.data.token;
    };
    const admin=await create("admin@example.test","admin"),seller=await create("seller@example.test"),buyer=await create("buyer@example.test");
    const cat=(await client.post("/api/category").set("Authorization",admin).send({name:"Electronics"}).expect(201)).body.data._id;
    await client.post("/api/category").set("Authorization",buyer).send({name:"Unauthorized"}).expect(403);
    const ad=(await client.post("/api/ads").set("Authorization",seller).send({title:"Test laptop",description:"A working laptop in good condition.",price:5000,city:"Karachi",category:cat,condition:"used"}).expect(201)).body.data._id;
    await client.get("/api/ads/"+ad).expect(404);
    await client.patch("/api/ads/"+ad).set("Authorization",buyer).send({title:"Not mine"}).expect(404);
    await client.post("/api/ads/"+ad+"/publish").set("Authorization",seller).expect(409);
    await client.post("/api/ads/"+ad+"/images").set("Authorization",seller).attach("images",Buffer.from("not image"),{filename:"bad.png",contentType:"image/png"}).expect(422);
    const png=Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jR1sAAAAASUVORK5CYII=","base64");
    await client.post("/api/ads/"+ad+"/images").set("Authorization",seller).attach("images",png,{filename:"photo.png",contentType:"image/png"}).expect(201);
    await client.post("/api/ads/"+ad+"/publish").set("Authorization",seller).expect(200);
    await client.patch("/api/market/moderation/ads/"+ad).set("Authorization",buyer).send({decision:"approve"}).expect(403);
    await client.patch("/api/market/moderation/ads/"+ad).set("Authorization",admin).send({decision:"approve"}).expect(200);
    await client.get("/api/ads/"+ad).expect(200);
    assert.equal((await client.get("/api/ads?q=laptop&city=karachi").expect(200)).body.data.length,1);
    await client.put("/api/market/favorites/"+ad).set("Authorization",buyer).expect(200);
    assert.equal((await client.get("/api/market/favorites").set("Authorization",buyer).expect(200)).body.data.length,1);
    const conv=(await client.post("/api/market/conversations/"+ad).set("Authorization",buyer).expect(201)).body.data._id;
    await client.post("/api/market/conversations/"+conv+"/messages").set("Authorization",buyer).send({text:"Available?"}).expect(201);
    await client.get("/api/market/conversations/"+conv+"/messages").set("Authorization",admin).expect(404);
    await client.get("/api/market/conversations/"+conv+"/messages").set("Authorization",seller).expect(200);
    const report=(await client.post("/api/market/reports/"+ad).set("Authorization",buyer).send({reason:"Please review this listing"}).expect(201)).body.data._id;
    await client.patch("/api/market/moderation/reports/"+report).set("Authorization",admin).expect(200);
    await client.post("/api/ads/"+ad+"/sold").set("Authorization",seller).expect(200);
    await client.post("/api/ads/"+ad+"/delete").set("Authorization",seller).expect(200);
    assert.equal(stored.size,0);
  } finally {await mongoose.disconnect();await mongo.stop();}
});
````

### Verify before moving on

```bash
node --test test/query.test.js
npm test
```
The first command can run without dependencies; the integration suite requires npm installation and MongoDB binary availability. mongodb-memory-server may download a compatible binary; if the network disallows it, configure MONGOMS_SYSTEM_BINARY pointing to an installed compatible mongod, or run the manual labs first.

| Error | Check |
|---|---|
| Cannot find module | exact file path, extension, npm ci |
| ECONNREFUSED 27017 | docker compose ps, MONGO_URI |
| Transaction numbers only allowed on replica set | use rs0 or Atlas; check replica config |
| 401 | token missing/expired or password changed |
| 403 | role mismatch, login with correct staff account |
| 404 | wrong ID or resource is hidden/not owned |
| 409 | invalid listing state, duplicate, reference conflict |
| 422 | validation, body fields, ID, file type/size |
| 429 | rate limiter/resend cooldown |
| 500 | inspect backend terminal, not browser response only |

**Production notes:** local storage and dev OTP logging are teaching conveniences. Use SMTP/Cloudinary, TLS, persistent datastore, Redis rate limiting, image re-encoding/scanning, transactional outbox for image cleanup and stronger session storage before public deployment. Reference counters use compensation rather than fully transactional lifecycle. Chat is HTTP-based with manual refresh; no websocket or payments. See the original combined guide for additional production caveats.

**Practice:** Add a unit test for an escaped search value; explain why staff cannot read buyer messages; add one category in Postman; compare a draft and published listing; trace publicId from upload to cleanup. Next complete the frontend guide.

## File coverage and source verification

This handbook contains **35 complete files** from the matching project ZIP. All code blocks were compared against the ZIP source, with only newline normalization applied. The npm-generated `package-lock.json` is deliberately not printed (copy it from the ZIP for reproducible installs or let npm generate it). The ZIP README is redundant with this guide. The ZIP and application behavior are unchanged.

Full runtime verification was not possible in the authoring environment because npm tarball downloads returned HTTP 403. The checks in each chapter are instructions and expected outcomes, not claimed execution results. Run them on your machine; do not skip a failed check.

