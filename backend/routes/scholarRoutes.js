const express = require("express");
const {
  enrollScholar,
  getScholarsByRole,
  getMyScholarProfile,
  updateScholarMapping,
} = require("../controllers/scholarController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect);

router.get("/me", authorizeRoles("scholar"), getMyScholarProfile);
router.get(
  "/",
  authorizeRoles("admin", "supervisor", "rac_member"),
  getScholarsByRole
);
router.post("/", authorizeRoles("admin"), enrollScholar);
router.put("/:id", authorizeRoles("admin"), updateScholarMapping);

module.exports = router;