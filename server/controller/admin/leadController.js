const ExcelJS = require("exceljs");
const mongoose = require("mongoose");
const Lead = require("../../models/Lead");
const { ApiError, sendSuccess, escapeRegex, dispatchSmsForLead } = require("../../utils/helpers");

function parseLeadFilters(query) {
  return {
    search: query.search ? String(query.search) : undefined,
    productId: query.productId ? String(query.productId) : undefined,
    mainCategoryId: query.mainCategoryId ? String(query.mainCategoryId) : undefined,
    subCategoryId: query.subCategoryId ? String(query.subCategoryId) : undefined,
    categoryId: query.categoryId ? String(query.categoryId) : undefined,
    status: query.status ? String(query.status) : undefined,
    from: query.from ? String(query.from) : undefined,
    to: query.to ? String(query.to) : undefined,
    sort: query.sort === "oldest" ? "oldest" : "newest",
    page: Number(query.page || 1),
    limit: Number(query.limit || 20),
  };
}

function buildLeadMongoFilter(filters) {
  const query = {};

  if (filters.productId && mongoose.Types.ObjectId.isValid(filters.productId)) {
    query.productId = new mongoose.Types.ObjectId(filters.productId);
  }
  if (filters.mainCategoryId && mongoose.Types.ObjectId.isValid(filters.mainCategoryId)) {
    query.mainCategoryId = new mongoose.Types.ObjectId(filters.mainCategoryId);
  }
  if (filters.subCategoryId && mongoose.Types.ObjectId.isValid(filters.subCategoryId)) {
    query.subCategoryId = new mongoose.Types.ObjectId(filters.subCategoryId);
  }
  if (filters.categoryId && mongoose.Types.ObjectId.isValid(filters.categoryId)) {
    const catObjId = new mongoose.Types.ObjectId(filters.categoryId);
    query.$and = query.$and || [];
    query.$and.push({ $or: [{ mainCategoryId: catObjId }, { subCategoryId: catObjId }] });
  }
  if (filters.status && filters.status !== "all") {
    query.status = filters.status;
  }

  if (filters.from || filters.to) {
    const dateRange = {};
    if (filters.from) dateRange.$gte = new Date(filters.from);
    if (filters.to) {
      const endDate = new Date(filters.to);
      if (/^\d{4}-\d{2}-\d{2}$/.test(filters.to)) {
        endDate.setHours(23, 59, 59, 999);
      }
      dateRange.$lte = endDate;
    }
    query.createdAt = dateRange;
  }

  if (filters.search && filters.search.trim()) {
    const trimmed = filters.search.trim();
    const regex = new RegExp(escapeRegex(trimmed), "i");
    const digitsOnly = trimmed.replace(/\D/g, "");

    const orClauses = [
      { customerName: regex },
      { customerMobile: regex },
      { productNameSnapshot: regex },
      { categoryNameSnapshot: regex },
    ];
    if (digitsOnly) {
      const digitsRegex = new RegExp(escapeRegex(digitsOnly), "i");
      orClauses.push({ customerMobile: digitsRegex });
    }
    query.$and = query.$and || [];
    query.$and.push({ $or: orClauses });
  }

  return query;
}

