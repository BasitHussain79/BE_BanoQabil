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
