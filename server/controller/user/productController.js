const mongoose = require("mongoose");
const MainCategory = require("../../models/MainCategory");
const SubCategory = require("../../models/SubCategory");
const Product = require("../../models/Product");
const { ApiError, sendSuccess, escapeRegex } = require("../../utils/helpers");

function sanitizePublicProduct(product) {
  return {
    ...product,
    price: product.showPrice ? product.price ?? null : null,
  };
}

async function listPublicProducts(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 12)));
    const skip = (page - 1) * limit;
    const featured = req.query.featured === "true";
    const search = req.query.search ? String(req.query.search) : undefined;
    const sort = req.query.sort ? String(req.query.sort) : "order";

    const activeMains = await MainCategory.find({ status: "active" }).select("_id").lean();
    const activeMainIds = activeMains.map((m) => m._id);
    const activeMainSet = new Set(activeMainIds.map((id) => id.toString()));

    const activeSubs = await SubCategory.find({
      status: "active",
      mainCategoryId: { $in: activeMainIds },
    })
      .select("_id mainCategoryId")
      .lean();
    const activeSubIds = activeSubs.map((s) => s._id);
    const activeSubSet = new Set(activeSubIds.map((id) => id.toString()));

    const filter = {
      status: "active",
      mainCategoryId: { $in: activeMainIds },
      subCategoryId: { $in: activeSubIds },
    };

    const mainCategoryId = req.query.mainCategoryId ? String(req.query.mainCategoryId) : undefined;
    const subCategoryId = req.query.subCategoryId ? String(req.query.subCategoryId) : undefined;
    const categoryId = req.query.categoryId ? String(req.query.categoryId) : undefined;
    const categorySlug = req.query.categorySlug ? String(req.query.categorySlug) : undefined;

    if (mainCategoryId) {
      if (!mongoose.Types.ObjectId.isValid(mainCategoryId) || !activeMainSet.has(mainCategoryId)) {
        return sendSuccess(res, [], 200, undefined, { total: 0, page, limit, totalPages: 0 });
      }
      filter.mainCategoryId = new mongoose.Types.ObjectId(mainCategoryId);
    }

    if (subCategoryId) {
      if (!mongoose.Types.ObjectId.isValid(subCategoryId) || !activeSubSet.has(subCategoryId)) {
        return sendSuccess(res, [], 200, undefined, { total: 0, page, limit, totalPages: 0 });
      }
      filter.subCategoryId = new mongoose.Types.ObjectId(subCategoryId);
    }

    if (categoryId && !mainCategoryId && !subCategoryId) {
      if (!mongoose.Types.ObjectId.isValid(categoryId)) {
        return sendSuccess(res, [], 200, undefined, { total: 0, page, limit, totalPages: 0 });
      }
      if (activeMainSet.has(categoryId)) {
        filter.mainCategoryId = new mongoose.Types.ObjectId(categoryId);
      } else if (activeSubSet.has(categoryId)) {
        filter.subCategoryId = new mongoose.Types.ObjectId(categoryId);
      } else {
        return sendSuccess(res, [], 200, undefined, { total: 0, page, limit, totalPages: 0 });
      }
    }

    if (categorySlug && !mainCategoryId && !subCategoryId && !categoryId) {
      const slugLower = categorySlug.toLowerCase();
      const matchedMain = await MainCategory.findOne({ slug: slugLower, status: "active" })
        .select("_id")
        .lean();
      if (matchedMain) {
        filter.mainCategoryId = matchedMain._id;
      } else {
        const matchedSub = await SubCategory.findOne({ slug: slugLower, status: "active" })
          .select("_id mainCategoryId")
          .lean();
        if (!matchedSub || !activeMainSet.has(matchedSub.mainCategoryId.toString())) {
          return sendSuccess(res, [], 200, undefined, { total: 0, page, limit, totalPages: 0 });
        }
        filter.subCategoryId = matchedSub._id;
      }
    }

    if (featured) filter.isFeatured = true;

    if (search && search.trim()) {
      const safeRegex = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [
        { name: safeRegex },
        { description: safeRegex },
        { productCode: safeRegex },
      ];
    }

    let sortStage = { displayOrder: 1, name: 1 };
    if (sort === "newest") sortStage = { createdAt: -1 };
    else if (sort === "name_asc") sortStage = { name: 1 };
    else if (sort === "name_desc") sortStage = { name: -1 };

    const [items, total] = await Promise.all([
      Product.find(filter)
        .populate("mainCategoryId", "name slug")
        .populate("subCategoryId", "name slug")
        .sort(sortStage)
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    return sendSuccess(
      res,
      items.map((item) => sanitizePublicProduct(item)),
      200,
      undefined,
      {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      }
    );
  } catch (error) {
    next(error);
  }
}

async function getPublicProductBySlug(req, res, next) {
  try {
    const slug = String(req.params.slug || "").toLowerCase();
    const product = await Product.findOne({
      slug,
      status: "active",
    })
      .populate("mainCategoryId", "name slug status")
      .populate("subCategoryId", "name slug status mainCategoryId")
      .lean();

    if (!product) {
      throw new ApiError(404, "Product not found.", "PRODUCT_NOT_FOUND");
    }

    const mainCategory = product.mainCategoryId;
    const subCategory = product.subCategoryId;
    if (
      !mainCategory ||
      mainCategory.status !== "active" ||
      !subCategory ||
      subCategory.status !== "active"
    ) {
      throw new ApiError(404, "Product not found.", "PRODUCT_NOT_FOUND");
    }

    const breadcrumbs = [
      { _id: mainCategory._id.toString(), name: mainCategory.name, slug: mainCategory.slug },
      { _id: subCategory._id.toString(), name: subCategory.name, slug: subCategory.slug },
    ];

    const relatedRaw = await Product.find({
      _id: { $ne: product._id },
      subCategoryId: subCategory._id,
      mainCategoryId: mainCategory._id,
      status: "active",
    })
      .populate("mainCategoryId", "name slug")
      .populate("subCategoryId", "name slug")
      .sort({ displayOrder: 1, createdAt: -1 })
      .limit(4)
      .lean();

    return sendSuccess(res, {
      product: sanitizePublicProduct(product),
      breadcrumbs,
      relatedProducts: relatedRaw.map((p) => sanitizePublicProduct(p)),
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listPublicProducts,
  getPublicProductBySlug,
};
