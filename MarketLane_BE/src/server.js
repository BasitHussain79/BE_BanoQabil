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
