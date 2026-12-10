const router = require("express").Router();
const { requireAuth } = require("../middleware/auth");
const c = require("../controllers/authController");

router.post("/login", c.login);
router.post("/register", c.register);
router.get("/me", requireAuth, c.getMe);
router.put("/me", requireAuth, c.updateProfile);
router.post("/logout", requireAuth, c.logout);

module.exports = router;