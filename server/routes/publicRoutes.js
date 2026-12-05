const express = require("express");
const {
  listPublicCategories,
  listPublicMainCategories,
  listPublicSubCategories,
  getPublicCategoryBySlug,
  getProductsByCategoryId,
} = require("../controller/user/categoryController");
const {
  listPublicProducts,
  getPublicProductBySlug,
} = require("../controller/user/productController");
const { submitPublicEnquiry } = require("../controller/user/leadController");
const { getPublicWebsiteContent } = require("../controller/user/websiteContentController");
const { leadSubmitLimiter, validateRequest } = require("../middleware/security");
const { createLeadSchema } = require("../utils/validation");

const router = express.Router();

// Categories (Combined tree + explicit MainCategory / SubCategory endpoints)
router.get("/categories", listPublicCategories);
router.get("/categories/:slug", getPublicCategoryBySlug);
router.get("/categories/:id/products", getProductsByCategoryId);
router.get("/main-categories", listPublicMainCategories);
router.get("/sub-categories", listPublicSubCategories);

// Products
router.get("/products", listPublicProducts);
router.get("/products/:slug", getPublicProductBySlug);

// Customer Enquiries (Leads)
router.post("/leads", leadSubmitLimiter, validateRequest(createLeadSchema), submitPublicEnquiry);

// Website Content
router.get("/website-content", getPublicWebsiteContent);

module.exports = router;
