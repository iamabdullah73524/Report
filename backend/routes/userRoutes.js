const express = require("express");
const {
  getAllUsers,
  createUserByAdmin,
  updateUserByAdmin,
  toggleUserStatus,
} = require("../controllers/userController");
const { protect, authorizeRoles } = require("../middleware/authMiddleware");

const router = express.Router();

router.use(protect, authorizeRoles("admin"));

router.get("/", getAllUsers);
router.post("/", createUserByAdmin);
router.put("/:id", updateUserByAdmin);
router.patch("/:id/status", toggleUserStatus);

module.exports = router;