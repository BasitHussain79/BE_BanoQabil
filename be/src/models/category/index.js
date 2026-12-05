import mongoose from "mongoose";

const { Schema, model } = mongoose;

const categorySchema = new Schema(
  {
    name: { type: String, required: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true },
    active: { type: Boolean, default: true },
    references: { type: Number, default: 0 },
    children: { type: Number, default: 0 },
    parent: { type: Schema.Types.ObjectId, ref: "Category", default: null },
  },
  { timestamps: true },
);

categorySchema.index({ name: 1, parent: 1 }, { unique: true });

export const Category = model("Category", categorySchema);