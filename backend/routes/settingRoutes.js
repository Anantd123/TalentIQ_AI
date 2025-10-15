// backend/routes/settingRoutes.js
const express = require("express");
const router = express.Router();
const ctrl = require("../controllers/settingController");

// NOTE:
// Some router/path-to-regexp implementations don't accept optional params like "/:key?"
// so we expose two explicit routes instead of a single optional one.

// GET root -> fetch default/global setting
router.get("/", ctrl.getSetting);

// GET by key -> fetch specific setting
router.get("/:key", ctrl.getSetting);

// PUT root -> update default/global setting
router.put("/", ctrl.updateSetting);

// PUT by key -> update specific setting
router.put("/:key", ctrl.updateSetting);

module.exports = router;
