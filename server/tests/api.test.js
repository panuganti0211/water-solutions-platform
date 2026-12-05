const bcrypt = require("bcrypt");
const ExcelJS = require("exceljs");
const request = require("supertest");
const Admin = require("../models/Admin");
const Lead = require("../models/Lead");
const Product = require("../models/Product");
const Settings = require("../models/Settings");
const { seedInitialCatalogue } = require("../scripts/seed");
const { createApp } = require("../server");
const { resetSmsProvider, setSmsProviderForTesting } = require("../utils/helpers");

const app = createApp();

async function createAndLoginAdmin(emailSuffix = "main", status = "active") {
  const password = "StrongTestPassword!123";
  const passwordHash = await bcrypt.hash(password, 10);
  const email = `owner-${emailSuffix}@watertest.local`;
  const admin = await Admin.create({
    name: "Test Owner",
    email,
    passwordHash,
    status,
  });

  if (status !== "active") {
    return { admin, email, password };
  }

  const res = await request(app)
    .post("/api/v1/admin/auth/login")
    .send({ email, password });

  expect(res.status).toBe(200);
  return { token: res.body.data.token, email, admin };
}

describe("Water Solutions Platform MVC Backend API", () => {
  afterEach(() => {
    resetSmsProvider();
  });

  it("blocks unauthorized access and deactivated admin accounts", async () => {
    const res = await request(app).get("/api/v1/admin/leads");
    expect(res.status).toBe(401);

    const catRes = await request(app)
      .post("/api/v1/admin/main-categories")
      .send({ name: "Unauthorized Cat" });
    expect(catRes.status).toBe(401);

    const { email, password } = await createAndLoginAdmin("inactive", "deactive");
    const loginRes = await request(app)
      .post("/api/v1/admin/auth/login")
      .send({ email, password });
    expect(loginRes.status).toBe(403);
    expect(loginRes.body.code).toBe("ACCOUNT_DISABLED");
  });

  it("seeds initial Main Categories, Subcategories & Products and hides indicative prices publicly", async () => {
    await seedInitialCatalogue();

    const treeRes = await request(app).get("/api/v1/categories");
    expect(treeRes.status).toBe(200);
    expect(treeRes.body.data.length).toBe(3);

    const names = treeRes.body.data.map((c) => c.name);
    expect(names).toEqual([
      "Home Water Solutions",
      "Water Softeners",
      "Hydrolife Ionizer Machine",
    ]);

    const homeCat = treeRes.body.data[0];
    expect(homeCat.children.map((c) => c.name)).toEqual([
      "UV Water Purifiers",
      "RO Water Purifiers",
    ]);

    const hydrolifeRes = await request(app).get("/api/v1/products/hydrolife");
    expect(hydrolifeRes.status).toBe(200);
    expect(hydrolifeRes.body.data.product.showPrice).toBe(false);
    expect(hydrolifeRes.body.data.product.price).toBeNull();
  });

  it("enforces separate MainCategory/SubCategory ownership, dependency guards on permanent deletion, and active checks", async () => {
    const { token } = await createAndLoginAdmin();

    // Create Main Category 1 & Main Category 2
    const mc1 = await request(app)
      .post("/api/v1/admin/main-categories")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Commercial Systems", showOnHomepage: true });
    expect(mc1.status).toBe(201);

    const mc2 = await request(app)
      .post("/api/v1/admin/main-categories")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Industrial Plants", showOnHomepage: false });
    expect(mc2.status).toBe(201);

    // Create Subcategory under mc1
    const sc1 = await request(app)
      .post("/api/v1/admin/sub-categories")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Commercial RO", mainCategoryId: mc1.body.data._id });
    expect(sc1.status).toBe(201);

    // Mismatched MainCategory + SubCategory rejected on product creation
    const mismatchProd = await request(app)
      .post("/api/v1/admin/products")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Invalid Plant",
        mainCategoryId: mc2.body.data._id,
        subCategoryId: sc1.body.data._id,
      });
    expect(mismatchProd.status).toBe(400);
    expect(mismatchProd.body.code).toBe("SUBCATEGORY_MISMATCH");

    // Valid Product under mc1 + sc1
    const validProd = await request(app)
      .post("/api/v1/admin/products")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "PurePulse Commercial 250LPH",
        mainCategoryId: mc1.body.data._id,
        subCategoryId: sc1.body.data._id,
        images: ["/images/products/ro-purifier.svg"],
        specifications: [{ key: "Flow Rate", value: "250 LPH" }],
        features: ["Stainless steel skid"],
        price: 45000,
        showPrice: true,
        isFeatured: true,
      });
    expect(validProd.status).toBe(201);

    // Dependency guards on delete
    const delMainBlocked = await request(app)
      .delete(`/api/v1/admin/main-categories/${mc1.body.data._id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(delMainBlocked.status).toBe(409);

    const delSubBlocked = await request(app)
      .delete(`/api/v1/admin/sub-categories/${sc1.body.data._id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(delSubBlocked.status).toBe(409);

    // Deactivating SubCategory hides product publicly and blocks public enquiry
    await request(app)
      .patch(`/api/v1/admin/sub-categories/${sc1.body.data._id}/status`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "deactive" });

    const publicProdHidden = await request(app).get("/api/v1/products/purepulse-commercial-250lph");
    expect(publicProdHidden.status).toBe(404);

    const blockedEnquiry = await request(app).post("/api/v1/leads").send({
      name: "Amit Shah",
      mobile: "9876543210",
      productSlug: "purepulse-commercial-250lph",
      consent: true,
    });
    expect(blockedEnquiry.status).toBe(400);

    // Reactivate SubCategory -> product visible again
    await request(app)
      .patch(`/api/v1/admin/sub-categories/${sc1.body.data._id}/status`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "active" });

    // Deactivating parent MainCategory hides all child SubCategories and Products publicly
    await request(app)
      .patch(`/api/v1/admin/main-categories/${mc1.body.data._id}/status`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "deactive" });

    const subHiddenByParent = await request(app).get(`/api/v1/categories/${sc1.body.data.slug}`);
    expect(subHiddenByParent.status).toBe(404);

    const prodHiddenByParent = await request(app).get(
      "/api/v1/products/purepulse-commercial-250lph"
    );
    expect(prodHiddenByParent.status).toBe(404);

    const enquiryHiddenByParent = await request(app).post("/api/v1/leads").send({
      name: "Amit Shah",
      mobile: "9876543210",
      productSlug: "purepulse-commercial-250lph",
      consent: true,
    });
    expect(enquiryHiddenByParent.status).toBe(400);

    await request(app)
      .patch(`/api/v1/admin/main-categories/${mc1.body.data._id}/status`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "active" });

    const publicProdVisible = await request(app).get(
      "/api/v1/products/purepulse-commercial-250lph"
    );
    expect(publicProdVisible.status).toBe(200);
    expect(publicProdVisible.body.data.product.price).toBe(45000);

    // Permanent delete cascade in proper order: Product -> SubCategory -> MainCategory
    const delProd = await request(app)
      .delete(`/api/v1/admin/products/${validProd.body.data._id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(delProd.status).toBe(200);

    const delSubOk = await request(app)
      .delete(`/api/v1/admin/sub-categories/${sc1.body.data._id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(delSubOk.status).toBe(200);

    const delMainOk = await request(app)
      .delete(`/api/v1/admin/main-categories/${mc1.body.data._id}`)
      .set("Authorization", `Bearer ${token}`);
    expect(delMainOk.status).toBe(200);
  });

  it("saves flat Lead records, handles SMS failure + retry, duplicate cooldown, notes, and ExcelJS export", async () => {
    const { token } = await createAndLoginAdmin();
    await seedInitialCatalogue();

    await Settings.findOneAndUpdate(
      { key: "global" },
      { $set: { notificationMobiles: ["9876543210"], smsEnabled: true } },
      { upsert: true }
    );

    setSmsProviderForTesting({
      name: "mock-msg91",
      async send() {
        return {
          success: false,
          provider: "mock-msg91",
          errorMessage: "Simulated upstream timeout",
        };
      },
    });

    // Missing/false consent must be rejected
    const missingConsent = await request(app).post("/api/v1/leads").send({
      name: "Rahul Kumar",
      mobile: "+91 98765 43210",
      productSlug: "as2",
      consent: false,
      source: "printed-qr",
    });
    expect(missingConsent.status).toBe(400);

    const enquiry1 = await request(app).post("/api/v1/leads").send({
      name: "Rahul Kumar",
      mobile: "+91 98765 43210",
      productSlug: "as2",
      consent: true,
      source: "printed-qr",
    });
    expect(enquiry1.status).toBe(201);
    expect(enquiry1.body.data.smsStatus).toBe("failed");

    const savedLead = await Lead.findById(enquiry1.body.data.leadId).lean();
    expect(savedLead.customerName).toBe("Rahul Kumar");
    expect(savedLead.customerMobile).toBe("9876543210");
    expect(savedLead.consent.accepted).toBe(true);
    expect(savedLead.consent.acceptedAt).toBeInstanceOf(Date);
    expect(savedLead.smsError).toBe("Simulated upstream timeout");
    expect(savedLead.smsAttempts).toBe(1);

    // Duplicate cooldown enforced
    const duplicate = await request(app).post("/api/v1/leads").send({
      name: "Rahul Kumar",
      mobile: "9876543210",
      productSlug: "as2",
      consent: true,
    });
    expect(duplicate.status).toBe(429);
    expect(duplicate.body.code).toBe("DUPLICATE_RECENT_ENQUIRY");

    // Different product allowed
    const enquiry2 = await request(app).post("/api/v1/leads").send({
      name: "Rahul Kumar",
      mobile: "9876543210",
      productSlug: "hydrolife",
      consent: true,
      source: "website",
    });
    expect(enquiry2.status).toBe(201);

    // Retry failed SMS after provider recovers
    setSmsProviderForTesting({
      name: "mock-msg91",
      async send() {
        return { success: true, provider: "mock-msg91" };
      },
    });

    const logsRes = await request(app)
      .get("/api/v1/admin/notifications")
      .set("Authorization", `Bearer ${token}`)
      .query({ status: "failed" });
    expect(logsRes.status).toBe(200);
    expect(logsRes.body.data.length).toBeGreaterThanOrEqual(1);

    const retryRes = await request(app)
      .post(`/api/v1/admin/notifications/${logsRes.body.data[0]._id}/retry`)
      .set("Authorization", `Bearer ${token}`);
    expect(retryRes.status).toBe(200);
    expect(retryRes.body.data.smsStatus).toBe("sent");

    // Notes update + status update + ExcelJS export
    const leadsList = await request(app)
      .get("/api/v1/admin/leads")
      .set("Authorization", `Bearer ${token}`)
      .query({ search: "Rahul" });
    expect(leadsList.status).toBe(200);
    expect(leadsList.body.data.length).toBe(2);

    const firstLeadId = leadsList.body.data[0]._id;
    await request(app)
      .patch(`/api/v1/admin/leads/${firstLeadId}/notes`)
      .set("Authorization", `Bearer ${token}`)
      .send({ notes: "Called customer, TDS 950 ppm" });

    const statusRes = await request(app)
      .patch(`/api/v1/admin/leads/${firstLeadId}/status`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "Contacted" });
    expect(statusRes.status).toBe(200);

    const exportRes = await request(app)
      .get("/api/v1/admin/leads/export")
      .set("Authorization", `Bearer ${token}`)
      .query({ status: "Contacted" })
      .buffer(true)
      .parse((res, cb) => {
        const chunks = [];
        res.on("data", (c) => chunks.push(c));
        res.on("end", () => cb(null, Buffer.concat(chunks)));
      });

    expect(exportRes.status).toBe(200);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(exportRes.body);
    const sheet = workbook.getWorksheet("Customer Leads");
    expect(sheet).toBeDefined();
    expect(sheet.rowCount).toBe(2);
    expect(sheet.getRow(2).getCell(1).value).toBe("Rahul Kumar");
    expect(sheet.getRow(2).getCell(6).value).toBe("Contacted");
    expect(sheet.getRow(2).getCell(9).value).toBe("Called customer, TDS 950 ppm");
  });

  it("generates permanent general QR code in PNG and SVG formats and aggregates dashboard analytics", async () => {
    const { token } = await createAndLoginAdmin();
    await seedInitialCatalogue();

    const qrJson = await request(app)
      .get("/api/v1/admin/qr-codes")
      .set("Authorization", `Bearer ${token}`)
      .query({ source: "storefront-standee" });
    expect(qrJson.status).toBe(200);
    expect(qrJson.body.data.destinationUrl).toContain("source=storefront-standee");
    expect(qrJson.body.data.svg).toContain("<svg");

    const qrPng = await request(app)
      .get("/api/v1/admin/qr-codes/download")
      .set("Authorization", `Bearer ${token}`)
      .query({ format: "png" });
    expect(qrPng.status).toBe(200);
    expect(qrPng.headers["content-type"]).toContain("image/png");

    const dash = await request(app)
      .get("/api/v1/admin/dashboard")
      .set("Authorization", `Bearer ${token}`);
    expect(dash.status).toBe(200);
    expect(dash.body.data.summary.totalProducts).toBe(11);
    expect(dash.body.data.summary.totalMainCategories).toBe(3);
    expect(dash.body.data.summary.totalSubCategories).toBe(6);
    expect(await Product.countDocuments()).toBe(11);
  });

  it("saves enquiry with smsStatus='skipped' when SMS is disabled and enforces Cloudinary validation", async () => {
    const { token } = await createAndLoginAdmin();
    await seedInitialCatalogue();

    await Settings.findOneAndUpdate(
      { key: "global" },
      { $set: { smsEnabled: false } },
      { upsert: true }
    );

    const enquiry = await request(app).post("/api/v1/leads").send({
      name: "Meera Nair",
      mobile: "9876543299",
      productSlug: "as1",
      consent: true,
      source: "website",
    });
    expect(enquiry.status).toBe(201);
    expect(enquiry.body.data.smsStatus).toBe("skipped");

    const savedLead = await Lead.findById(enquiry.body.data.leadId).lean();
    expect(savedLead.smsStatus).toBe("skipped");
    expect(savedLead.consent.accepted).toBe(true);

    // Media status & file type validation
    const mediaStatus = await request(app)
      .get("/api/v1/admin/media/status")
      .set("Authorization", `Bearer ${token}`);
    expect(mediaStatus.status).toBe(200);
    expect(typeof mediaStatus.body.data.cloudinaryConfigured).toBe("boolean");

    const badFileRes = await request(app)
      .post("/api/v1/admin/media/upload")
      .set("Authorization", `Bearer ${token}`)
      .attach("image", Buffer.from("not an image"), {
        filename: "test.txt",
        contentType: "text/plain",
      });
    expect(badFileRes.status).toBe(400);
    expect(badFileRes.body.code).toBe("INVALID_FILE_TYPE");

    if (!mediaStatus.body.data.cloudinaryConfigured) {
      const validPngRes = await request(app)
        .post("/api/v1/admin/media/upload")
        .set("Authorization", `Bearer ${token}`)
        .attach("image", Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), {
          filename: "tiny.png",
          contentType: "image/png",
        });
      expect(validPngRes.status).toBe(503);
      expect(validPngRes.body.code).toBe("CLOUDINARY_NOT_CONFIGURED");
    }
  });
});
