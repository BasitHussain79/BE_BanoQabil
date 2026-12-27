# MarketLane — Full-Stack Classified Ads Development Guide

**Project:** OLX-style classified ads, with original MarketLane branding and UI  
**Audience:** JavaScript / MERN learners and instructors  
**Runtime:** Node.js 24+, MongoDB replica set, npm  
**Currency:** PKR

## 1. Audit of the supplied code

| Area | Original state | Changes in this delivery |
|---|---|---|
| Backend structure | Express routes, service functions, Mongoose models | Preserved and extended |
| Auth | Signup, OTP, login | Password reset OTP, token invalidation after password change/reset |
| Images | Multer and image service, but no injected image adapter | Local disk / Cloudinary adapters, file signature validation, deletion and retry |
| Marketplace | Favorites, conversations, messages, reports and moderation service not reachable; wrong imports | Corrected imports, mounted routes, protected by role/participant checks |
| Categories | CRUD and status management | Admin list includes inactive categories; status endpoint used for cascade |
| Listings | Draft, pending, published, sold, soft-delete | Owner-only detail, public category/seller visibility, resubmission after edits |
| Server | Started HTTP even after database connection failure | Fail-fast startup, CORS allowlist, local upload serving |
| Frontend | Almost all feature pages empty; sample counter App | Responsive classifieds application, forms and real API calls |

The UI has original MarketLane branding, not a replica of OLX. The workflow uses staff approval before publication; chat uses request/response and manual refresh rather than websockets.

## 2. System architecture

```text
React Router page
  -> React Hook Form / component interaction
  -> Axios service + access token interceptor
  -> Express router
  -> authentication / authorization / request validation
  -> controller (respond)
  -> domain service
  -> Mongoose model / MongoDB
  -> image or email adapter when applicable
  <- JSON { data } or { error }
```

### Backend folders

```text
src/
  app.js                    Express middleware / route mounting
  server.js                 startup and shutdown
  config/adapter.js          SMTP, Cloudinary, local disk
  config/env.js              environment checks
  controllers/http.js        HTTP-to-service wrapper
  middleware/auth.js         bearer validation and roles
  middleware/error.js        safe errors and rate limiting
  models/                   User, Category, Listing, Favorite,
                            Conversation, Message, Report, Cleanup
  routes/                   auth, user, category, ad, marketplace
  services/                 domain/business rules
  utils/                    errors, OTP, filtering
  validators/index.js        request validation rules
scripts/                    seed, promote-admin
test/                       unit and integration exercises
compose.yaml                local replica-set MongoDB
.env.example                environment template
```

### Frontend folders

```text
src/
  main.jsx                  entry point and authentication provider
  App.jsx                   BrowserRouter
  routes/AppRoutes.jsx       public / protected / admin pages
  layouts/MainLayout.jsx     navigation and layout
  pages/                    browse, details, login, reset, sell,
                            my ads, profile, messages, administration
  components/ui/            supplied shadcn components
  components/common/        fields, feedback, navigation
  components/ads/AdCard.jsx  listing card and currency format
  components/auth/ProtectedRoute.jsx
  context/authContext/      session provider
  hooks/                    useAuth, useResource
  services/                 axios, auth endpoints
  index.css                 Tailwind and design tokens
```

## 3. Local development setup

Extract each ZIP into its own directory, e.g. `marketlane-api` and `marketlane-web`.

### Backend terminal

```bash
cd marketlane-api
cp .env.example .env
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
# Run twice and paste independent values into JWT_SECRET, OTP_SECRET.
docker compose up -d --wait
npm ci
npm run seed
npm run dev
```

For Windows PowerShell, use `Copy-Item .env.example .env`. If using MongoDB Atlas instead of Docker, set MONGO_URI to your connection string and use a replica set. Never expose MongoDB directly to the public internet. The included Compose file is for local development only.

### Frontend terminal

```bash
cd marketlane-web
npm ci
npm run dev
```

Open http://localhost:5173. The default Vite proxy sends /api and /uploads to http://localhost:4000. For a separately deployed frontend set `VITE_API_URL=https://api.yourdomain.example/api` and set `CLIENT_ORIGIN` on the backend to the deployed frontend origin. Configure your frontend host to rewrite unknown routes to index.html.

