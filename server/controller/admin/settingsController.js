const QRCode = require("qrcode");
const env = require("../../config/env");
const Settings = require("../../models/Settings");
const {
  normalizeIndianMobile,
  sendSuccess,
  getOrCreateSettings,
} = require("../../utils/helpers");

function decorateSettingsResponse(settingsDoc) {
  const plain = settingsDoc.toObject ? settingsDoc.toObject() : settingsDoc;
  return {
    ...plain,
    msg91AuthKeyConfigured: Boolean(env.MSG91_AUTH_KEY),
    smsProvider: env.SMS_PROVIDER,
  };
}

async function buildPermanentQrDestination(sourceOverride) {
  const settings = await getOrCreateSettings();
  const baseUrl = (settings.publicSiteUrl || "http://localhost:5173").replace(/\/+$/, "");
  const url = new URL(`${baseUrl}/`);
  const chosenSource = sourceOverride !== undefined ? sourceOverride : settings.qrSource;

  if (chosenSource && chosenSource.trim()) {
    url.searchParams.set("source", chosenSource.trim());
  }

  return url.toString();
}

async function getSettings(_req, res, next) {
  try {
    const settings = await getOrCreateSettings();
    return sendSuccess(res, decorateSettingsResponse(settings));
  } catch (error) {
    next(error);
  }
}

async function updateSettings(req, res, next) {
  try {
    await getOrCreateSettings();
    const updateData = { ...req.body };

    if (req.body.notificationMobiles) {
      updateData.notificationMobiles = req.body.notificationMobiles.map(
        (num) => normalizeIndianMobile(num).tenDigit
      );
    }

    const updated = await Settings.findOneAndUpdate(
      { key: "global" },
      { $set: updateData },
      { new: true, runValidators: true }
    ).lean();

    return sendSuccess(
      res,
      decorateSettingsResponse(updated),
      200,
      "Settings updated successfully"
    );
  } catch (error) {
    next(error);
  }
}

async function getGeneralQrCode(req, res, next) {
  try {
    const sourceOverride =
      req.query.source !== undefined
        ? String(req.query.source)
        : req.query.campaign !== undefined
          ? String(req.query.campaign)
          : undefined;
    const destinationUrl = await buildPermanentQrDestination(sourceOverride);

    const [dataUrl, svg] = await Promise.all([
      QRCode.toDataURL(destinationUrl, {
        width: 512,
        margin: 2,
        color: { dark: "#0B3954", light: "#FFFFFF" },
        errorCorrectionLevel: "H",
      }),
      QRCode.toString(destinationUrl, {
        type: "svg",
        margin: 2,
        color: { dark: "#0B3954", light: "#FFFFFF" },
        errorCorrectionLevel: "H",
      }),
    ]);

    return sendSuccess(res, { destinationUrl, dataUrl, svg });
  } catch (error) {
    next(error);
  }
}

async function downloadGeneralQrCode(req, res, next) {
  try {
    const format = req.query.format === "svg" ? "svg" : "png";
    const sourceOverride =
      req.query.source !== undefined
        ? String(req.query.source)
        : req.query.campaign !== undefined
          ? String(req.query.campaign)
          : undefined;
    const destinationUrl = await buildPermanentQrDestination(sourceOverride);

    if (format === "svg") {
      const svg = await QRCode.toString(destinationUrl, {
        type: "svg",
        width: 1024,
        margin: 2,
        color: { dark: "#0B3954", light: "#FFFFFF" },
        errorCorrectionLevel: "H",
      });
      res.setHeader("Content-Type", "image/svg+xml");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="water-solutions-catalogue-qr.svg"'
      );
      return res.send(svg);
    }

    const pngBuffer = await QRCode.toBuffer(destinationUrl, {
      type: "png",
      width: 1024,
      margin: 2,
      color: { dark: "#0B3954", light: "#FFFFFF" },
      errorCorrectionLevel: "H",
    });

    res.setHeader("Content-Type", "image/png");
    res.setHeader(
      "Content-Disposition",
      'attachment; filename="water-solutions-catalogue-qr.png"'
    );
    return res.send(pngBuffer);
  } catch (error) {
    next(error);
  }
}

module.exports = {
  getSettings,
  updateSettings,
  getGeneralQrCode,
  downloadGeneralQrCode,
};
