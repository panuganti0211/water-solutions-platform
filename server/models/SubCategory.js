const mongoose = require("mongoose");

const subCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: "", trim: true, maxlength: 2000 },
    imageUrl: { type: String, default: "", trim: true },
    mainCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MainCategory",
      required: true,
      index: true,
    },
    displayOrder: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["active", "deactive"],
      default: "active",
      index: true,
    },
  },
  { timestamps: true }
);

subCategorySchema.index({ mainCategoryId: 1, status: 1, displayOrder: 1 });

module.exports = mongoose.model("SubCategory", subCategorySchema);