### Sign in and create a staff role

1. Register from Sign in > Create account.
2. Read the six-digit code from email (or server terminal if running without SMTP in development).
3. Verify and sign in.
4. Promote the verified account via backend terminal:
```bash
npm run admin -- admin@example.test
```
5. Sign out and back in to update the displayed role. Create a separate seller and buyer account for the demo.

## 4. Backend development chapters

### Chapter 1: HTTP contract and middleware

A service returns its data; an Express controller wraps it. Success responses are `{ "data": ... }`; errors contain `{ "error": "message" }`. A 201 status indicates creation, 401 indicates invalid login, 403 role denial, 404 missing resource, 409 conflicts, 422 invalid input, 429 throttling.


### Controller wrapper

This wrapper keeps route handlers thin and applies a consistent data envelope.

**File:** `be/src/controllers/http.js`

```javascript
// Controllers translate HTTP inputs into service calls. Services own business rules.
export const respond =
  (operation, status = 200) =>
  async (req, res) => {
    const data = await operation(req);
    res.status(status).json({ data });
  };
```

### Chapter 2: Input validation

Validate identifiers, string lengths, enum values, price ranges and pagination before accessing the database.

**File:** `be/src/validators/index.js`

```javascript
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
```

### Chapter 3: Authentication and authorization

JWT verification uses HS256, issuer, audience, account state and token version. The server, not the UI, is the authority for access.

**File:** `be/src/middleware/auth.js`

```javascript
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
```

### Chapter 4: Mongoose listing model

A Listing references a User and Category. The state machine is draft → pending → published → sold; rejected records can be edited/resubmitted. Archive is a soft deletion; image objects contain provider IDs and URLs.

**File:** `be/src/models/ad/index.js`

```javascript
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
```

### Chapter 5: Listing service

The owner check prevents editing other users’ records. Published search is filtered by active category and seller. Editing an approved/pending record makes it a draft; submit again for review.

**File:** `be/src/services/ad/index.js`

```javascript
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
```

### Chapter 6: Image adapter

Dependency injection lets local storage be used without credentials in development and Cloudinary in production. SMTP provides OTP delivery. Never return provider secrets to a browser.

**File:** `be/src/config/adapter.js`

```javascript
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
```

### Chapter 7: Upload orchestration

Multer caps five files per request at five MB each. The image service enforces eight total, validates file signatures, rolls back on upload/save failure, and schedules failed provider deletions for retry. Signature checking is not a full malicious-image scanner.

**File:** `be/src/services/images/index.js`

```javascript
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
```

### Chapter 8: Marketplace routes

Favorite, conversation and report APIs share authentication; moderation is restricted to staff. The conversation service additionally checks participants before message access.

**File:** `be/src/routes/marketplace/index.js`

```javascript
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
```

### Chapter 9: Auth service

OTP codes are random, HMAC-hashed, expire after ten minutes and have five attempts. Resending is throttled. Password reset uses a separate hash namespace and increments tokenVersion.

**File:** `be/src/services/auth/index.js`

```javascript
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
```

### Chapter 10: Query utilities

Escape regex metacharacters, convert pagination parameters to numbers and filter only public non-deleted ads.

**File:** `be/src/utils/query.js`

```javascript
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
```

## 5. Frontend development chapters

### Chapter 11: Axios API client

Use one Axios instance. The interceptor attaches the saved JWT. The wrapper unwraps the backend data envelope. Query parameters are sent through Axios rather than manual string concatenation.

**File:** `fe/src/services/api.js`

```javascript
import axios from "axios";
export const api = axios.create({ baseURL: import.meta.env.VITE_API_URL || "/api", timeout: 30000 });
api.interceptors.request.use(config => {
  const token = localStorage.getItem("classifieds.token");
  if (token) config.headers.Authorization = "Bearer " + token;
  return config;
});
export const request = async (method, url, data, config = {}) => (await api.request({method,url,data,...config})).data.data;
export const errorMessage = error => error?.response?.data?.error || error?.message || "Something went wrong";
export const query = (url, params) => request("get",url,undefined,{params});
```

### Chapter 12: Authentication context

Session hydration calls /users/me on page load. Login saves the returned token and user; logout removes it. The localStorage token approach is suitable for this teaching baseline but should be reconsidered for stronger XSS protection.

