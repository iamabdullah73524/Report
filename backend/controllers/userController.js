const User = require("../models/User");

const ALLOWED_ROLES = ["admin", "supervisor", "rac_member", "scholar"];

// @desc    Get all users (with optional role & search filter)
// @route   GET /api/users
// @access  Private (Admin only)
const getAllUsers = async (req, res) => {
  try {
    const { role, search } = req.query;
    const filter = {};

    if (role && ALLOWED_ROLES.includes(role)) {
      filter.role = role;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [{ name: regex }, { email: regex }, { department: regex }];
    }

    const users = await User.find(filter)
      .select("-password")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: users.length,
      users: users.map((u) => ({
        id: u._id,
        name: u.name,
        email: u.email,
        role: u.role,
        department: u.department,
        isActive: u.isActive,
        createdAt: u.createdAt,
      })),
    });
  } catch (error) {
    console.error("Get all users error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching users",
    });
  }
};

// @desc    Create a new university user account (Admin)
// @route   POST /api/users
// @access  Private (Admin only)
const createUserByAdmin = async (req, res) => {
  try {
    const { name, email, password, role, department } = req.body;

    if (!name || !email || !password || !role) {
      return res.status(400).json({
        success: false,
        message: "Name, email, password, and role are required",
      });
    }

    if (!ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role specified",
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: "Password must be at least 6 characters long",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const existingUser = await User.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: "A user with this email already exists",
      });
    }

    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role,
      department: department ? department.trim() : "",
    });

    return res.status(201).json({
      success: true,
      message: "User account created successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("Create user by admin error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while creating user",
    });
  }
};

// @desc    Update user details by Admin
// @route   PUT /api/users/:id
// @access  Private (Admin only)
const updateUserByAdmin = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, email, role, department, password } = req.body;

    const user = await User.findById(id).select("+password");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    if (!name || !name.trim() || !email || !email.trim()) {
      return res.status(400).json({
        success: false,
        message: "Name and email are required",
      });
    }

    if (role && !ALLOWED_ROLES.includes(role)) {
      return res.status(400).json({
        success: false,
        message: "Invalid role specified",
      });
    }

    if (String(req.user._id) === String(id) && role && role !== "admin") {
      return res.status(400).json({
        success: false,
        message: "You cannot remove your own admin role",
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    if (normalizedEmail !== user.email) {
      const emailTaken = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: id },
      });
      if (emailTaken) {
        return res.status(409).json({
          success: false,
          message: "Another account is already using this email",
        });
      }
      user.email = normalizedEmail;
    }

    user.name = name.trim();
    if (role) user.role = role;
    user.department =
      typeof department === "string" ? department.trim() : user.department;

    if (password && password.trim()) {
      if (password.trim().length < 6) {
        return res.status(400).json({
          success: false,
          message: "New password must be at least 6 characters long",
        });
      }
      user.password = password.trim();
    }

    await user.save();

    return res.status(200).json({
      success: true,
      message: "User details updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("Update user by admin error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while updating user",
    });
  }
};

// @desc    Activate or deactivate a user account
// @route   PATCH /api/users/:id/status
// @access  Private (Admin only)
const toggleUserStatus = async (req, res) => {
  try {
    const { id } = req.params;

    if (String(req.user._id) === String(id)) {
      return res.status(400).json({
        success: false,
        message: "You cannot deactivate your own admin account",
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.isActive =
      typeof req.body?.isActive === "boolean"
        ? req.body.isActive
        : !user.isActive;

    await user.save();

    return res.status(200).json({
      success: true,
      message: `User ${user.isActive ? "activated" : "deactivated"} successfully`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        isActive: user.isActive,
        createdAt: user.createdAt,
      },
    });
  } catch (error) {
    console.error("Toggle user status error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while updating user status",
    });
  }
};

module.exports = {
  getAllUsers,
  createUserByAdmin,
  updateUserByAdmin,
  toggleUserStatus,
};