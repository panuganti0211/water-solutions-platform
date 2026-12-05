const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 180 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    productCode: { type: String, default: "", trim: true, maxlength: 80 },
    description: { type: String, default: "", trim: true, maxlength: 8000 },
    mainCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "MainCategory",
      required: true,
      index: true,
    },
    subCategoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "SubCategory",
      required: true,
      index: true,
    },
    images: { type: [String], default: [] },
    specifications: [
      {
        _id: false,
        key: { type: String, required: true, trim: true, maxlength: 120 },
        value: { type: String, required: true, trim: true, maxlength: 500 },
      },
    ],
    features: { type: [String], default: [] },
    price: { type: Number, min: 0, default: null },
    showPrice: { type: Boolean, default: false },
    isFeatured: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["active", "deactive"],
      default: "active",
      index: true,
    },
    displayOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

productSchema.index({ mainCategoryId: 1, subCategoryId: 1, status: 1, displayOrder: 1 });
productSchema.index({ status: 1, isFeatured: 1, displayOrder: 1 });

module.exports = mongoose.model("Product", productSchema);