**File:** `fe/src/context/authContext/authState.jsx`

```javascript
import { useEffect, useState } from "react";
import { AuthContext } from "./authContext";
import { authService } from "../../services/authService";
export default function AuthState({children}) {
  const [user,setUser] = useState(null);
  const [loading,setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    if (!localStorage.getItem("classifieds.token")) { setLoading(false); return; }
    authService.me().then(value => { if (alive) setUser(value); }).catch(error => {
      if (alive && [401,403].includes(error.response?.status)) localStorage.removeItem("classifieds.token");
    }).finally(() => { if (alive) setLoading(false); });
    return () => { alive=false; };
  },[]);
  const login = async data => {
    const result = await authService.login(data);
    localStorage.setItem("classifieds.token",result.token);
    setUser(result.user);
    return result.user;
  };
  const logout = () => { localStorage.removeItem("classifieds.token"); setUser(null); };
  return <AuthContext.Provider value={{user,loading,login,logout,setUser}}>{children}</AuthContext.Provider>;
}
```

### Chapter 13: Protected route

React Router prevents unauthenticated access to private pages and exposes admin screens only to the relevant roles. Backend middleware still enforces authorization.

**File:** `fe/src/components/auth/ProtectedRoute.jsx`

```javascript
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "../../hooks/useAuth";
export default function ProtectedRoute({roles}){
  const {user,loading}=useAuth();const location=useLocation();
  if(loading)return <p role="status">Checking session…</p>;
  if(!user)return <Navigate to="/login" state={{from:location.pathname}} replace/>;
  if(roles&&!roles.includes(user.role))return <Navigate to="/" replace/>;
  return <Outlet/>;
}
```

### Chapter 14: Reusable RHF fields

The Field component combines React Hook Form register, supplied shadcn Input/Label components, native selects/textareas and inline validation.

**File:** `fe/src/components/common/Fields.jsx`

```javascript
import { Input } from "../ui/input";
import { Label } from "../ui/label";
export function Field({name,label,form,rules,type="text",options,multiline,...props}) {
  const error=form.formState.errors[name];
  const shared={id:name,...form.register(name,rules),"aria-invalid":!!error,...props};
  return <div className="space-y-1.5"><Label htmlFor={name}>{label}</Label>{options?<select className="field" {...shared}>{options.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>:multiline?<textarea className="field min-h-24" {...shared}/>:<Input className="h-11" type={type} {...shared}/>} {error&&<p className="text-xs text-red-700">{error.message||"Check this field"}</p>}</div>;
}
export const required = {required:"Required"};
export const passwordRules = {required:"Required",minLength:{value:12,message:"At least 12 characters"},validate:v=>new TextEncoder().encode(v).length<=72||"Maximum 72 bytes"};
```

### Chapter 15: Async server data

Loads a resource whenever its explicit key changes. A reload counter supports refresh after mutations; cleanup prevents abandoned requests from replacing newer state.

**File:** `fe/src/hooks/useResource.js`

```javascript
import { useState, useEffect, useCallback } from "react";
import { errorMessage } from "../services/api";
export function useResource(load, key) {
  const [data,setData] = useState(null);
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");
  const [version,setVersion] = useState(0);
  const reload=useCallback(()=>setVersion(v=>v+1),[]);
  useEffect(()=>{
    let active=true;
    setLoading(true);setError("");setData(null);
    Promise.resolve().then(load).then(value=>{if(active)setData(value);}).catch(e=>{if(active)setError(errorMessage(e));}).finally(()=>{if(active)setLoading(false);});
    return ()=>{active=false;};
  },[key,version]); // key describes the request inputs
  return {data,loading,error,reload};
}
```

### Chapter 16: Posting and editing ads

The editor first persists the draft, then uploads FormData under the images key, then optionally requests submission for moderation. Partial failures leave the draft ID available for retry.

**File:** `fe/src/pages/Sell.jsx`

