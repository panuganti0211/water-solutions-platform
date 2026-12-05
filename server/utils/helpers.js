const axios = require("axios");
const env = require("../config/env");
const Settings = require("../models/Settings");

class ApiError extends Error {
  constructor(statusCode, message, code = "API_ERROR", details) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}

function sendSuccess(res, data, statusCode = 200, message, meta) {
  return res.status(statusCode).json({
    success: true,
    ...(message ? { message } : {}),
    data,
    ...(meta ? { meta } : {}),
  });
}

function normalizeIndianMobile(raw) {
  const digits = String(raw || "").replace(/\D/g, "");
  let tenDigit = "";

  if (digits.length === 10) {
    tenDigit = digits;
  } else if (digits.length === 11 && digits.startsWith("0")) {
    tenDigit = digits.slice(1);
  } else if (digits.length === 12 && digits.startsWith("91")) {
    tenDigit = digits.slice(2);
  } else {
    throw new ApiError(
      400,
      "Please enter a valid 10-digit Indian mobile number.",
      "INVALID_MOBILE_NUMBER"
    );
  }

  if (!/^[6-9]\d{9}$/.test(tenDigit)) {
    throw new ApiError(
      400,
      "Indian mobile numbers must start with 6, 7, 8, or 9 and contain 10 digits.",
      "INVALID_MOBILE_NUMBER"
    );
  }

  return {
    tenDigit,
    e164: `+91${tenDigit}`,
    msg91Format: `91${tenDigit}`,
  };
}

function toSlug(input) {
  return String(input || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

async function generateUniqueSlug(baseText, existsCheck) {
  const base = toSlug(baseText) || "item";
  let candidate = base;
  let counter = 2;

  while (await existsCheck(candidate)) {
    candidate = `${base}-${counter}`;
    counter += 1;
  }

  return candidate;
}

function sanitizeNoSqlPayload(value) {
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeNoSqlPayload(item));
  }
  if (value !== null && typeof value === "object") {
    const cleanObj = {};
    for (const [key, val] of Object.entries(value)) {
      if (key.startsWith("$") || key.includes(".")) {
        continue;
      }
      cleanObj[key] = sanitizeNoSqlPayload(val);
    }
    return cleanObj;
  }
  return value;
}

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function formatEnquiryDate(date) {
  const months = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
  ];
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, "0");
  const month = months[d.getMonth()];
  const year = d.getFullYear();
  return `${day}-${month}-${year}`;
}

function buildEnquirySmsMessage({ customerName, customerMobile, productName, date }) {
  return [
    "New Customer Enquiry!",
    "",
    `Name: ${customerName}`,
    `Mobile: ${customerMobile}`,
    `Product: ${productName}`,
    `Date: ${formatEnquiryDate(date)}`,
    "",
    "Please contact the customer.",
  ].join("\n");
}

const defaultMsg91Provider = {
  name: "msg91",
  async send(req) {
    const authKey = env.MSG91_AUTH_KEY;
    const senderId = req.senderId || env.MSG91_SENDER_ID;
    const templateId = req.templateId || env.MSG91_TEMPLATE_ID;

    if (!authKey || !senderId || !templateId) {
      return {
        success: false,
        provider: "msg91",
        errorMessage:
          "MSG91 credentials are incomplete. Configure MSG91_AUTH_KEY, sender ID, and DLT template ID.",
      };
    }

    try {
      const response = await axios.post(
        "https://control.msg91.com/api/v5/flow/",
        {
          template_id: templateId,
          sender: senderId,
          short_url: "0",
          recipients: [
            {
              mobiles: req.recipientMobile,
              ...(req.variables ?? {}),
            },
          ],
        },
        {
          headers: {
            authkey: authKey,
            "content-type": "application/json",
          },
          timeout: 10000,
        }
      );

      const data = response.data;
      if (data && data.type === "error") {
        return {
          success: false,
          provider: "msg91",
          errorMessage: data.message || "MSG91 rejected the SMS request",
        };
      }

      return {
        success: true,
        provider: "msg91",
      };
    } catch (error) {
      const errMsg = axios.isAxiosError(error)
        ? error.response?.data?.message || error.message
        : error instanceof Error
          ? error.message
          : "Unknown MSG91 error";

      return {
        success: false,
        provider: "msg91",
        errorMessage: errMsg,
      };
    }
  },
};

