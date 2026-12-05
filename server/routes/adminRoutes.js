const express = require("express");
const { login, logout, getMe, changePassword } = require("../controller/admin/authController");
const {
  listMainCategories,
  createMainCategory,
  updateMainCategory,
  toggleMainCategoryStatus,
  deleteMainCategory,
} = require("../controller/admin/mainCategoryController");
const {
  listSubCategories,
  createSubCategory,
  updateSubCategory,
  toggleSubCategoryStatus,
  deleteSubCategory,
} = require("../controller/admin/subCategoryController");
const {
  listAdminProducts,
  getAdminProductById,
  previewProductBySlug,
  createProduct,
  updateProduct,
  toggleProductStatus,
  deleteProduct,
} = require("../controller/admin/productController");
const {
  listAdminLeads,
  getAdminLeadById,
  updateLeadStatus,
  updateLeadNotes,
  exportLeads,
  listNotifications,
  retryNotification,
} = require("../controller/admin/leadController");
const { getDashboard } = require("../controller/admin/dashboardController");
const {
  getMediaStatus,
  uploadSingleImage,
  uploadMultipleImages,
  deleteImage,
} = require("../controller/admin/mediaController");
const {
  getSettings,
  updateSettings,
  getGeneralQrCode,
  downloadGeneralQrCode,
} = require("../controller/admin/settingsController");
const {
  getWebsiteContent,
  updateWebsiteContent,
} = require("../controller/admin/websiteContentController");
const { validateToken, isAdmin } = require("../middleware/token");
const { authLoginLimiter, validateRequest } = require("../middleware/security");
const imageUpload = require("../middleware/upload");
const {
  loginSchema,
  changePasswordSchema,
  createMainCategorySchema,
  updateMainCategorySchema,
  createSubCategorySchema,
  updateSubCategorySchema,
  toggleStatusSchema,
  createProductSchema,
  updateProductSchema,
  updateLeadStatusSchema,
  updateLeadNotesSchema,
  updateSettingsSchema,
} = require("../utils/validation");

const router = express.Router();

// Auth
router.post("/auth/login", authLoginLimiter, validateRequest(loginSchema), login);
router.post("/auth/logout", logout);
router.get("/auth/me", validateToken, getMe);
router.patch(
  "/auth/password",
  validateToken,
  validateRequest(changePasswordSchema),
  changePassword
);

// Protected Admin Routes
router.use(validateToken, isAdmin);

// Main Categories
router.get("/main-categories", listMainCategories);
router.post("/main-categories", validateRequest(createMainCategorySchema), createMainCategory);
router.put("/main-categories/:id", validateRequest(updateMainCategorySchema), updateMainCategory);
router.patch(
  "/main-categories/:id/status",
  validateRequest(toggleStatusSchema),
  toggleMainCategoryStatus
);
router.delete("/main-categories/:id", deleteMainCategory);

// Subcategories
router.get("/sub-categories", listSubCategories);
router.post("/sub-categories", validateRequest(createSubCategorySchema), createSubCategory);
router.put("/sub-categories/:id", validateRequest(updateSubCategorySchema), updateSubCategory);
router.patch(
  "/sub-categories/:id/status",
  validateRequest(toggleStatusSchema),
  toggleSubCategoryStatus
);
router.delete("/sub-categories/:id", deleteSubCategory);

// Products
router.get("/products", listAdminProducts);
router.get("/products/preview/:slug", previewProductBySlug);
router.get("/products/:id", getAdminProductById);
router.post("/products", validateRequest(createProductSchema), createProduct);
router.put("/products/:id", validateRequest(updateProductSchema), updateProduct);
router.patch(
  "/products/:id/status",
  validateRequest(toggleStatusSchema),
  toggleProductStatus
);
router.delete("/products/:id", deleteProduct);

// Leads & SMS Notifications
router.get("/leads", listAdminLeads);
router.get("/leads/export", exportLeads);
router.get("/leads/:id", getAdminLeadById);
router.patch("/leads/:id/status", validateRequest(updateLeadStatusSchema), updateLeadStatus);
router.patch("/leads/:id/notes", validateRequest(updateLeadNotesSchema), updateLeadNotes);
router.post("/leads/:id/notes", validateRequest(updateLeadNotesSchema), updateLeadNotes);
router.get("/notifications", listNotifications);
router.post("/notifications/:id/retry", retryNotification);

// Dashboard Analytics
router.get("/reports/dashboard", getDashboard);
router.get("/dashboard", getDashboard);

// Media Uploads
router.get("/media/status", getMediaStatus);
router.post("/media/upload", imageUpload.single("image"), uploadSingleImage);
router.post("/media/upload-multiple", imageUpload.array("images", 8), uploadMultipleImages);
router.delete("/media", deleteImage);

// Website Content CMS & Unified Settings
router.get("/website-content", getWebsiteContent);
router.put("/website-content", validateRequest(updateSettingsSchema), updateWebsiteContent);

router.get("/settings", getSettings);
router.put(
  "/settings",
  validateRequest(updateSettingsSchema),
  updateSettings
);
router.get("/qr-codes", getGeneralQrCode);
router.get("/qr-codes/download", downloadGeneralQrCode);
router.get("/qr-code", getGeneralQrCode);
router.get("/qr-code/download", downloadGeneralQrCode);

module.exports = router;