```javascript
import {useEffect,useState} from "react";
import {useForm} from "react-hook-form";
import {useNavigate,useParams} from "react-router-dom";
import {useResource} from "../hooks/useResource";
import {useAuth} from "../hooks/useAuth";
import {request,errorMessage} from "../services/api";
import {Field,required} from "../components/common/Fields";
import {Notice,Status} from "../components/common/Feedback";
import {Button} from "../components/ui/button";
export default function Sell(){
 const {id}=useParams(),{user}=useAuth(),navigate=useNavigate();
 const categories=useResource(()=>request("get","/category"),"categories");
 const [draftId,setDraftId]=useState(id),[images,setImages]=useState([]),[files,setFiles]=useState([]),[error,setError]=useState(""),[success,setSuccess]=useState(""),[busy,setBusy]=useState(false);
 const existing=useResource(()=>id?request("get","/ads/mine/"+id):Promise.resolve(null),id||"new");
 const form=useForm({defaultValues:{title:"",description:"",price:"",city:user.city||"",category:"",condition:"used"}});
 useEffect(()=>{if(existing.data){const a=existing.data;form.reset({title:a.title,description:a.description,price:a.price,city:a.city,category:a.category?._id||a.category||"",condition:a.condition});setImages(a.images||[]);}},[existing.data,form.reset]);
 const submit=publish=>form.handleSubmit(async data=>{
   setBusy(true);setError("");setSuccess("");
   try{
     let ad=draftId?await request("patch","/ads/"+draftId,data):await request("post","/ads",data);
     const current=ad._id;setDraftId(current);
     if(files.length){const payload=new FormData();files.forEach(f=>payload.append("images",f));ad=await request("post","/ads/"+current+"/images",payload);setFiles([]);}
     setImages(ad.images||[]);
     if(publish&&ad.status==="draft") await request("post","/ads/"+current+"/publish");
     navigate("/my-ads",{replace:true});
   }catch(e){setError(errorMessage(e));}finally{setBusy(false);}
 });
 const remove=async image=>{setBusy(true);try{const ad=await request("delete","/ads/"+draftId+"/images",{publicId:image.publicId});setImages(ad.images);}catch(e){setError(errorMessage(e));}finally{setBusy(false);}};
 return <Status resource={existing}><section className="panel max-w-2xl mx-auto space-y-6"><h1 className="heading">{id?"Edit listing":"Post a listing"}</h1><form className="space-y-4" onSubmit={submit(false)}><Field name="title" label="Ad title" form={form} rules={{...required,minLength:{value:5,message:"At least 5 characters"},maxLength:100}}/><Field name="description" label="Description" form={form} multiline rules={{...required,minLength:{value:20,message:"At least 20 characters"},maxLength:3000}}/><Field name="category" label="Category" form={form} rules={required} options={[{value:"",label:"Choose category"},...(categories.data||[]).map(c=>({value:c._id,label:c.name}))]}/><Field name="condition" label="Condition" form={form} options={[{value:"used",label:"Used"},{value:"new",label:"New"}]}/><Field name="price" label="Price (PKR)" type="number" min="1" max="1000000000" step="0.01" form={form} rules={required}/><Field name="city" label="City" form={form} rules={required}/><div className="space-y-2"><label htmlFor="images" className="font-medium text-sm">Photos (JPEG, PNG, WebP; 5 MB each; max 8 total)</label><input id="images" className="field" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={e=>{const list=Array.from(e.target.files);if(list.length>5||images.length+list.length>8||list.some(f=>f.size>5*1024*1024||!["image/jpeg","image/png","image/webp"].includes(f.type))){setError("Select at most 5 valid photos per upload, 8 in total.");e.target.value="";setFiles([]);return;}setError("");setFiles(list);}}/><p className="text-sm text-slate-500">{files.length} selected</p><div className="flex flex-wrap gap-3">{images.map(img=><div key={img.publicId} className="space-y-1"><img src={img.url} alt="Listing photo" className="h-24 w-24 object-cover rounded-lg"/><Button type="button" variant="outline" disabled={busy} onClick={()=>remove(img)}>Remove</Button></div>)}</div></div><Notice error={error||categories.error} success={success}/><div className="flex flex-wrap gap-3"><Button disabled={busy} type="submit" variant="outline">Save listing</Button><Button disabled={busy||categories.loading} type="button" onClick={submit(true)}>Submit for review</Button></div><p className="text-xs text-slate-500">Ads become public after moderator approval. A photo is required to submit.</p></form></section></Status>;
}
```

