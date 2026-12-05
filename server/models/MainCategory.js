const mongoose = require("mongoose");

const mainCategorySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 120 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, default: "", trim: true, maxlength: 2000 },
    imageUrl: { type: String, default: "", trim: true },
    displayOrder: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ["active", "deactive"],
      default: "active",
      index: true,
    },
    showOnHomepage: { type: Boolean, default: false },
  },
  { timestamps: true }
);

mainCategorySchema.index({ status: 1, showOnHomepage: 1, displayOrder: 1 });

module.exports = mongoose.model("MainCategory", mainCategorySchema);
