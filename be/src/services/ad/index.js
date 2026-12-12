import { Listing } from "../../models/ad/index.js";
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
        return Listing.find(listingQuery(query))
        .sort({
            [query.sort === "price-asc" || query.sort === "price-desc" ? "price" : "createdAt"]:
            query.sort === "price-asc" ? 1 : -1,
            _id: -1,
        })
        .skip(skip)
        .limit(limit)
        .select("-__v");
    },
    async ad(id, user) {
        const ad = await Listing.findOne({
        _id: id,
        deleted: false,
        $or: [{ status: "published" }, ...(user ? [{ owner: user.id }] : [])],
        });
        assert(ad, 404, "Ad unavailable");
        return ad;
    },
    async mine(user, query) {
        const { skip, limit } = pagination(query);
        return Listing.find({ owner: user.id, deleted: false })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);
    },
    async editAd(user, id, data) {
        const ad = await owned(id, user);
        assert(
        ["draft", "pending", "published"].includes(ad.status),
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
        if (ad.status === "published") ad.status = "pending";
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
        delete: [["draft", "pending", "published", "sold"], "archived"],
        };
        const [from, to] = states[action];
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