### Chapter 17: Search and filtering

The URL search parameters represent filters; React Hook Form controls input values and maps category records to choices.

**File:** `fe/src/pages/Ads.jsx`

```javascript
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useSearchParams, Link } from "react-router-dom";
import { useResource } from "../hooks/useResource";
import { query,request } from "../services/api";
import { Field } from "../components/common/Fields";
import { Status,Empty,Pager } from "../components/common/Feedback";
import { Button } from "../components/ui/button";
import AdCard from "../components/ads/AdCard";
export default function Ads({home=false}){
  const [params,setParams]=useSearchParams();const [page,setPage]=useState(1);
  const filters=Object.fromEntries(params);
  const form=useForm({values:{q:filters.q||"",city:filters.city||"",category:filters.category||"",condition:filters.condition||"",minPrice:filters.minPrice||"",maxPrice:filters.maxPrice||"",sort:filters.sort||"newest"}});
  const categories=useResource(()=>request("get","/category"),"categories");
  const ads=useResource(()=>query("/ads",{...filters,page,limit:12}),params.toString()+":"+page);
  const update=data=>{setPage(1);setParams(Object.fromEntries(Object.entries(data).filter(([,v])=>v!=="")));};
  return <div className="space-y-7">{home&&<section className="rounded-3xl bg-indigo-950 text-white p-8 md:p-12 flex flex-wrap justify-between gap-8 items-center"><div><p className="text-indigo-200 text-sm font-semibold">YOUR LOCAL MARKETPLACE</p><h1 className="text-4xl md:text-6xl font-black tracking-tight mt-3">Find your next<br/>great deal.</h1><p className="text-indigo-200 mt-4">Discover second-hand finds and new essentials near you.</p></div><Link className="cta bg-white! text-indigo-950!" to="/sell">Start selling</Link></section>}<h1 className="heading">{home?"Explore listings":"Browse classifieds"}</h1><div className="grid lg:grid-cols-[250px_1fr] gap-6"><form className="panel space-y-4 self-start" onSubmit={form.handleSubmit(update)}><h2 className="font-bold">Filters</h2><Field name="q" label="Search" form={form} placeholder="e.g. laptop"/><Field name="city" label="City" form={form} placeholder="Karachi"/><Field name="category" label="Category" form={form} options={[{value:"",label:"All categories"},...(categories.data||[]).map(c=>({value:c._id,label:c.name}))]}/><Field name="condition" label="Condition" form={form} options={[{value:"",label:"Any"},{value:"new",label:"New"},{value:"used",label:"Used"}]}/><Field name="minPrice" label="Min price" type="number" min="0" form={form}/><Field name="maxPrice" label="Max price" type="number" min="0" form={form}/><Field name="sort" label="Sort by" form={form} options={[{value:"newest",label:"Newest"},{value:"price-asc",label:"Price: low to high"},{value:"price-desc",label:"Price: high to low"}]}/><Button type="submit" className="w-full">Search</Button><Button variant="outline" type="button" className="w-full" onClick={()=>update({})}>Clear filters</Button>{categories.error&&<p className="text-red-700 text-sm">{categories.error}</p>}</form><section><Status resource={ads}>{ads.data?.length?<div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{ads.data.map(ad=><AdCard key={ad._id} ad={ad}/>)}</div>:<Empty>No listings match your search.</Empty>}<Pager page={page} setPage={setPage} hasNext={ads.data?.length===12}/></Status></section></div></div>;
}
```

### Chapter 18: Buyer-seller messaging

Conversation selection maps to the route ID. Messages are displayed oldest-to-newest within the selected page; refresh fetches new messages. No websocket server is required.

**File:** `fe/src/pages/Messages.jsx`

