import { Router } from "express";
import multer from "multer";
import { authenticate, roles } from "../middleware/auth.js";
import {
  validate,
  id,
  listingRules,
  makeListingRules,
  pageRules,
  body,
} from "../validators/index.js";
import { respond } from "../controllers/http.js";
// import { market } from "../services/marketplace.js";
// import { imageService } from "../services/images.js";
import { authRoutes } from "./auth/index.js";
import { userRoutes } from "./user/index.js";
import { categoryRoutes } from "./category/index.js";

export function routes(dependencies) {
  const router = Router();
  const auth = authenticate(dependencies.config);
//   const image = imageService(dependencies.images);
  const staff = roles("moderator", "admin");
  const admin = roles("admin");
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 5 * 1024 ** 2, files: 5, fields: 0 },
  });
  
  router.use("/auth", authRoutes(dependencies));
  router.use("/users", userRoutes(dependencies));
  router.use('/category', categoryRoutes(dependencies));
  
  return router;
}
const pickAd = (body) =>
  Object.fromEntries(
    ["title", "description", "price", "city", "category", "condition"]
      .filter((key) => body[key] !== undefined)
      .map((key) => [key, body[key]]),
  );
