const mongoose = require("mongoose");

const settingsSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "global" },
    companyName: { type: String, default: "AquaVeda Water Solutions", trim: true },
    tagline: {
      type: String,
      default: "Pure Water Engineering for Modern Homes & Businesses",
      trim: true,
    },
    logoUrl: { type: String, default: "", trim: true },
    heroBadge: { type: String, default: "Engineered for Indian Water Conditions", trim: true },
    heroTitle: {
      type: String,
      default: "Intelligent Water Purification, Softening & Alkaline Ionization",
      trim: true,
    },
    heroSubtitle: {
      type: String,
      default:
        "Explore certified home water purifiers, automatic whole-house water softeners, and advanced alkaline ionizers. Compare specifications and request an instant callback.",
      trim: true,
    },
    heroCtaText: { type: String, default: "Explore Products", trim: true },
    heroSecondaryCtaText: { type: String, default: "Browse Categories", trim: true },
    heroImageUrl: { type: String, default: "", trim: true },
    introTitle: {
      type: String,
      default: "Water Treatment Tailored to Your Source Water",
      trim: true,
    },
    introDescription: {
      type: String,
      default:
        "From municipal water and high-TDS borewells to hard-water scaling and alkaline ionization, our catalogue delivers dependable treatment systems backed by dedicated local support.",
      trim: true,
    },
    whyChooseUsTitle: {
      type: String,
      default: "Why Homeowners & Facilities Choose Us",
      trim: true,
    },
    phone: { type: String, default: "+91 98765 43210", trim: true },
    email: { type: String, default: "enquiries@aquavedawater.example", trim: true },
    address: {
      type: String,
      default: "Plot 42, Industrial Water Tech Park, Bengaluru 560048",
      trim: true,
    },
    businessHours: { type: String, default: "Mon – Sat, 9:30 AM – 7:00 PM IST", trim: true },
    footerText: {
      type: String,
      default:
        "Independent water purification, softening, and ionization product catalogue & customer advisory platform.",
      trim: true,
    },
    notificationMobiles: { type: [String], default: [] },
    smsEnabled: { type: Boolean, default: true },
    publicSiteUrl: { type: String, default: "http://localhost:5173", trim: true },
    qrSource: { type: String, default: "printed-qr", trim: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Settings", settingsSchema);
