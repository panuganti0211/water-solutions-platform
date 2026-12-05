const mongoose = require("mongoose");
const MainCategory = require("../../models/MainCategory");
const SubCategory = require("../../models/SubCategory");
const Product = require("../../models/Product");
const { ApiError, sendSuccess, escapeRegex } = require("../../utils/helpers");

async function listPublicCategories(req, res, next) {
  try {
    const homepageOnly = req.query.homepage === "true";
    const mainFilter = { status: "active" };
    if (homepageOnly) mainFilter.showOnHomepage = true;

    const activeMains = await MainCategory.find(mainFilter)
      .sort({ displayOrder: 1, name: 1 })
      .lean();

    const activeMainIds = activeMains.map((m) => m._id);

    const [activeSubs, productCounts] = await Promise.all([
      SubCategory.find({
        status: "active",
        mainCategoryId: { $in: activeMainIds },
      })
        .sort({ displayOrder: 1, name: 1 })
        .lean(),
      Product.aggregate([
        {
          $match: {
            status: "active",
            mainCategoryId: { $in: activeMainIds },
          },
        },
        { $group: { _id: "$subCategoryId", count: { $sum: 1 } } },
      ]),
    ]);

    const subCountMap = new Map();
    for (const row of productCounts) {
      if (row._id) subCountMap.set(row._id.toString(), row.count);
    }

    const subsByMainId = new Map();
    for (const sub of activeSubs) {
      const mId = sub.mainCategoryId.toString();
      const sId = sub._id.toString();
      const list = subsByMainId.get(mId) || [];
      list.push({
        ...sub,
        _id: sId,
        mainCategoryId: mId,
        type: "sub",
        productCount: subCountMap.get(sId) || 0,
      });
      subsByMainId.set(mId, list);
    }

    const tree = activeMains.map((main) => {
      const mId = main._id.toString();
      const children = subsByMainId.get(mId) || [];
      const totalProducts = children.reduce((sum, ch) => sum + ch.productCount, 0);
      return {
        ...main,
        _id: mId,
        type: "main",
        productCount: totalProducts,
        children,
      };
    });

    return sendSuccess(res, tree);
  } catch (error) {
    next(error);
  }
}

async function listPublicMainCategories(req, res, next) {
  try {
    const filter = { status: "active" };
    if (req.query.homepage === "true") {
      filter.showOnHomepage = true;
    }
    const items = await MainCategory.find(filter)
      .sort({ displayOrder: 1, name: 1 })
      .lean();
    return sendSuccess(res, items);
  } catch (error) {
    next(error);
  }
}

async function listPublicSubCategories(req, res, next) {
  try {
    const activeMains = await MainCategory.find({ status: "active" }).select("_id").lean();
    const activeMainSet = new Set(activeMains.map((m) => m._id.toString()));

    const filter = { status: "active" };
    if (req.query.mainCategoryId) {
      const requestedId = String(req.query.mainCategoryId);
      if (!mongoose.Types.ObjectId.isValid(requestedId) || !activeMainSet.has(requestedId)) {
        return sendSuccess(res, []);
      }
      filter.mainCategoryId = new mongoose.Types.ObjectId(requestedId);
    } else {
      filter.mainCategoryId = { $in: activeMains.map((m) => m._id) };
    }

    const items = await SubCategory.find(filter)
      .populate("mainCategoryId", "name slug")
      .sort({ displayOrder: 1, name: 1 })
      .lean();
    return sendSuccess(res, items);
  } catch (error) {
    next(error);
  }
}