let activeSmsProvider = defaultMsg91Provider;

function setSmsProviderForTesting(provider) {
  activeSmsProvider = provider;
}

function resetSmsProvider() {
  activeSmsProvider = defaultMsg91Provider;
}

async function getOrCreateSettings() {
  let settings = await Settings.findOne({ key: "global" });
  if (!settings) {
    const envMobiles = env.NOTIFICATION_MOBILES
      ? env.NOTIFICATION_MOBILES.split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    settings = await Settings.create({
      key: "global",
      notificationMobiles: envMobiles,
      smsEnabled: env.SMS_PROVIDER !== "disabled",
      publicSiteUrl: env.PUBLIC_SITE_URL,
    });
  }
  return settings;
}

async function resolveNotificationConfig() {
  const settings = await Settings.findOne({ key: "global" }).lean();
  const envMobiles = env.NOTIFICATION_MOBILES
    ? env.NOTIFICATION_MOBILES.split(",")
        .map((s) => s.trim())
        .filter(Boolean)
    : [];

  const mobiles =
    settings && settings.notificationMobiles.length > 0 ? settings.notificationMobiles : envMobiles;

  return {
    smsEnabled: settings ? settings.smsEnabled : env.SMS_PROVIDER !== "disabled",
    smsProvider: env.SMS_PROVIDER,
    senderId: env.MSG91_SENDER_ID || "",
    templateId: env.MSG91_TEMPLATE_ID || "",
    mobiles,
  };
}

async function dispatchSmsForLead(lead) {
  const config = await resolveNotificationConfig();
  const message = buildEnquirySmsMessage({
    customerName: lead.customerName,
    customerMobile: lead.customerMobile,
    productName: lead.productNameSnapshot,
    date: lead.createdAt || new Date(),
  });

  if (!config.smsEnabled || config.smsProvider === "disabled") {
    lead.smsStatus = "skipped";
    lead.smsError = "";
    lead.lastSmsAt = new Date();
    await lead.save();
    return "skipped";
  }

  let attempts = lead.smsAttempts || 0;

  if (config.mobiles.length === 0) {
    attempts += 1;
    lead.smsStatus = "failed";
    lead.smsError = "No entrepreneur notification mobile number is configured in Settings.";
    lead.smsAttempts = attempts;
    lead.lastSmsAt = new Date();
    await lead.save();
    return "failed";
  }

  let anySuccess = false;
  let lastError = "";

  for (const rawTarget of config.mobiles) {
    let recipientFormatted = rawTarget;
    try {
      recipientFormatted = normalizeIndianMobile(rawTarget).msg91Format;
    } catch {
      attempts += 1;
      lastError = `Invalid notification mobile number configured: ${rawTarget}`;
      continue;
    }

    const result = await activeSmsProvider.send({
      recipientMobile: recipientFormatted,
      message,
      senderId: config.senderId,
      templateId: config.templateId,
      variables: {
        name: lead.customerName,
        mobile: lead.customerMobile,
        product: lead.productNameSnapshot,
        date: formatEnquiryDate(lead.createdAt || new Date()),
      },
    });

    attempts += 1;

    if (result.success) {
      anySuccess = true;
      lastError = "";
    } else {
      lastError = result.errorMessage || "SMS delivery failed";
    }
  }

  const finalStatus = anySuccess ? "sent" : "failed";
  lead.smsStatus = finalStatus;
  lead.smsError = finalStatus === "sent" ? "" : lastError;
  lead.smsAttempts = attempts;
  lead.lastSmsAt = new Date();
  await lead.save();
  return finalStatus;
}

module.exports = {
  ApiError,
  sendSuccess,
  normalizeIndianMobile,
  toSlug,
  generateUniqueSlug,
  sanitizeNoSqlPayload,
  escapeRegex,
  formatEnquiryDate,
  buildEnquirySmsMessage,
  getOrCreateSettings,
  dispatchSmsForLead,
  setSmsProviderForTesting,
  resetSmsProvider,
};
