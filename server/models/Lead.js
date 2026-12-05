const mongoose = require("mongoose");

const LEAD_STATUSES = ["New", "Contacted", "Follow-up", "Converted", "Lost"];

const leadSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true, trim: true, maxlength: 120, index: true },
    customerMobile: { type: String, required: true, trim: true, index: true },
    productId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    mainCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MainCategory",
      default: null,
      index: true,
    },
    subCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubCategory",
      default: null,
      index: true,
    },
    productNameSnapshot: { type: String, required: true, trim: true },
    categoryNameSnapshot: { type: String, required: true, trim: true },
    source: { type: String, default: "website", trim: true, maxlength: 80 },
    consent: {
      accepted: { type: Boolean, required: true },
      acceptedAt: { type: Date, required: true },
    },
    status: {
      type: String,
      enum: LEAD_STATUSES,
      default: "New",
      index: true,
    },
    notes: { type: String, default: "", trim: true, maxlength: 2000 },
    smsStatus: {
      type: String,
      enum: ["pending", "sent", "failed", "skipped"],
      default: "pending",
      index: true,
    },
    smsError: { type: String, default: "" },
    smsAttempts: { type: Number, default: 0 },
    lastSmsAt: { type: Date },
  },
  { timestamps: true }
);

leadSchema.index({ createdAt: -1 });
leadSchema.index({ status: 1, createdAt: -1 });
leadSchema.index({ customerMobile: 1, productId: 1, createdAt: -1 });

const Lead = mongoose.model("Lead", leadSchema);
Lead.LEAD_STATUSES = LEAD_STATUSES;

module.exports = Lead;
module.exports.LEAD_STATUSES = LEAD_STATUSES;