async function listAdminLeads(req, res, next) {
  try {
    const filters = parseLeadFilters(req.query);
    const page = Math.max(1, filters.page);
    const limit = Math.min(100, Math.max(1, filters.limit));
    const skip = (page - 1) * limit;

    const mongoFilter = buildLeadMongoFilter(filters);
    const sortOrder = filters.sort === "oldest" ? 1 : -1;

    const [items, total] = await Promise.all([
      Lead.find(mongoFilter).sort({ createdAt: sortOrder }).skip(skip).limit(limit).lean(),
      Lead.countDocuments(mongoFilter),
    ]);

    return sendSuccess(res, items, 200, undefined, {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
}

async function getAdminLeadById(req, res, next) {
  try {
    const lead = await Lead.findById(String(req.params.id))
      .populate("productId", "name slug productCode status")
      .populate("mainCategoryId", "name slug")
      .populate("subCategoryId", "name slug")
      .lean();

    if (!lead) {
      throw new ApiError(404, "Lead not found.", "LEAD_NOT_FOUND");
    }

    return sendSuccess(res, lead);
  } catch (error) {
    next(error);
  }
}

async function updateLeadStatus(req, res, next) {
  try {
    const lead = await Lead.findById(String(req.params.id));
    if (!lead) {
      throw new ApiError(404, "Lead not found.", "LEAD_NOT_FOUND");
    }

    lead.status = req.body.status;
    await lead.save();
    return sendSuccess(res, lead, 200, "Lead status updated");
  } catch (error) {
    next(error);
  }
}

async function updateLeadNotes(req, res, next) {
  try {
    const lead = await Lead.findById(String(req.params.id));
    if (!lead) {
      throw new ApiError(404, "Lead not found.", "LEAD_NOT_FOUND");
    }

    lead.notes = String(req.body.notes ?? "").trim();
    await lead.save();
    return sendSuccess(res, lead, 200, "Lead notes updated");
  } catch (error) {
    next(error);
  }
}

async function exportLeads(req, res, next) {
  try {
    const filters = parseLeadFilters(req.query);
    const mongoFilter = buildLeadMongoFilter(filters);
    const sortOrder = filters.sort === "oldest" ? 1 : -1;

    const leads = await Lead.find(mongoFilter).sort({ createdAt: sortOrder }).lean();

    const workbook = new ExcelJS.Workbook();
    workbook.creator = "Water Solutions Platform";
    workbook.created = new Date();

    const sheet = workbook.addWorksheet("Customer Leads", {
      views: [{ state: "frozen", ySplit: 1 }],
    });

    sheet.columns = [
      { header: "Customer Name", key: "customerName", width: 24 },
      { header: "Mobile Number", key: "mobile", width: 18 },
      { header: "Product Name", key: "productName", width: 28 },
      { header: "Category Name", key: "categoryName", width: 28 },
      { header: "Source", key: "source", width: 16 },
      { header: "Status", key: "status", width: 14 },
      { header: "Enquiry Date", key: "enquiryDate", width: 22 },
      { header: "SMS Status", key: "smsStatus", width: 14 },
      { header: "Admin Notes", key: "notes", width: 42 },
    ];

    const headerRow = sheet.getRow(1);
    headerRow.font = { bold: true, color: { argb: "FFFFFFFF" } };
    headerRow.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: { argb: "FF0F4C81" },
    };
    headerRow.alignment = { vertical: "middle", horizontal: "left" };
    headerRow.height = 24;

    for (const lead of leads) {
      const formattedDate = new Date(lead.createdAt).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });

      sheet.addRow({
        customerName: lead.customerName || "Unknown",
        mobile: lead.customerMobile ? `+91${lead.customerMobile}` : "",
        productName: lead.productNameSnapshot,
        categoryName: lead.categoryNameSnapshot,
        source: lead.source || "website",
        status: lead.status,
        enquiryDate: formattedDate,
        smsStatus: lead.smsStatus,
        notes: lead.notes || "",
      });
    }

    const arrayBuffer = await workbook.xlsx.writeBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const dateLabel = new Date().toISOString().slice(0, 10);
    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="water-solutions-leads-${dateLabel}.xlsx"`
    );
    return res.send(buffer);
  } catch (error) {
    next(error);
  }
}

async function listNotifications(req, res, next) {
  try {
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 20)));
    const skip = (page - 1) * limit;
    const status = req.query.status ? String(req.query.status) : undefined;
    const leadId = req.query.leadId ? String(req.query.leadId) : undefined;

    const filter = {};
    if (leadId && mongoose.Types.ObjectId.isValid(leadId)) {
      filter._id = new mongoose.Types.ObjectId(leadId);
    }
    if (status && status !== "all") {
      filter.smsStatus = status;
    }

    const [leads, total] = await Promise.all([
      Lead.find(filter).sort({ lastSmsAt: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
      Lead.countDocuments(filter),
    ]);

    const items = leads.map((lead) => ({
      _id: lead._id.toString(),
      customerName: lead.customerName,
      customerMobile: lead.customerMobile,
      productNameSnapshot: lead.productNameSnapshot,
      categoryNameSnapshot: lead.categoryNameSnapshot,
      leadStatus: lead.status,
      smsStatus: lead.smsStatus,
      smsError: lead.smsError || "",
      smsAttempts: lead.smsAttempts || 0,
      lastSmsAt: lead.lastSmsAt || lead.createdAt,
      createdAt: lead.createdAt,
    }));

    return sendSuccess(res, items, 200, undefined, {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (error) {
    next(error);
  }
}

async function retryNotification(req, res, next) {
  try {
    const lead = await Lead.findById(String(req.params.id));
    if (!lead) {
      throw new ApiError(404, "Lead notification record not found.", "NOTIFICATION_NOT_FOUND");
    }

    await dispatchSmsForLead(lead);

    const payload = {
      _id: lead._id.toString(),
      customerName: lead.customerName,
      customerMobile: lead.customerMobile,
      productNameSnapshot: lead.productNameSnapshot,
      smsStatus: lead.smsStatus,
      smsError: lead.smsError || "",
      smsAttempts: lead.smsAttempts || 1,
      lastSmsAt: lead.lastSmsAt || new Date(),
    };

    return sendSuccess(
      res,
      payload,
      200,
      lead.smsStatus === "sent"
        ? "SMS notification retried and delivered."
        : "SMS retry attempted, but delivery failed."
    );
  } catch (error) {
    next(error);
  }
}

module.exports = {
  listAdminLeads,
  getAdminLeadById,
  updateLeadStatus,
  updateLeadNotes,
  exportLeads,
  listNotifications,
  retryNotification,
};