async function getPublicCategoryBySlug(req, res, next) {
  try {
    const slug = String(req.params.slug || "").toLowerCase();

    const mainCategory = await MainCategory.findOne({ slug, status: "active" }).lean();
    if (mainCategory) {
      const activeSubs = await SubCategory.find({
        mainCategoryId: mainCategory._id,
        status: "active",
      })
        .sort({ displayOrder: 1, name: 1 })
        .lean();

      const subIds = activeSubs.map((s) => s._id);
      const counts = await Product.aggregate([
        {
          $match: {
            status: "active",
            mainCategoryId: mainCategory._id,
            subCategoryId: { $in: subIds },
          },
        },
        { $group: { _id: "$subCategoryId", count: { $sum: 1 } } },
      ]);
      const countMap = new Map(counts.map((c) => [c._id.toString(), c.count]));

      return sendSuccess(res, {
        category: { ...mainCategory, type: "main" },
        breadcrumbs: [
          { _id: mainCategory._id.toString(), name: mainCategory.name, slug: mainCategory.slug },
        ],
        children: activeSubs.map((s) => ({
          ...s,
          type: "sub",
          productCount: countMap.get(s._id.toString()) || 0,
        })),
      });
    }

    const subCategory = await SubCategory.findOne({ slug, status: "active" }).lean();
    if (!subCategory) {
      throw new ApiError(404, "Category not found.", "CATEGORY_NOT_FOUND");
    }

    const parentMain = await MainCategory.findOne({
      _id: subCategory.mainCategoryId,
      status: "active",
    }).lean();

    if (!parentMain) {
      throw new ApiError(404, "Category not found.", "CATEGORY_NOT_FOUND");
    }

    const siblingSubs = await SubCategory.find({
      mainCategoryId: parentMain._id,
      status: "active",
    })
      .sort({ displayOrder: 1, name: 1 })
      .lean();

    return sendSuccess(res, {
      category: {
        ...subCategory,
        type: "sub",
        mainCategory: { _id: parentMain._id, name: parentMain.name, slug: parentMain.slug },
      },
      breadcrumbs: [
        { _id: parentMain._id.toString(), name: parentMain.name, slug: parentMain.slug },
        { _id: subCategory._id.toString(), name: subCategory.name, slug: subCategory.slug },
      ],
      children: siblingSubs,
    });
  } catch (error) {
    next(error);
  }
}

async function getProductsByCategoryId(req, res, next) {
  try {
    const targetId = String(req.params.id);
    if (!mongoose.Types.ObjectId.isValid(targetId)) {
      return sendSuccess(res, [], 200, undefined, { total: 0, page: 1, limit: 24, totalPages: 0 });
    }

    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(50, Math.max(1, Number(req.query.limit || 24)));
    const skip = (page - 1) * limit;
    const sort = String(req.query.sort || "order");
    const search = req.query.search ? String(req.query.search) : undefined;

    const mainCat = await MainCategory.findOne({ _id: targetId, status: "active" }).lean();
    let filter = null;

    if (mainCat) {
      const activeSubs = await SubCategory.find({
        mainCategoryId: mainCat._id,
        status: "active",
      })
        .select("_id")
        .lean();
      filter = {
        status: "active",
        mainCategoryId: mainCat._id,
        subCategoryId: { $in: activeSubs.map((s) => s._id) },
      };
    } else {
      const subCat = await SubCategory.findOne({ _id: targetId, status: "active" }).lean();
      if (subCat) {
        const parentMain = await MainCategory.findOne({
          _id: subCat.mainCategoryId,
          status: "active",
        }).lean();
        if (parentMain) {
          filter = {
            status: "active",
            mainCategoryId: parentMain._id,
            subCategoryId: subCat._id,
          };
        }
      }
    }

    if (!filter) {
      return sendSuccess(res, [], 200, undefined, { total: 0, page, limit, totalPages: 0 });
    }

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

    const sanitized = items.map((item) => ({
      ...item,
      price: item.showPrice ? item.price ?? null : null,
    }));

    return sendSuccess(res, sanitized, 200, undefined, {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listPublicCategories,
  listPublicMainCategories,
  listPublicSubCategories,
  getPublicCategoryBySlug,
  getProductsByCategoryId,
};
