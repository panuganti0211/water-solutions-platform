const { sendSuccess, getOrCreateSettings } = require("../../utils/helpers");

const DEFAULT_HIGHLIGHTS = [
  {
    title: "Multi-Stage Purification",
    description: "UV, UF, and RO solutions calibrated for borewell and municipal water.",
    icon: "Droplets",
  },
  {
    title: "Whole-Home Softening",
    description: "Protect appliances, plumbing, skin, and hair from hard-water scaling.",
    icon: "ShieldCheck",
  },
  {
    title: "Alkaline Ionization",
    description: "Precision titanium-platinum electrolysis for mineral-rich alkaline water.",
    icon: "Sparkles",
  },
];

const DEFAULT_WHY_CHOOSE_US = [
  {
    title: "Water Quality Consultation",
    description: "Site TDS & hardness guidance before recommending any system.",
    icon: "ClipboardCheck",
  },
  {
    title: "Authorised Installations",
    description: "Dedicated local technician setup and post-installation walkthrough.",
    icon: "Wrench",
  },
  {
    title: "Genuine Spares & AMC",
    description: "Long-term filter, resin, and membrane support without guesswork.",
    icon: "Award",
  },
  {
    title: "Direct Owner Follow-Up",
    description: "Fast callback from our product specialists—no automated call queues.",
    icon: "PhoneCall",
  },
];

async function getPublicWebsiteContent(_req, res, next) {
  try {
    const settings = await getOrCreateSettings();
    const s = settings.toObject ? settings.toObject() : settings;

    return sendSuccess(res, {
      ...s,
      highlights: DEFAULT_HIGHLIGHTS,
      whyChooseUs: DEFAULT_WHY_CHOOSE_US,
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { getPublicWebsiteContent };
