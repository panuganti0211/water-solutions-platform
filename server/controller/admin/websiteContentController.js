const Settings = require("../../models/Settings");
const { sendSuccess, getOrCreateSettings } = require("../../utils/helpers");

async function getWebsiteContent(_req, res, next) {
  try {
    const settings = await getOrCreateSettings();
    return sendSuccess(res, settings);
  } catch (error) {
    next(error);
  }
}

async function updateWebsiteContent(req, res, next) {
  try {
    await getOrCreateSettings();
    const updated = await Settings.findOneAndUpdate(
      { key: "global" },
      { $set: req.body },
      { new: true, runValidators: true }
    ).lean();

    return sendSuccess(res, updated, 200, "Website content updated successfully");
  } catch (error) {
    next(error);
  }
}

module.exports = { getWebsiteContent, updateWebsiteContent };
