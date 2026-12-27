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