```javascript
import {useEffect,useState} from "react";
import {Link,useParams} from "react-router-dom";
import {useForm} from "react-hook-form";
import {useAuth} from "../hooks/useAuth";
import {useResource} from "../hooks/useResource";
import {request,query,errorMessage} from "../services/api";
import {Status,Notice,Empty,Pager} from "../components/common/Feedback";
import {Field,required} from "../components/common/Fields";
import {Button} from "../components/ui/button";
export default function Messages(){
 const {id}=useParams(),{user}=useAuth(),[error,setError]=useState(""),[page,setPage]=useState(1),[messagePage,setMessagePage]=useState(1);
 const form=useForm({defaultValues:{text:""}});
 const conversations=useResource(()=>query("/market/conversations",{page,limit:20}),page);
 const messages=useResource(()=>id?query("/market/conversations/"+id+"/messages",{page:messagePage,limit:50}):Promise.resolve([]),id+":"+messagePage);
 useEffect(()=>{setMessagePage(1);},[id]);
 const submit=async data=>{setError("");try{await request("post","/market/conversations/"+id+"/messages",data);form.reset();setMessagePage(1);messages.reload();conversations.reload();}catch(e){setError(errorMessage(e));}};
 return <div className="space-y-5"><h1 className="heading">Messages</h1><div className="grid md:grid-cols-[300px_1fr] gap-4"><section className="panel space-y-2"><Status resource={conversations}>{conversations.data?.length?conversations.data.map(c=><Link key={c._id} className={"block p-3 rounded-lg border "+(id===c._id?"bg-indigo-50":"")} to={"/messages/"+c._id}><strong>{c.listing?.title||"Listing"}</strong><p className="text-xs text-slate-500">{c.buyer?._id===user.id?c.seller?.name:c.buyer?.name}</p></Link>):<Empty>No conversations.</Empty>}<Pager page={page} setPage={setPage} hasNext={conversations.data?.length===20}/></Status></section><section className="panel space-y-4">{id?<><div className="flex justify-between"><h2 className="font-bold">Conversation</h2><Button variant="outline" onClick={messages.reload}>Refresh</Button></div><Status resource={messages}><div className="min-h-56 max-h-[480px] overflow-auto space-y-3">{[...(messages.data||[])].reverse().map(m=><div key={m._id} className={"flex "+(m.sender===user.id?"justify-end":"justify-start")}><div className={"rounded-xl p-3 max-w-[80%] break-words "+(m.sender===user.id?"bg-indigo-700 text-white":"bg-slate-100")}><p className="whitespace-pre-wrap">{m.text}</p><p className="text-[10px] opacity-70">{new Date(m.createdAt).toLocaleString()}</p></div></div>)}</div><Pager page={messagePage} setPage={setMessagePage} hasNext={messages.data?.length===50}/></Status><Notice error={error}/><form onSubmit={form.handleSubmit(submit)} className="space-y-2"><Field name="text" label="Message" form={form} rules={{...required,maxLength:2000}}/><Button type="submit" disabled={form.formState.isSubmitting}>Send message</Button></form></>:<Empty>Select a conversation to begin.</Empty>}</section></div></div>;
}
```

### Chapter 19: Route composition

Public and protected routes nest inside the shared layout. The moderation dashboard is wrapped in a staff role gate.

**File:** `fe/src/routes/AppRoutes.jsx`

```javascript
import {Routes,Route,Link} from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import ProtectedRoute from "../components/auth/ProtectedRoute";
import Home from "../pages/Home";
import Ads from "../pages/Ads";
import AdDetails from "../pages/AdDetails";
import Login from "../pages/Login";
import ResetPassword from "../pages/ResetPassword";
import Sell from "../pages/Sell";
import MyAds from "../pages/MyAds";
import Profile from "../pages/Profile";
import Messages from "../pages/Messages";
import Admin from "../pages/Admin";
export default function AppRoutes(){return <Routes><Route element={<MainLayout/>}><Route index element={<Home/>}/><Route path="ads" element={<Ads/>}/><Route path="ads/:id" element={<AdDetails/>}/><Route path="login" element={<Login/>}/><Route path="reset-password" element={<ResetPassword/>}/><Route path="signup" element={<Login initial="signup"/>}/><Route element={<ProtectedRoute/>}><Route path="sell" element={<Sell key="new"/>}/><Route path="my-ads" element={<MyAds/>}/><Route path="my-ads/:id/edit" element={<Sell key="edit"/>}/><Route path="favorites" element={<MyAds saved/>}/><Route path="profile" element={<Profile/>}/><Route path="messages" element={<Messages/>}/><Route path="messages/:id" element={<Messages/>}/></Route><Route element={<ProtectedRoute roles={["admin","moderator"]}/> }><Route path="admin" element={<Admin/>}/></Route><Route path="*" element={<div className="panel"><h1 className="heading">Page not found</h1><Link to="/" className="cta mt-4 inline-block">Back home</Link></div>}/></Route></Routes>}
```

