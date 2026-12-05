const MainCategory = require("../../models/MainCategory");
const SubCategory = require("../../models/SubCategory");
const Lead = require("../../models/Lead");
const Product = require("../../models/Product");
const { sendSuccess } = require("../../utils/helpers");

async function getDashboard(req, res, next) {
  try {
    const days = Number(req.query.days || 30);
    const safeDays = Math.min(90, Math.max(7, days));
    const sinceDate = new Date();
    sinceDate.setDate(sinceDate.getDate() - safeDays + 1);
    sinceDate.setHours(0, 0, 0, 0);

    const [
      totalProducts,
      activeProducts,
      totalMainCategories,
      activeMainCategories,
      totalSubCategories,
      activeSubCategories,
      totalLeads,
      statusBreakdownRaw,
      recentEnquiries,
      mostInterestedProducts,
      enquiriesOverTimeRaw,
      failedSmsCount,
    ] = await Promise.all([
      Product.countDocuments(),
      Product.countDocuments({ status: "active" }),
      MainCategory.countDocuments(),
      MainCategory.countDocuments({ status: "active" }),
      SubCategory.countDocuments(),
      SubCategory.countDocuments({ status: "active" }),
      Lead.countDocuments(),
      Lead.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Lead.find().sort({ createdAt: -1 }).limit(8).lean(),
      Lead.aggregate([
        {
          $group: {
            _id: "$productId",
            productName: { $first: "$productNameSnapshot" },
            categoryName: { $first: "$categoryNameSnapshot" },
            count: { $sum: 1 },
          },
        },
        { $sort: { count: -1 } },
        { $limit: 8 },
      ]),
      Lead.aggregate([
        { $match: { createdAt: { $gte: sinceDate } } },
        {
          $group: {
            _id: {
              $dateToString: {
                format: "%Y-%m-%d",
                date: "$createdAt",
                timezone: "Asia/Kolkata",
              },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Lead.countDocuments({ smsStatus: "failed" }),
    ]);

    const statusCounts = {
      New: 0,
      Contacted: 0,
      "Follow-up": 0,
      Converted: 0,
      Lost: 0,
    };

    for (const row of statusBreakdownRaw) {
      if (row._id) statusCounts[row._id] = row.count;
    }

    return sendSuccess(res, {
      summary: {
        totalProducts,
        activeProducts,
        totalMainCategories,
        activeMainCategories,
        totalSubCategories,
        activeSubCategories,
        totalLeads,
        newLeads: statusCounts.New,
        contactedLeads: statusCounts.Contacted,
        followUpLeads: statusCounts["Follow-up"],
        convertedLeads: statusCounts.Converted,
        lostLeads: statusCounts.Lost,
        failedSmsCount,
      },
      recentEnquiries,
      mostInterestedProducts,
      enquiriesOverTime: enquiriesOverTimeRaw.map((item) => ({
        date: item._id,
        count: item.count,
      })),
    });
  } catch (error) {
    next(error);
  }
}

module.exports = { getDashboard };
