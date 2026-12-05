const { z } = require("zod");

const objectIdRegex = /^[0-9a-fA-F]{24}$/;
const objectIdString = z.string().regex(objectIdRegex, "Invalid ID format");
const statusEnum = z.enum(["active", "deactive"]);

const imageUrlSchema = z
  .string()
  .trim()
  .min(1, "Image URL is required")
  .max(1000)
  .refine((val) => val.startsWith("/") || /^https?:\/\//i.test(val), {
    message: "Image URL must be an http(s) URL or relative asset path",
  });

const optionalImageUrlSchema = z
  .string()
  .trim()
  .max(1000)
  .refine((val) => val === "" || val.startsWith("/") || /^https?:\/\//i.test(val), {
    message: "Image URL must be an http(s) URL or relative asset path",
  })
  .optional()
  .default("");

// Auth
const loginSchema = z.object({
  email: z.string().trim().email("Please provide a valid email address").toLowerCase(),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(6),
  newPassword: z
    .string()
    .min(8, "New password must be at least 8 characters")
    .max(100, "Password is too long"),
});

// Main Categories
const createMainCategorySchema = z.object({
  name: z.string().trim().min(2, "Main category name must be at least 2 characters").max(120),
  slug: z.string().trim().max(160).optional(),
  description: z.string().trim().max(2000).optional().default(""),
  imageUrl: optionalImageUrlSchema,
  displayOrder: z.coerce.number().int().min(0).max(10000).optional().default(0),
  status: statusEnum.optional().default("active"),
  showOnHomepage: z.boolean().optional().default(false),
});

const updateMainCategorySchema = createMainCategorySchema.partial();

// SubCategories
const createSubCategorySchema = z.object({
  name: z.string().trim().min(2, "Subcategory name must be at least 2 characters").max(120),
  slug: z.string().trim().max(160).optional(),
  description: z.string().trim().max(2000).optional().default(""),
  imageUrl: optionalImageUrlSchema,
  mainCategoryId: objectIdString,
  displayOrder: z.coerce.number().int().min(0).max(10000).optional().default(0),
  status: statusEnum.optional().default("active"),
});

const updateSubCategorySchema = createSubCategorySchema.partial();

const toggleStatusSchema = z.object({
  status: statusEnum,
});

// Products
const productSpecSchema = z.object({
  key: z.string().trim().min(1, "Specification label is required").max(100),
  value: z.string().trim().min(1, "Specification value is required").max(500),
});

const createProductSchema = z.object({
  name: z.string().trim().min(2, "Product name must be at least 2 characters").max(180),
  slug: z.string().trim().max(200).optional(),
  productCode: z.string().trim().max(80).optional().default(""),
  description: z.string().trim().max(8000).optional().default(""),
  mainCategoryId: objectIdString,
  subCategoryId: objectIdString,
  images: z.array(imageUrlSchema).optional().default([]),
  specifications: z.array(productSpecSchema).optional().default([]),
  features: z.array(z.string().trim().min(1).max(300)).optional().default([]),
  price: z.coerce.number().min(0).nullable().optional().default(null),
  showPrice: z.boolean().optional().default(false),
  isFeatured: z.boolean().optional().default(false),
  status: statusEnum.optional().default("active"),
  displayOrder: z.coerce.number().int().min(0).optional().default(0),
});

const updateProductSchema = createProductSchema.partial();

// Leads
const createLeadSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(120).optional(),
  customerName: z.string().trim().min(2, "Please enter your full name").max(120).optional(),
  mobile: z.string().trim().min(10, "Please enter a valid 10-digit mobile number").max(20).optional(),
  customerMobile: z.string().trim().min(10, "Please enter a valid 10-digit mobile number").max(20).optional(),
  productSlug: z.string().trim().min(1).optional(),
  productId: objectIdString.optional(),
  consent: z.literal(true, {
    errorMap: () => ({ message: "Consent is required to submit your enquiry" }),
  }),
  source: z.string().trim().max(80).optional().default("website"),
}).refine((d) => Boolean(d.customerName || d.name), {
  message: "Please enter your full name",
  path: ["name"],
}).refine((d) => Boolean(d.customerMobile || d.mobile), {
  message: "Please enter a valid 10-digit mobile number",
  path: ["mobile"],
});

const updateLeadStatusSchema = z.object({
  status: z.enum(["New", "Contacted", "Follow-up", "Converted", "Lost"]),
});

const updateLeadNotesSchema = z.object({
  notes: z.string().trim().max(2000),
});

// Unified Settings (Site content + SMS + QR)
const updateSettingsSchema = z.object({
  companyName: z.string().trim().min(2).max(140).optional(),
  tagline: z.string().trim().max(300).optional(),
  logoUrl: optionalImageUrlSchema.optional(),
  heroBadge: z.string().trim().max(120).optional(),
  heroTitle: z.string().trim().min(4).max(240).optional(),
  heroSubtitle: z.string().trim().max(600).optional(),
  heroCtaText: z.string().trim().max(60).optional(),
  heroSecondaryCtaText: z.string().trim().max(60).optional(),
  heroImageUrl: optionalImageUrlSchema.optional(),
  introTitle: z.string().trim().max(200).optional(),
  introDescription: z.string().trim().max(1200).optional(),
  whyChooseUsTitle: z.string().trim().max(200).optional(),
  phone: z.string().trim().max(40).optional(),
  email: z.string().trim().email("Please enter a valid email address").optional(),
  address: z.string().trim().max(300).optional(),
  businessHours: z.string().trim().max(140).optional(),
  footerText: z.string().trim().max(500).optional(),
  notificationMobiles: z.array(z.string().trim().min(10).max(20)).optional(),
  smsEnabled: z.boolean().optional(),
  publicSiteUrl: z.string().trim().url("Public site URL must be valid").optional(),
  qrSource: z.string().trim().max(80).optional(),
});

module.exports = {
  loginSchema,
  changePasswordSchema,
  createMainCategorySchema,
  updateMainCategorySchema,
  createSubCategorySchema,
  updateSubCategorySchema,
  toggleStatusSchema,
  createProductSchema,
  updateProductSchema,
  createLeadSchema,
  updateLeadStatusSchema,
  updateLeadNotesSchema,
  updateSettingsSchema,
};