## 6. API reference

All paths below are relative to /api. Protected calls need Authorization: Bearer TOKEN. JSON numbers may be represented as form text where server validators explicitly coerce them.

| Method | Path | Access | Body / query |
|---|---|---|---|
| POST | /auth/signup | Public | name, email, password |
| POST | /auth/verify | Public | email, code |
| POST | /auth/resend | Public | email |
| POST | /auth/login | Public | email, password |
| POST | /auth/forgot | Public | email |
| POST | /auth/reset | Public | email, code, password |
| GET | /users/me | User | — |
| PATCH | /users/me | User | name, city, phone |
| PATCH | /users/me/password | User | oldPassword, password |
| DELETE | /users/me | User | — |
| GET | /users | Admin | page, limit |
| PATCH | /users/:id | Admin | role, active |
| GET | /category | Public | — |
| GET | /category/admin | Admin | — |
| POST | /category | Admin | name, parent?, slug? |
| PATCH | /category/:id | Admin | name |
| PATCH | /category/:id/status | Admin | active (boolean) |
| DELETE | /category/:id | Admin | — |
| GET | /ads | Public | q, city, category, condition, minPrice, maxPrice, sort, page, limit |
| GET | /ads/:id | Public | — |
| GET | /ads/mine | Owner | page, limit |
| GET | /ads/mine/:id | Owner | — |
| POST | /ads | User | title, description, price, city, category, condition |
| PATCH | /ads/:id | Owner | listing fields |
| POST | /ads/:id/publish | Owner | — |
| POST | /ads/:id/sold | Owner | — |
| POST | /ads/:id/delete | Owner | — |
| POST | /ads/:id/images | Owner | multipart images (max 5 per request) |
| DELETE | /ads/:id/images | Owner | publicId |
| GET | /market/favorites | User | page, limit |
| PUT | /market/favorites/:id | User | listing ID in path |
| DELETE | /market/favorites/:id | User | listing ID in path |
| POST | /market/conversations/:id | Buyer | listing ID in path |
| GET | /market/conversations | User | page, limit |
| GET | /market/conversations/:id/messages | Participant | page, limit |
| POST | /market/conversations/:id/messages | Participant | text |
| POST | /market/reports/:id | User | reason |
| GET | /market/moderation/pending | Staff | page, limit |
| PATCH | /market/moderation/ads/:id | Staff | decision: approve/reject |
| GET | /market/moderation/reports | Staff | page, limit |
| PATCH | /market/moderation/reports/:id | Staff | — |

### Sample HTTP flow using curl

```bash
API=http://localhost:4000/api
curl "$API/category"
curl "$API/ads?q=laptop&city=Karachi&sort=price-asc"
# After sign-in, export TOKEN, CATEGORY and AD as appropriate.
curl -X POST "$API/ads" -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"title":"Used laptop","description":"A working laptop in good condition.","price":45000,"city":"Karachi","category":"'"$CATEGORY"'","condition":"used"}'
curl -X POST "$API/ads/$AD/images" -H "Authorization: Bearer $TOKEN" \
  -F "images=@photo.jpg"
curl -X POST "$API/ads/$AD/publish" -H "Authorization: Bearer $TOKEN"
# Staff user approves the pending ad.
curl -X PATCH "$API/market/moderation/ads/$AD" \
  -H "Authorization: Bearer $ADMIN_TOKEN" -H "Content-Type: application/json" \
  -d '{"decision":"approve"}'
```

## 7. Image and email configuration

Local development: IMAGE_DRIVER=local, PUBLIC_API_ORIGIN=http://localhost:4000, UPLOAD_DIR=uploads. Files are served under /uploads. The server logs verification/reset codes only when SMTP isn't configured; do not enable this mode in production.

Cloudinary:

```dotenv
IMAGE_DRIVER=cloudinary
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_key
CLOUDINARY_API_SECRET=your_secret
```

SMTP:
```dotenv
SMTP_HOST=smtp.example.com
SMTP_PORT=587
SMTP_USER=your_username
SMTP_PASS=your_password
MAIL_FROM=MarketLane <no-reply@example.com>
```

