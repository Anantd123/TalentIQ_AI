// backend/controllers/settingController.js
const Setting = require("../models/Setting");

/**
 * GET /api/settings/:key
 */
exports.getSetting = async (req, res) => {
  try {
    const key = req.params.key || "global";
    const s = await Setting.findOne({ key }).lean();
    return res.json({ success: true, setting: s ? s.value : null });
  } catch (err) {
    console.error("getSetting error:", err);
    return res.status(500).json({ success: false, message: "Failed to fetch setting" });
  }
};

/**
 * PUT /api/settings/:key
 * body: { value: {...}, updatedBy? }
 */
exports.updateSetting = async (req, res) => {
  try {
    const key = req.params.key || "global";
    const { value, updatedBy } = req.body;
    if (!value || typeof value !== "object") {
      return res.status(400).json({ success: false, message: "value (object) required" });
    }
    const s = await Setting.findOneAndUpdate(
      { key },
      { value, updatedBy: updatedBy || "system" },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return res.json({ success: true, setting: s.value });
  } catch (err) {
    console.error("updateSetting error:", err);
    return res.status(500).json({ success: false, message: "Failed to update setting" });
  }
};
