import { Category } from "../../models/category/index.js";
import { assert, publicCategory } from "../../utils/errors.js";
import { pagination } from "../../utils/query.js";

export const categoryService = {
    async createCategory({ name, slug, ...data}) {
        const category = await Category.create({
        name,
        slug,
        ...data
        });
        return category;
    },
    async categories(query) {
        const { skip, limit } = pagination(query);
        return (await Category.find().skip(skip).limit(limit)).map(publicCategory);
      },
};
