const express = require("express");
const {
  submitProgressReport,
  getMyReports,
  getReportsByRole,
  reviewProgressReport,
  resetReportEvaluation,
  downloadReportPdf,
} = require("../controllers/reportController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");
const { uploadReportDocs } = require("../middleware/uploadMiddleware");

const router = express.Router();

router.use(protect);

router.get("/my", authorizeRoles("scholar"), getMyReports);
router.get(
  "/",
  authorizeRoles("admin", "supervisor", "rac_member"),
  getReportsByRole
);

router.post(
  "/",
  authorizeRoles("scholar"),
  (req, res, next) => {
    uploadReportDocs.array("documents", 5)(req, res, (err) => {
      if (err) {
        return res.status(400).json({
          success: false,
          message: err.message || "File upload error",
        });
      }
      next();
    });
  },
  submitProgressReport
);

router.get(
  "/:id/pdf",
  authorizeRoles("scholar", "supervisor", "rac_member", "admin"),
  downloadReportPdf
);

router.put(
  "/:id/review",
  authorizeRoles("supervisor", "rac_member", "admin"),
  reviewProgressReport
);

router.put(
  "/:id/reset",
  authorizeRoles("admin"),
  resetReportEvaluation
);

module.exports = router;