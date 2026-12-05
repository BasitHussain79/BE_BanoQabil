import { Router } from "express";
import { authenticate, roles } from "../../middleware/auth.js";
import { validate, id, pageRules, body } from "../../validators/index.js";
import { respond } from "../../controllers/http.js";
import { categoryService } from "../../services/category/index.js";

export function categoryRoutes(dependencies) {
  const router = Router();
  const auth = authenticate(dependencies.config);
  const admin = roles("admin");

  router.post('/', auth, admin, respond((req) => categoryService.createCategory(req.body)));
  router.get("/", auth, admin, validate(pageRules), respond((req) => categoryService.categories(req.query)));

  return router;
}
