const mongoose = require("mongoose");
const MainCategory = require("../../models/MainCategory");
const SubCategory = require("../../models/SubCategory");
const Product = require("../../models/Product");
const { ApiError, sendSuccess, escapeRegex, generateUniqueSlug, toSlug } = require("../../utils/helpers");

async function validateProductCategories(mainCategoryId, subCategoryId) {
  const [mainCategory, subCategory] = await Promise.all([
    MainCategory.findById(mainCategoryId).lean(),
    SubCategory.findById(subCategoryId).lean(),
  ]);

  if (!mainCategory) {
    throw new ApiError(404, "Selected Main Category does not exist.", "MAIN_CATEGORY_NOT_FOUND");
  }
  if (!subCategory) {
    throw new ApiError(404, "Selected Subcategory does not exist.", "SUBCATEGORY_NOT_FOUND");
  }
  if (subCategory.mainCategoryId.toString() !== mainCategory._id.toString()) {
    throw new ApiError(
      400,
      "Selected Subcategory does not belong to the selected Main Category.",
      "SUBCATEGORY_MISMATCH"
    );
  }

  return { mainCategory, subCategory };
}

async function listAdminProducts(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const skip = (page - 1) * limit;
    const status = req.query.status || "all";
    const featured = req.query.featured;
    const mainCategoryId = req.query.mainCategoryId ? String(req.query.mainCategoryId) : undefined;
    const subCategoryId = req.query.subCategoryId ? String(req.query.subCategoryId) : undefined;
    const search = req.query.search ? String(req.query.search) : undefined;

    const filter = {};
    if (status === "active" || status === "deactive") {
      filter.status = status;
    }

    if (featured === "true") filter.isFeatured = true;
    else if (featured === "false") filter.isFeatured = false;

    if (mainCategoryId && mongoose.Types.ObjectId.isValid(mainCategoryId)) {
      filter.mainCategoryId = new mongoose.Types.ObjectId(mainCategoryId);
    }
    if (subCategoryId && mongoose.Types.ObjectId.isValid(subCategoryId)) {
      filter.subCategoryId = new mongoose.Types.ObjectId(subCategoryId);
    }

    if (search && search.trim()) {
      const safeRegex = new RegExp(escapeRegex(search.trim()), "i");
      filter.$or = [{ name: safeRegex }, { productCode: safeRegex }, { description: safeRegex }];
    }

    const [items, total] = await Promise.all([
      Product.find(filter)
        .populate("mainCategoryId", "name slug status")
        .populate("subCategoryId", "name slug status")
        .sort({ displayOrder: 1, updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Product.countDocuments(filter),
    ]);

    return sendSuccess(res, items, 200, undefined, {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
}

async function getAdminProductById(req, res, next) {
  try {
    const product = await Product.findById(String(req.params.id))
      .populate("mainCategoryId", "name slug status")
      .populate("subCategoryId", "name slug status")
      .lean();
    if (!product) {
      throw new ApiError(404, "Product not found.", "PRODUCT_NOT_FOUND");
    }
    return sendSuccess(res, product);
  } catch (error) {
    next(error);
  }
}

async function previewProductBySlug(req, res, next) {
  try {
    const slug = String(req.params.slug || "").toLowerCase();
    const product = await Product.findOne({ slug })
      .populate("mainCategoryId", "name slug status")
      .populate("subCategoryId", "name slug status")
      .lean();
    if (!product) {
      throw new ApiError(404, "Product not found.", "PRODUCT_NOT_FOUND");
    }

    const breadcrumbs = [];
    if (product.mainCategoryId) {
      breadcrumbs.push({
        _id: product.mainCategoryId._id.toString(),
        name: product.mainCategoryId.name,
        slug: product.mainCategoryId.slug,
      });
    }
    if (product.subCategoryId) {
      breadcrumbs.push({
        _id: product.subCategoryId._id.toString(),
        name: product.subCategoryId.name,
        slug: product.subCategoryId.slug,
      });
    }

    const relatedProducts = product.subCategoryId
      ? await Product.find({
          _id: { $ne: product._id },
          subCategoryId: product.subCategoryId._id,
          status: "active",
        })
          .populate("mainCategoryId", "name slug")
          .populate("subCategoryId", "name slug")
          .sort({ displayOrder: 1, createdAt: -1 })
          .limit(4)
          .lean()
      : [];

    return sendSuccess(res, {
      product,
      breadcrumbs,
      relatedProducts,
    });
  } catch (error) {
    next(error);
  }
}

async function createProduct(req, res, next) {
  try {
    const payload = req.body;
    await validateProductCategories(payload.mainCategoryId, payload.subCategoryId);

    const desiredSlug = payload.slug ? toSlug(payload.slug) : payload.name;
    const slug = await generateUniqueSlug(desiredSlug, async (candidate) => {
      const exists = await Product.exists({ slug: candidate });
      return Boolean(exists);
    });

    const product = await Product.create({
      name: payload.name,
      slug,
      productCode: payload.productCode ?? "",
      description: payload.description ?? "",
      mainCategoryId: new mongoose.Types.ObjectId(payload.mainCategoryId),
      subCategoryId: new mongoose.Types.ObjectId(payload.subCategoryId),
      images: payload.images ?? [],
      specifications: payload.specifications ?? [],
      features: payload.features ?? [],
      price: payload.price ?? null,
      showPrice: payload.showPrice ?? false,
      isFeatured: payload.isFeatured ?? false,
      status: payload.status ?? "active",
      displayOrder: payload.displayOrder ?? 0,
    });

    const populated = await Product.findById(product._id)
      .populate("mainCategoryId", "name slug status")
      .populate("subCategoryId", "name slug status")
      .lean();

    return sendSuccess(res, populated, 201, "Product created successfully");
  } catch (error) {
    next(error);
  }
}

async function updateProduct(req, res, next) {
  try {
    const id = String(req.params.id);
    const payload = req.body;
    const product = await Product.findById(id);
    if (!product) {
      throw new ApiError(404, "Product not found.", "PRODUCT_NOT_FOUND");
    }

    const nextMainId = payload.mainCategoryId ?? product.mainCategoryId.toString();
    const nextSubId = payload.subCategoryId ?? product.subCategoryId.toString();
    if (payload.mainCategoryId !== undefined || payload.subCategoryId !== undefined) {
      await validateProductCategories(nextMainId, nextSubId);
      product.mainCategoryId = new mongoose.Types.ObjectId(nextMainId);
      product.subCategoryId = new mongoose.Types.ObjectId(nextSubId);
    }

    if (payload.slug !== undefined && payload.slug.trim()) {
      const normalized = toSlug(payload.slug);
      if (normalized !== product.slug) {
        product.slug = await generateUniqueSlug(normalized, async (candidate) => {
          const exists = await Product.exists({ slug: candidate, _id: { $ne: product._id } });
          return Boolean(exists);
        });
      }
    }

    if (payload.name !== undefined) product.name = payload.name;
    if (payload.productCode !== undefined) product.productCode = payload.productCode;
    if (payload.description !== undefined) product.description = payload.description;
    if (payload.images !== undefined) product.images = payload.images;
    if (payload.specifications !== undefined) product.specifications = payload.specifications;
    if (payload.features !== undefined) product.features = payload.features;
    if (payload.price !== undefined) product.price = payload.price;
    if (payload.showPrice !== undefined) product.showPrice = payload.showPrice;
    if (payload.isFeatured !== undefined) product.isFeatured = payload.isFeatured;
    if (payload.status !== undefined) product.status = payload.status;
    if (payload.displayOrder !== undefined) product.displayOrder = payload.displayOrder;

    await product.save();

    const populated = await Product.findById(product._id)
      .populate("mainCategoryId", "name slug status")
      .populate("subCategoryId", "name slug status")
      .lean();

    return sendSuccess(res, populated, 200, "Product updated successfully");
  } catch (error) {
    next(error);
  }
}

async function toggleProductStatus(req, res, next) {
  try {
    const product = await Product.findById(String(req.params.id));
    if (!product) {
      throw new ApiError(404, "Product not found.", "PRODUCT_NOT_FOUND");
    }

    if (req.body.status !== undefined) product.status = req.body.status;
    await product.save();

    return sendSuccess(res, product, 200, "Product status updated");
  } catch (error) {
    next(error);
  }
}

async function deleteProduct(req, res, next) {
  try {
    const id = String(req.params.id);
    const deleted = await Product.findByIdAndDelete(id);
    if (!deleted) {
      throw new ApiError(404, "Product not found.", "PRODUCT_NOT_FOUND");
    }

    return sendSuccess(res, { deleted: true, id }, 200, "Product permanently deleted");
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listAdminProducts,
  getAdminProductById,
  previewProductBySlug,
  createProduct,
  updateProduct,
  toggleProductStatus,
  deleteProduct,
};
