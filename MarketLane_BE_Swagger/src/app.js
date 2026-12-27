import express from "express";
import { mountDocumentation } from "./docs/index.js";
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

  mountDocumentation(app);

  // routes
  app.use("/api", routes(dependencies));

  app.use((req, res) => res.status(404).json({ error: "Route not found" }));
  app.use(errors);
  return app;
}
