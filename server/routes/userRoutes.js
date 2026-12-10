const router = require("express").Router();
const { requireAuth, requireAdmin } = require("../middleware/auth");
const c = require("../controllers/userController");

router.use(requireAuth, requireAdmin);

router.get("/", c.listUsers);
router.post("/", c.addUser);
router.put("/:id/password", c.resetPassword);
router.put("/:id/details", c.editDetails);
router.put("/:id", c.updateRole);
router.delete("/:id", c.deleteUser);

module.exports = router;