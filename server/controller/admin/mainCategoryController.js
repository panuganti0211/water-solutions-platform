const MainCategory = require("../../models/MainCategory");
const SubCategory = require("../../models/SubCategory");
const Product = require("../../models/Product");
const { ApiError, sendSuccess, generateUniqueSlug, toSlug } = require("../../utils/helpers");

async function listMainCategories(req, res, next) {
  try {
    const filter = {};
    if (req.query.status === "active" || req.query.status === "deactive") {
      filter.status = req.query.status;
    }

    const [categories, subCounts, productCounts] = await Promise.all([
      MainCategory.find(filter).sort({ displayOrder: 1, name: 1 }).lean(),
      SubCategory.aggregate([{ $group: { _id: "$mainCategoryId", count: { $sum: 1 } } }]),
      Product.aggregate([{ $group: { _id: "$mainCategoryId", count: { $sum: 1 } } }]),
    ]);

    const subCountMap = new Map(
      subCounts.filter((r) => r._id).map((r) => [r._id.toString(), r.count])
    );
    const prodCountMap = new Map(
      productCounts.filter((r) => r._id).map((r) => [r._id.toString(), r.count])
    );

    const enriched = categories.map((cat) => {
      const id = cat._id.toString();
      return {
        ...cat,
        subCategoryCount: subCountMap.get(id) || 0,
        productCount: prodCountMap.get(id) || 0,
      };
    });

    return sendSuccess(res, enriched);
  } catch (error) {
    next(error);
  }
}

async function createMainCategory(req, res, next) {
  try {
    const payload = req.body;
    const desiredSlug = payload.slug ? toSlug(payload.slug) : payload.name;
    const slug = await generateUniqueSlug(desiredSlug, async (candidate) => {
      const exists = await MainCategory.exists({ slug: candidate });
      return Boolean(exists);
    });

    const category = await MainCategory.create({
      name: payload.name,
      slug,
      description: payload.description ?? "",
      imageUrl: payload.imageUrl ?? "",
      displayOrder: payload.displayOrder ?? 0,
      status: payload.status ?? "active",
      showOnHomepage: payload.showOnHomepage ?? false,
    });

    return sendSuccess(res, category, 201, "Main category created successfully");
  } catch (error) {
    next(error);
  }
}

async function updateMainCategory(req, res, next) {
  try {
    const id = String(req.params.id);
    const payload = req.body;
    const category = await MainCategory.findById(id);
    if (!category) {
      throw new ApiError(404, "Main category not found.", "MAIN_CATEGORY_NOT_FOUND");
    }

    if (payload.slug !== undefined && payload.slug.trim()) {
      const normalized = toSlug(payload.slug);
      if (normalized !== category.slug) {
        category.slug = await generateUniqueSlug(normalized, async (candidate) => {
          const exists = await MainCategory.exists({ slug: candidate, _id: { $ne: category._id } });
          return Boolean(exists);
        });
      }
    }

    if (payload.name !== undefined) category.name = payload.name;
    if (payload.description !== undefined) category.description = payload.description;
    if (payload.imageUrl !== undefined) category.imageUrl = payload.imageUrl;
    if (payload.displayOrder !== undefined) category.displayOrder = payload.displayOrder;
    if (payload.status !== undefined) category.status = payload.status;
    if (payload.showOnHomepage !== undefined) category.showOnHomepage = payload.showOnHomepage;

    await category.save();
    return sendSuccess(res, category, 200, "Main category updated successfully");
  } catch (error) {
    next(error);
  }
}

async function toggleMainCategoryStatus(req, res, next) {
  try {
    const category = await MainCategory.findById(String(req.params.id));
    if (!category) {
      throw new ApiError(404, "Main category not found.", "MAIN_CATEGORY_NOT_FOUND");
    }

    category.status = req.body.status;
    await category.save();

    return sendSuccess(res, category, 200, "Main category status updated");
  } catch (error) {
    next(error);
  }
}

async function deleteMainCategory(req, res, next) {
  try {
    const id = String(req.params.id);
    const category = await MainCategory.findById(id);
    if (!category) {
      throw new ApiError(404, "Main category not found.", "MAIN_CATEGORY_NOT_FOUND");
    }

    const [subCount, productCount] = await Promise.all([
      SubCategory.countDocuments({ mainCategoryId: id }),
      Product.countDocuments({ mainCategoryId: id }),
    ]);

    if (subCount > 0) {
      throw new ApiError(
        409,
        `Cannot delete "${category.name}" because it has ${subCount} subcategory(s). Please delete or reassign its subcategories first.`,
        "MAIN_CATEGORY_HAS_SUBCATEGORIES"
      );
    }

    if (productCount > 0) {
      throw new ApiError(
        409,
        `Cannot delete "${category.name}" because ${productCount} product(s) still reference it. Please delete or reassign those products first.`,
        "MAIN_CATEGORY_HAS_PRODUCTS"
      );
    }

    await MainCategory.findByIdAndDelete(id);
    return sendSuccess(
      res,
      { deleted: true, id },
      200,
      "Main category permanently deleted"
    );
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listMainCategories,
  createMainCategory,
  updateMainCategory,
  toggleMainCategoryStatus,
  deleteMainCategory,
};
