const router = require("express").Router();
const { requireAuth } = require("../middleware/auth");
const { listActivities } = require("../controllers/activityController");

router.get("/", requireAuth, listActivities);

module.exports = router;