const ScholarProfile = require("../models/ScholarProfile");
const User = require("../models/User");

const POPULATE_FIELDS = [
  { path: "user", select: "name email department isActive role" },
  { path: "supervisor", select: "name email department isActive role" },
  { path: "racMembers", select: "name email department isActive role" },
];

const formatProfile = (doc) => ({
  id: doc._id,
  enrollmentNo: doc.enrollmentNo,
  researchTitle: doc.researchTitle,
  admissionDate: doc.admissionDate,
  currentSemester: doc.currentSemester,
  status: doc.status,
  scholar: doc.user
    ? {
        id: doc.user._id,
        name: doc.user.name,
        email: doc.user.email,
        department: doc.user.department,
        isActive: doc.user.isActive,
      }
    : null,
  supervisor: doc.supervisor
    ? {
        id: doc.supervisor._id,
        name: doc.supervisor.name,
        email: doc.supervisor.email,
        department: doc.supervisor.department,
      }
    : null,
  racMembers: Array.isArray(doc.racMembers)
    ? doc.racMembers.map((m) => ({
        id: m._id,
        name: m.name,
        email: m.email,
        department: m.department,
      }))
    : [],
  createdAt: doc.createdAt,
});

// Helper to validate scholar, supervisor, and RAC member user roles
const validateAssignments = async ({
  scholarUserId,
  supervisorId,
  racMemberIds,
}) => {
  if (scholarUserId) {
    const scholarUser = await User.findById(scholarUserId);
    if (!scholarUser || scholarUser.role !== "scholar") {
      return "Selected user must have the 'scholar' role";
    }
  }

  const supervisorUser = await User.findById(supervisorId);
  if (!supervisorUser || supervisorUser.role !== "supervisor") {
    return "Assigned supervisor must have the 'supervisor' role";
  }

  if (Array.isArray(racMemberIds) && racMemberIds.length > 0) {
    const uniqueIds = [...new Set(racMemberIds.map(String))];
    const racUsers = await User.find({
      _id: { $in: uniqueIds },
      role: "rac_member",
    });
    if (racUsers.length !== uniqueIds.length) {
      return "All selected RAC committee members must have the 'rac_member' role";
    }
  }

  return null;
};

// @desc    Enroll a PhD scholar & map Supervisor + RAC committee
// @route   POST /api/scholars
// @access  Private (Admin only)
const enrollScholar = async (req, res) => {
  try {
    const {
      scholarUserId,
      enrollmentNo,
      researchTitle,
      admissionDate,
      currentSemester,
      supervisorId,
      racMemberIds = [],
    } = req.body;

    if (!scholarUserId || !enrollmentNo || !researchTitle || !supervisorId) {
      return res.status(400).json({
        success: false,
        message:
          "Scholar account, enrollment number, research title, and supervisor are required",
      });
    }

    const validationError = await validateAssignments({
      scholarUserId,
      supervisorId,
      racMemberIds,
    });
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    const alreadyEnrolled = await ScholarProfile.findOne({
      user: scholarUserId,
    });
    if (alreadyEnrolled) {
      return res.status(409).json({
        success: false,
        message: "This scholar already has an active enrollment profile",
      });
    }

    const normalizedEnrollment = enrollmentNo.toUpperCase().trim();
    const duplicateRoll = await ScholarProfile.findOne({
      enrollmentNo: normalizedEnrollment,
    });
    if (duplicateRoll) {
      return res.status(409).json({
        success: false,
        message: "Enrollment number already exists",
      });
    }

    const uniqueRacIds = [...new Set((racMemberIds || []).map(String))];

    const created = await ScholarProfile.create({
      user: scholarUserId,
      enrollmentNo: normalizedEnrollment,
      researchTitle: researchTitle.trim(),
      admissionDate: admissionDate || Date.now(),
      currentSemester: Number(currentSemester) || 1,
      supervisor: supervisorId,
      racMembers: uniqueRacIds,
    });

    const populated = await ScholarProfile.findById(created._id).populate(
      POPULATE_FIELDS,
    );

    return res.status(201).json({
      success: true,
      message: "Scholar enrolled and committee mapped successfully",
      profile: formatProfile(populated),
    });
  } catch (error) {
    console.error("Enroll scholar error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while enrolling scholar",
    });
  }
};

