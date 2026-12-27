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
