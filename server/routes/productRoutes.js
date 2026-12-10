const router = require("express").Router();
const { requireAuth } = require("../middleware/auth");
const c = require("../controllers/productController");

router.use(requireAuth);
router.param("id", c.loadProduct);

router.get("/", c.listProducts);
router.post("/", c.createProduct);
router.get("/:id", c.getProduct);
router.put("/:id", c.updateProduct);
router.delete("/:id", c.archiveProduct);
router.post("/:id/restore", c.restoreProduct);
router.delete("/:id/delete", c.deleteProduct);
router.post("/:id/adjust", c.adjustProduct);

module.exports = router;