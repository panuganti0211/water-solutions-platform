const mongoose = require("mongoose");
const MainCategory = require("../../models/MainCategory");
const SubCategory = require("../../models/SubCategory");
const Product = require("../../models/Product");
const { ApiError, sendSuccess, generateUniqueSlug, toSlug } = require("../../utils/helpers");

async function listSubCategories(req, res, next) {
  try {
    const filter = {};
    if (req.query.mainCategoryId) {
      if (!mongoose.Types.ObjectId.isValid(String(req.query.mainCategoryId))) {
        return sendSuccess(res, []);
      }
      filter.mainCategoryId = new mongoose.Types.ObjectId(String(req.query.mainCategoryId));
    }
    if (req.query.status === "active" || req.query.status === "deactive") {
      filter.status = req.query.status;
    }

    const [subCategories, productCounts] = await Promise.all([
      SubCategory.find(filter)
        .populate("mainCategoryId", "name slug status")
        .sort({ displayOrder: 1, name: 1 })
        .lean(),
      Product.aggregate([{ $group: { _id: "$subCategoryId", count: { $sum: 1 } } }]),
    ]);

    const prodCountMap = new Map(
      productCounts.filter((r) => r._id).map((r) => [r._id.toString(), r.count])
    );

    const enriched = subCategories.map((sub) => ({
      ...sub,
      productCount: prodCountMap.get(sub._id.toString()) || 0,
    }));

    return sendSuccess(res, enriched);
  } catch (error) {
    next(error);
  }
}

async function createSubCategory(req, res, next) {
  try {
    const payload = req.body;
    const mainExists = await MainCategory.exists({ _id: payload.mainCategoryId });
    if (!mainExists) {
      throw new ApiError(404, "Selected Main Category does not exist.", "MAIN_CATEGORY_NOT_FOUND");
    }

    const desiredSlug = payload.slug ? toSlug(payload.slug) : payload.name;
    const slug = await generateUniqueSlug(desiredSlug, async (candidate) => {
      const exists = await SubCategory.exists({ slug: candidate });
      return Boolean(exists);
    });

    const subCategory = await SubCategory.create({
      name: payload.name,
      slug,
      description: payload.description ?? "",
      imageUrl: payload.imageUrl ?? "",
      mainCategoryId: new mongoose.Types.ObjectId(payload.mainCategoryId),
      displayOrder: payload.displayOrder ?? 0,
      status: payload.status ?? "active",
    });

    const populated = await SubCategory.findById(subCategory._id)
      .populate("mainCategoryId", "name slug status")
      .lean();

    return sendSuccess(res, populated, 201, "Subcategory created successfully");
  } catch (error) {
    next(error);
  }
}

async function updateSubCategory(req, res, next) {
  try {
    const id = String(req.params.id);
    const payload = req.body;
    const subCategory = await SubCategory.findById(id);
    if (!subCategory) {
      throw new ApiError(404, "Subcategory not found.", "SUBCATEGORY_NOT_FOUND");
    }

    let mainCategoryChanged = false;
    if (
      payload.mainCategoryId !== undefined &&
      payload.mainCategoryId !== subCategory.mainCategoryId.toString()
    ) {
      const mainExists = await MainCategory.exists({ _id: payload.mainCategoryId });
      if (!mainExists) {
        throw new ApiError(404, "Selected Main Category does not exist.", "MAIN_CATEGORY_NOT_FOUND");
      }
      subCategory.mainCategoryId = new mongoose.Types.ObjectId(payload.mainCategoryId);
      mainCategoryChanged = true;
    }

    if (payload.slug !== undefined && payload.slug.trim()) {
      const normalized = toSlug(payload.slug);
      if (normalized !== subCategory.slug) {
        subCategory.slug = await generateUniqueSlug(normalized, async (candidate) => {
          const exists = await SubCategory.exists({
            slug: candidate,
            _id: { $ne: subCategory._id },
          });
          return Boolean(exists);
        });
      }
    }

    if (payload.name !== undefined) subCategory.name = payload.name;
    if (payload.description !== undefined) subCategory.description = payload.description;
    if (payload.imageUrl !== undefined) subCategory.imageUrl = payload.imageUrl;
    if (payload.displayOrder !== undefined) subCategory.displayOrder = payload.displayOrder;
    if (payload.status !== undefined) subCategory.status = payload.status;

    await subCategory.save();

    if (mainCategoryChanged) {
      await Product.updateMany(
        { subCategoryId: subCategory._id },
        { $set: { mainCategoryId: subCategory.mainCategoryId } }
      );
    }

    const populated = await SubCategory.findById(subCategory._id)
      .populate("mainCategoryId", "name slug status")
      .lean();

    return sendSuccess(res, populated, 200, "Subcategory updated successfully");
  } catch (error) {
    next(error);
  }
}

async function toggleSubCategoryStatus(req, res, next) {
  try {
    const subCategory = await SubCategory.findById(String(req.params.id));
    if (!subCategory) {
      throw new ApiError(404, "Subcategory not found.", "SUBCATEGORY_NOT_FOUND");
    }

    subCategory.status = req.body.status;
    await subCategory.save();

    const populated = await SubCategory.findById(subCategory._id)
      .populate("mainCategoryId", "name slug status")
      .lean();

    return sendSuccess(res, populated, 200, "Subcategory status updated");
  } catch (error) {
    next(error);
  }
}

async function deleteSubCategory(req, res, next) {
  try {
    const id = String(req.params.id);
    const subCategory = await SubCategory.findById(id);
    if (!subCategory) {
      throw new ApiError(404, "Subcategory not found.", "SUBCATEGORY_NOT_FOUND");
    }

    const productCount = await Product.countDocuments({ subCategoryId: id });
    if (productCount > 0) {
      throw new ApiError(
        409,
        `Cannot delete "${subCategory.name}" because ${productCount} product(s) belong to it. Please delete or move those products first.`,
        "SUBCATEGORY_HAS_PRODUCTS"
      );
    }

    await SubCategory.findByIdAndDelete(id);
    return sendSuccess(res, { deleted: true, id }, 200, "Subcategory permanently deleted");
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listSubCategories,
  createSubCategory,
  updateSubCategory,
  toggleSubCategoryStatus,
  deleteSubCategory,
};