// @desc    Get scholars list based on logged-in user's role
// @route   GET /api/scholars
// @access  Private (Admin, Supervisor, RAC Member)
const getScholarsByRole = async (req, res) => {
  try {
    const filter = {};

    if (req.user.role === "supervisor") {
      filter.supervisor = req.user._id;
    } else if (req.user.role === "rac_member") {
      filter.racMembers = req.user._id;
    } else if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Not authorized to view scholar directory",
      });
    }

    const profiles = await ScholarProfile.find(filter)
      .populate(POPULATE_FIELDS)
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: profiles.length,
      scholars: profiles.map(formatProfile),
    });
  } catch (error) {
    console.error("Get scholars error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching scholar records",
    });
  }
};

// @desc    Get logged-in scholar's own academic profile & committee
// @route   GET /api/scholars/me
// @access  Private (Scholar)
const getMyScholarProfile = async (req, res) => {
  try {
    const profile = await ScholarProfile.findOne({
      user: req.user._id,
    }).populate(POPULATE_FIELDS);

    if (!profile) {
      return res.status(200).json({
        success: true,
        profile: null,
        message: "Academic enrollment profile not assigned yet by Admin.",
      });
    }

    return res.status(200).json({
      success: true,
      profile: formatProfile(profile),
    });
  } catch (error) {
    console.error("Get my scholar profile error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching your scholar profile",
    });
  }
};

// @desc    Update scholar enrollment details or Supervisor / RAC mapping
// @route   PUT /api/scholars/:id
// @access  Private (Admin only)
const updateScholarMapping = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      enrollmentNo,
      researchTitle,
      currentSemester,
      status,
      supervisorId,
      racMemberIds,
    } = req.body;

    const profile = await ScholarProfile.findById(id);
    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Scholar enrollment record not found",
      });
    }

    const nextSupervisorId = supervisorId || profile.supervisor;
    const nextRacIds = Array.isArray(racMemberIds)
      ? [...new Set(racMemberIds.map(String))]
      : profile.racMembers;

    const validationError = await validateAssignments({
      supervisorId: nextSupervisorId,
      racMemberIds: nextRacIds,
    });
    if (validationError) {
      return res.status(400).json({ success: false, message: validationError });
    }

    if (enrollmentNo && enrollmentNo.trim()) {
      const normalizedEnrollment = enrollmentNo.toUpperCase().trim();
      if (normalizedEnrollment !== profile.enrollmentNo) {
        const duplicateRoll = await ScholarProfile.findOne({
          enrollmentNo: normalizedEnrollment,
          _id: { $ne: id },
        });
        if (duplicateRoll) {
          return res.status(409).json({
            success: false,
            message: "Enrollment number already in use",
          });
        }
        profile.enrollmentNo = normalizedEnrollment;
      }
    }

    if (researchTitle && researchTitle.trim()) {
      profile.researchTitle = researchTitle.trim();
    }
    if (currentSemester) {
      profile.currentSemester = Number(currentSemester);
    }
    if (status) {
      profile.status = status;
    }

    profile.supervisor = nextSupervisorId;
    profile.racMembers = nextRacIds;

    await profile.save();

    const populated = await ScholarProfile.findById(profile._id).populate(
      POPULATE_FIELDS,
    );

    return res.status(200).json({
      success: true,
      message: "Scholar academic profile & committee updated successfully",
      profile: formatProfile(populated),
    });
  } catch (error) {
    console.error("Update scholar mapping error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while updating scholar mapping",
    });
  }
};

module.exports = {
  enrollScholar,
  getScholarsByRole,
  getMyScholarProfile,
  updateScholarMapping,
};
