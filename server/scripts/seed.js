const mongoose = require("mongoose");
const { connectToDb, disconnectDatabase } = require("../config/db");
const MainCategory = require("../models/MainCategory");
const SubCategory = require("../models/SubCategory");
const Product = require("../models/Product");
const { getOrCreateSettings } = require("../utils/helpers");

async function seedInitialCatalogue() {
  const targetDbName = mongoose.connection.name || "unknown";
  console.log(`Target database for seed: ${targetDbName}`);

  await getOrCreateSettings();

  const existingCount = await MainCategory.countDocuments();
  if (existingCount > 0) {
    console.log("Catalogue already contains main categories. Skipping duplicate seed.");
    return;
  }

  // Main Category 1: Home Water Solutions
  const homeSolutions = await MainCategory.create({
    name: "Home Water Solutions",
    slug: "home-water-solutions",
    description:
      "Point-of-use drinking water purifiers engineered to remove microbial, chemical, and dissolved impurities for safe, great-tasting water at home.",
    imageUrl: "/images/categories/home-water-solutions.svg",
    displayOrder: 1,
    status: "active",
    showOnHomepage: true,
  });

  // Subcategories under Home Water Solutions
  const uvPurifiers = await SubCategory.create({
    name: "UV Water Purifiers",
    slug: "uv-water-purifiers",
    description:
      "Ultraviolet purification systems ideal for low-TDS municipal supply water, retaining essential natural minerals while eliminating bacteria and viruses.",
    mainCategoryId: homeSolutions._id,
    imageUrl: "/images/categories/uv-purifiers.svg",
    displayOrder: 1,
    status: "active",
  });

  const roPurifiers = await SubCategory.create({
    name: "RO Water Purifiers",
    slug: "ro-water-purifiers",
    description:
      "Multi-stage Reverse Osmosis purifiers designed for borewell, tanker, and high-TDS water sources with mineral retention technology.",
    mainCategoryId: homeSolutions._id,
    imageUrl: "/images/categories/ro-purifiers.svg",
    displayOrder: 2,
    status: "active",
  });

  // Main Category 2: Water Softeners
  const waterSofteners = await MainCategory.create({
    name: "Water Softeners",
    slug: "water-softeners",
    description:
      "Ion-exchange resin softeners that remove excess calcium and magnesium hardness to protect bathroom fittings, geysers, appliances, skin, and hair.",
    imageUrl: "/images/categories/water-softeners.svg",
    displayOrder: 2,
    status: "active",
    showOnHomepage: true,
  });

  const autoSofteners = await SubCategory.create({
    name: "Automatic Water Softeners",
    slug: "automatic-water-softeners",
    description:
      "Whole-home and commercial ion-exchange softeners with automated timed or metered regeneration.",
    mainCategoryId: waterSofteners._id,
    imageUrl: "/images/categories/water-softeners.svg",
    displayOrder: 1,
    status: "active",
  });

  const pointOfUseSofteners = await SubCategory.create({
    name: "Point-of-Use Softeners",
    slug: "point-of-use-softeners",
    description:
      "Compact zero-electricity softeners for individual bathrooms, showers, and geyser inlet lines.",
    mainCategoryId: waterSofteners._id,
    imageUrl: "/images/products/bathroom-softener.svg",
    displayOrder: 2,
    status: "active",
  });

  // Main Category 3: Hydrolife Ionizer Machine
  const hydrolifeIonizer = await MainCategory.create({
    name: "Hydrolife Ionizer Machine",
    slug: "hydrolife-ionizer-machine",
    description:
      "Advanced hydrogen-rich alkaline water ionizers delivering customizable pH levels for drinking, cooking, and wellness.",
    imageUrl: "/images/categories/hydrolife-ionizer.svg",
    displayOrder: 3,
    status: "active",
    showOnHomepage: true,
  });

  const countertopIonizers = await SubCategory.create({
    name: "Countertop Ionizers",
    slug: "countertop-ionizers",
    description: "Display alkaline ionizers for easy kitchen countertop setup and pH selection.",
    mainCategoryId: hydrolifeIonizer._id,
    imageUrl: "/images/products/hydrolife.svg",
    displayOrder: 1,
    status: "active",
  });

  const underSinkIonizers = await SubCategory.create({
    name: "Under-the-Sink Ionizers",
    slug: "under-the-sink-ionizers",
    description: "Concealed under-counter ionizer units with digital countertop smart faucets.",
    mainCategoryId: hydrolifeIonizer._id,
    imageUrl: "/images/products/hydrolife-undersink.svg",
    displayOrder: 2,
    status: "active",
  });

  // Seed initial products across all Main & Sub Categories
  await Product.insertMany([
    {
      name: "AquaShield UV Pro",
      slug: "aquashield-uv-pro",
      productCode: "UV-PRO-01",
      mainCategoryId: homeSolutions._id,
      subCategoryId: uvPurifiers._id,
      description:
        "Designed for urban municipal supply, AquaShield UV Pro combines sediment filtration, activated carbon adsorption, and high-intensity UV-C disinfection to deliver microbiologically safe drinking water while preserving natural minerals.",
      images: ["/images/products/uv-purifier.svg"],
      specifications: [
        { key: "Purification Technology", value: "Sediment + Carbon + UV-C + UF" },
        { key: "Recommended Input TDS", value: "Up to 300 ppm" },
        { key: "Flow Rate", value: "2 Litres / Minute" },
        { key: "UV Lamp Power", value: "11W Quartz Sleeve" },
        { key: "Mounting Type", value: "Wall-mounted / Countertop" },
      ],
      features: [
        "Zero water wastage during purification",
        "Retains essential natural calcium and magnesium minerals",
        "Smart UV fail-safe auto shut-off alert",
        "Compact food-grade ABS enclosure",
      ],
      price: null,
      showPrice: false,
      isFeatured: true,
      status: "active",
      displayOrder: 1,
    },
    {
      name: "AquaShield UV Storage 7L",
      slug: "aquashield-uv-storage-7l",
      productCode: "UV-ST-07",
      mainCategoryId: homeSolutions._id,
      subCategoryId: uvPurifiers._id,
      description:
        "Built for uninterrupted access even during power cuts, featuring a hygienic food-grade 7L SS 304 storage tank and multi-stage carbon polishing.",
      images: ["/images/products/uv-purifier.svg"],
      specifications: [
        { key: "Storage Capacity", value: "7 Litres (SS 304 Tank)" },
        { key: "Purification Stages", value: "5 Stages (Pre-filter, Carbon, UV, Post-Carbon)" },
        { key: "Power Consumption", value: "25 Watts" },
      ],
      features: [
        "Detachable stainless steel storage tank for easy sanitization",
        "LED indicators for purification and tank-full status",
        "Child-safe dispensing tap",
      ],
      price: null,
      showPrice: false,
      isFeatured: false,
      status: "active",
      displayOrder: 2,
    },
    {
      name: "MineralPlus RO + UV + Alkaline",
      slug: "mineralplus-ro-uv-alkaline",
      productCode: "RO-MP-08",
      mainCategoryId: homeSolutions._id,
      subCategoryId: roPurifiers._id,
      description:
        "Engineered for challenging Indian borewell and tanker water, MineralPlus RO combines a high-rejection RO membrane with UV disinfection and a mineral-balancer cartridge so every glass stays crisp and balanced.",
      images: ["/images/products/ro-purifier.svg"],
      specifications: [
        { key: "Purification Technology", value: "RO + UV + UF + Mineral Enhancer" },
        { key: "Max Input TDS", value: "Up to 2000 ppm" },
        { key: "Storage Tank", value: "8 Litres" },
        { key: "Purification Capacity", value: "15 Litres / Hour" },
        { key: "Dimensions (W x D x H)", value: "380 x 260 x 510 mm" },
      ],
      features: [
        "High water recovery membrane reduces reject water",
        "Balanced alkaline & essential mineral infusion",
        "Auto-flush membrane protection extends cartridge life",
        "Filter replacement indicator",
      ],
      price: null,
      showPrice: false,
      isFeatured: true,
      status: "active",
      displayOrder: 1,
    },
    {
      name: "PureFlow Under-Sink RO 10L",
      slug: "pureflow-under-sink-ro-10l",
      productCode: "RO-US-10",
      mainCategoryId: homeSolutions._id,
      subCategoryId: roPurifiers._id,
      description:
        "Keep kitchen counters clutter-free with PureFlow Under-Sink RO. Features a pressurized 10L hydropneumatic tank for fast dispensing right at your sink.",
      images: ["/images/products/ro-purifier.svg"],
      specifications: [
        { key: "Installation Type", value: "Under-the-Sink" },
        { key: "Pressurized Tank", value: "10 Litres" },
        { key: "Max Input TDS", value: "Up to 2000 ppm" },
        { key: "Booster Pump", value: "24V DC Heavy Duty" },
      ],
      features: [
        "Sleek countertop faucet included",
        "High flow rate from pressurized tank",
        "Supports refrigerator water line connection",
      ],
      price: null,
      showPrice: false,
      isFeatured: false,
      status: "active",
      displayOrder: 2,
    },
    {
      name: "AS1",
      slug: "as1",
      productCode: "WS-AS1",
      mainCategoryId: waterSofteners._id,
      subCategoryId: autoSofteners._id,
      description:
        "The AS1 automatic softener uses high-capacity food-grade cation exchange resin to eliminate scaling caused by hard borewell or municipal water, protecting washing machines, geysers, and bath fittings.",
      images: ["/images/products/water-softener.svg"],
      specifications: [
        { key: "Model", value: "AS1" },
        { key: "Resin Volume", value: "12 Litres (Food-Grade Cation)" },
        { key: "Suitable Household", value: "1–2 Bathrooms / Dedicated Appliance Line" },
        { key: "Max Flow Rate", value: "1,200 LPH" },
        { key: "Regeneration", value: "Automatic Time / Volume Control" },
      ],
      features: [
        "Compact footprint fits easily in utility balconies",
        "Prevents white scale stains on tiles and faucets",
        "Low salt consumption per regeneration cycle",
      ],
      price: null,
      showPrice: false,
      isFeatured: true,
      status: "active",
      displayOrder: 1,
    },
    {
      name: "AS2",
      slug: "as2",
      productCode: "WS-AS2",
      mainCategoryId: waterSofteners._id,
      subCategoryId: autoSofteners._id,
      description:
        "AS2 delivers continuous soft water across your home, extending geyser heating-element life, keeping showerheads scale-free, and helping soaps lather effortlessly.",
      images: ["/images/products/water-softener.svg"],
      specifications: [
        { key: "Model", value: "AS2" },
        { key: "Resin Volume", value: "25 Litres" },
        { key: "Suitable Household", value: "2–3 Bathrooms (3–5 Residents)" },
        { key: "Max Flow Rate", value: "2,000 LPH" },
        { key: "Max Input Hardness", value: "Up to 1000 ppm as CaCO3" },
      ],
      features: [
        "Digital LCD valve with programmable regeneration",
        "Bypass valve built in for uninterrupted supply",
        "Corrosion-resistant FRP pressure vessel",
      ],
      price: null,
      showPrice: false,
      isFeatured: true,
      status: "active",
      displayOrder: 2,
    },
    {
      name: "AS3",
      slug: "as3",
      productCode: "WS-AS3",
      mainCategoryId: waterSofteners._id,
      subCategoryId: autoSofteners._id,
      description:
        "Designed for larger homes with higher daily water consumption, AS3 handles high-hardness borewell water reliably with smart metered regeneration.",
      images: ["/images/products/water-softener.svg"],
      specifications: [
        { key: "Model", value: "AS3" },
        { key: "Resin Volume", value: "40 Litres" },
        { key: "Suitable Household", value: "3–4 Bathrooms / Independent Villas" },
        { key: "Max Flow Rate", value: "3,000 LPH" },
        { key: "Control Valve", value: "Metered Automatic Brine Valve" },
      ],
      features: [
        "Volume-based regeneration saves salt and water",
        "Supports overhead tank or booster pump lines",
        "Heavy-duty brine tank with safety float",
      ],
      price: null,
      showPrice: false,
      isFeatured: false,
      status: "active",
      displayOrder: 3,
    },
    {
      name: "AS6",
      slug: "as6",
      productCode: "WS-AS6",
      mainCategoryId: waterSofteners._id,
      subCategoryId: autoSofteners._id,
      description:
        "AS6 provides industrial-strength softening capacity for multi-floor residences, boutique hotels, salons, and commercial buildings requiring high peak flow rates.",
      images: ["/images/products/water-softener.svg"],
      specifications: [
        { key: "Model", value: "AS6" },
        { key: "Resin Volume", value: "75 Litres" },
        { key: "Suitable For", value: "5+ Bathrooms / Small Commercial Sites" },
        { key: "Max Flow Rate", value: "5,000 LPH" },
        { key: "Operating Pressure", value: "1.5 – 6.0 bar" },
      ],
      features: [
        "High-flow multiport control valve",
        "Protects heat pumps, chillers, and solar water heaters",
        "Engineered for continuous heavy-duty operation",
      ],
      price: null,
      showPrice: false,
      isFeatured: false,
      status: "active",
      displayOrder: 4,
    },
    {
      name: "Bathroom Water Softener",
      slug: "bathroom-water-softener",
      productCode: "WS-BATH-01",
      mainCategoryId: waterSofteners._id,
      subCategoryId: pointOfUseSofteners._id,
      description:
        "Ideal for rented apartments or single bathrooms where central plumbing modification is not feasible. Connects easily to your geyser or shower inlet.",
      images: ["/images/products/bathroom-softener.svg"],
      specifications: [
        { key: "Application", value: "Single Bathroom / Geyser & Shower Line" },
        { key: "Mounting", value: "Wall-mounted Compact Unit" },
        { key: "Electricity Required", value: "No (Zero-power operation)" },
        { key: "Regeneration", value: "Manual Table Salt / Tablet Recharge" },
      ],
      features: [
        "Requires zero electricity and minimal plumbing",
        "Reduces hair fall and dry skin caused by hard water",
        "Easy DIY brine regeneration",
      ],
      price: null,
      showPrice: false,
      isFeatured: false,
      status: "active",
      displayOrder: 5,
    },
    {
      name: "Hydrolife",
      slug: "hydrolife",
      productCode: "HL-STD-01",
      mainCategoryId: hydrolifeIonizer._id,
      subCategoryId: countertopIonizers._id,
      description:
        "Hydrolife transforms purified drinking water into antioxidant-rich, micro-clustered alkaline water using medical-grade platinum-coated titanium electrolysis plates. Offers selectable pH modes for drinking, cooking, beauty care, and sanitization.",
      images: ["/images/products/hydrolife.svg"],
      specifications: [
        { key: "Installation Type", value: "Countertop Display Unit" },
        { key: "pH Range", value: "3.5 – 10.5 (Multi-level)" },
        { key: "ORP Potential", value: "Up to -650 mV (Source dependent)" },
        { key: "Electrode Material", value: "Platinum-Coated Titanium Plates" },
        { key: "Auto Cleaning", value: "Self-Cleaning Electrolysis Cycle" },
      ],
      features: [
        "Touch-panel pH & ORP level selection",
        "Dissolved molecular hydrogen generation",
        "Built-in pre-filtration cartridge life monitor",
        "Voice and LCD status alerts",
      ],
      price: 309000,
      showPrice: false,
      isFeatured: true,
      status: "active",
      displayOrder: 1,
    },
    {
      name: "Hydrolife Under-the-Sink",
      slug: "hydrolife-under-the-sink",
      productCode: "HL-UTS-02",
      mainCategoryId: hydrolifeIonizer._id,
      subCategoryId: underSinkIonizers._id,
      description:
        "Designed for modern modular kitchens, Hydrolife Under-the-Sink places the ionization chamber cleanly beneath your counter while giving full pH, ORP, and temperature control directly from an elegant countertop smart faucet.",
      images: ["/images/products/hydrolife-undersink.svg"],
      specifications: [
        { key: "Installation Type", value: "Under-the-Sink with Digital Faucet" },
        { key: "pH Range", value: "3.5 – 10.5 (Multi-level)" },
        { key: "Electrode Material", value: "Platinum-Coated Titanium Plates" },
        { key: "Faucet Control", value: "Full Digital Touch Interface" },
        { key: "Power Supply", value: "230V AC, 50Hz" },
      ],
      features: [
        "Space-saving under-counter installation",
        "Designer digital control faucet on the sink",
        "Automatic plate reversal cleaning",
        "Supports pre-RO / UF input conditioning",
      ],
      price: 340000,
      showPrice: false,
      isFeatured: true,
      status: "active",
      displayOrder: 2,
    },
  ]);

  console.log("Seeded initial Main Categories, Subcategories, and Products successfully.");
}

if (require.main === module) {
  connectToDb()
    .then(() => seedInitialCatalogue())
    .then(() => disconnectDatabase())
    .catch(async (error) => {
      console.error("Seed failed:", error);
      await disconnectDatabase();
      process.exit(1);
    });
}

module.exports = { seedInitialCatalogue };