Set NODE_ENV=production in deployed environments. The adapter requires SMTP and Cloudinary in production. Keep all secrets server-side. VITE_ variables are public. Local and Cloudinary IDs are provider-specific; use a migration before switching providers for an existing database.

## 8. Testing and acceptance checklist

### Automated

```bash
# Backend
node --test test/query.test.js
npm test
# Frontend
npm run lint
npm run build
```

The dependency-free suite covers query escaping, HTTP pagination coercion and purpose-scoped OTP hashing. The integration suite uses Supertest, a MongoDB memory replica set, captured mail codes and a fake image adapter; it covers verification/login, unauthorized access, valid/invalid image uploads, listing approval, public browse, favorites, messages, participant isolation, reporting, sold and delete cleanup. The memory-server package needs access to a compatible MongoDB binary, or a preconfigured MONGOMS_SYSTEM_BINARY.

### Manual end-to-end scenarios

| Scenario | Expected result |
|---|---|
| Create seller account; try wrong code; verify correct code | Wrong code denied; correct code allows login |
| Try protected URL while logged out | Redirect to sign-in |
| Seed categories; log in as seller; create ad | Category choices load; saved ad appears under My listings |
| Submit without photo | Server rejects; existing draft remains |
| Upload valid JPEG/PNG/WebP | Images display; invalid content rejected |
| Submit for review | Pending ad not visible in public search |
| Sign in as staff; approve | Ad visible on browse and public details |
| Filter city/category/price | Results change; filter controls reset and paginate |
| Edit published ad | Draft, hidden until submitted and approved again |
| Sign in as buyer; save listing | Appears in Saved listings; remove works |
| Message seller, switch account | Seller sees conversation; unrelated user cannot read it |
| Report listing as buyer, resolve as staff | Report enters and leaves unresolved queue |
| Mark sold and delete | Public listing removed; provider cleanup attempted |
| Change/reset password | Previous JWT rejected; new password works |
| Admin manages users and categories | Staff/admin restrictions enforced on API |
| Mobile viewport / desktop viewport | Cards, form and navigation remain usable |

## 9. Production hardening and known limitations

- The original package manifests and lockfiles are retained; dependencies could not be installed here because the npm registry tarball proxy returned HTTP 403. A full frontend build, browser smoke test, MongoDB integration run and live Cloudinary/SMTP verification are therefore pending. No claim of runtime verification is made.
- Public availability filtering uses a list of active seller IDs and category IDs; use aggregation/indexed visibility flags at large scale.
- Category reference counters use compensation for ordinary failures, not a fully transactional lifecycle. Add replica-set transactions and scheduled reconciliation for crash/concurrency resilience.
- Cleanup retries cover failed provider deletion during normal service execution. Use a durable transactional outbox and periodic orphan reconciliation to survive abrupt process exits.
- File signature checking is not full decoding or malware scanning; use server-side re-encoding, scan uploads and apply CDN size limits for public production use.
- Replace the in-memory IP limiter with a shared Redis limiter; configure trusted proxies carefully. OTP delivery requires a production provider and monitoring.
- Access tokens are kept in localStorage for the teaching baseline. Adopt a hardened cookie/session design with CSRF controls for high-risk production deployments.
- Messaging is manual refresh, not realtime WebSocket chat. No payments, shipping, escrow or identity verification are included; this is a classifieds rather than transactional commerce application.
- Public browse pagination uses a page-size heuristic rather than a total count. Favorite pages can be short when records become unavailable.
- The included Docker MongoDB configuration is local only. Production needs TLS, authentication, backups and monitored storage.

## 10. Suggested learning sequence

1. Trace signup from page to Axios to Express service to Mongoose.
2. Add a category and inspect MongoDB references.
3. Build a draft listing and practice multipart upload using curl.
4. Trace the listing moderation state changes; test a non-owner request.
5. Add a new query filter and display it in React Hook Form.
6. Read both OTP and JWT code and write tests for expiry and reuse.
7. Improve image cleanup by designing an outbox model.
8. Add WebSocket updates to the conversation UI as an extension.
9. Deploy a staging environment and repeat the acceptance checklist.
