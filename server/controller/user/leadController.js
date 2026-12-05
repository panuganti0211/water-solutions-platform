const env = require("../../config/env");
const Lead = require("../../models/Lead");
const Product = require("../../models/Product");
const {
  ApiError,
  sendSuccess,
  normalizeIndianMobile,
  dispatchSmsForLead,
} = require("../../utils/helpers");

async function submitPublicEnquiry(req, res, next) {
  try {
    const payload = req.body;

    if (payload.consent !== true) {
      throw new ApiError(
        400,
        "Explicit customer consent is required to submit an enquiry.",
        "CONSENT_REQUIRED"
      );
    }

    if (!payload.productId && !payload.productSlug) {
      throw new ApiError(
        400,
        "Please specify the product you are interested in.",
        "PRODUCT_REQUIRED"
      );
    }

    const productFilter = { status: "active" };
    if (payload.productId) {
      productFilter._id = payload.productId;
    } else if (payload.productSlug) {
      productFilter.slug = payload.productSlug.toLowerCase();
    }

    const product = await Product.findOne(productFilter)
      .populate("mainCategoryId", "name status")
      .populate("subCategoryId", "name status mainCategoryId")
      .lean();

    if (!product) {
      throw new ApiError(404, "Selected product could not be found.", "PRODUCT_NOT_FOUND");
    }

    const mainCategory = product.mainCategoryId;
    const subCategory = product.subCategoryId;
    if (
      !mainCategory ||
      mainCategory.status !== "active" ||
      !subCategory ||
      subCategory.status !== "active"
    ) {
      throw new ApiError(
        400,
        "This product or its category is currently inactive and cannot accept enquiries.",
        "PRODUCT_CATEGORY_INACTIVE"
      );
    }

    const rawMobile = payload.customerMobile || payload.mobile;
    const { tenDigit } = normalizeIndianMobile(rawMobile);
    const trimmedName = String(payload.customerName || payload.name || "").trim();

    const cooldownMinutes = env.DUPLICATE_ENQUIRY_COOLDOWN_MINUTES;
    const cooldownCutoff = new Date(Date.now() - cooldownMinutes * 60 * 1000);

    const recentDuplicate = await Lead.findOne({
      customerMobile: tenDigit,
      productId: product._id,
      createdAt: { $gte: cooldownCutoff },
    }).lean();

    if (recentDuplicate) {
      throw new ApiError(
        429,
        `We already received your enquiry for ${product.name} a moment ago. Our team will contact you shortly.`,
        "DUPLICATE_RECENT_ENQUIRY",
        { cooldownMinutes, existingLeadId: recentDuplicate._id.toString() }
      );
    }

    const categorySnapshot = `${mainCategory.name} / ${subCategory.name}`;

    const lead = await Lead.create({
      customerName: trimmedName,
      customerMobile: tenDigit,
      productId: product._id,
      mainCategoryId: mainCategory._id,
      subCategoryId: subCategory._id,
      productNameSnapshot: product.name,
      categoryNameSnapshot: categorySnapshot,
      source: payload.source || "website",
      consent: {
        accepted: true,
        acceptedAt: new Date(),
      },
      status: "New",
      notes: "",
      smsStatus: "pending",
    });

    const smsStatus = await dispatchSmsForLead(lead);

    return sendSuccess(
      res,
      {
        leadId: lead._id.toString(),
        productName: product.name,
        mainCategoryName: mainCategory.name,
        subCategoryName: subCategory.name,
        categoryName: categorySnapshot,
        customerName: trimmedName,
        smsStatus,
        submittedAt: lead.createdAt,
      },
      201,
      "Thank you! Your enquiry has been submitted and our specialist will contact you soon."
    );
  } catch (error) {
    next(error);
  }
}

module.exports = { submitPublicEnquiry };
