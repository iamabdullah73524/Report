const ProgressReport = require("../models/ProgressReport");
const ScholarProfile = require("../models/ScholarProfile");

const REPORT_POPULATE = [
  {
    path: "scholarProfile",
    select: "enrollmentNo researchTitle currentSemester status supervisor racMembers",
    populate: [
      { path: "supervisor", select: "name email department" },
      { path: "racMembers", select: "name email department" },
    ],
  },
  {
    path: "scholarUser",
    select: "name email department",
  },
];

const formatReport = (doc) => ({
  id: doc._id,
  semester: doc.semester,
  academicSession: doc.academicSession,
  workDoneSummary: doc.workDoneSummary,
  publicationsAndConferences: doc.publicationsAndConferences,
  nextSemesterPlan: doc.nextSemesterPlan,
  attachments: doc.attachments || [],
  status: doc.status,
  submittedAt: doc.submittedAt,
  supervisorRemarks: doc.supervisorRemarks,
  racRemarks: doc.racRemarks,
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
  scholar: doc.scholarUser
    ? {
        id: doc.scholarUser._id,
        name: doc.scholarUser.name,
        email: doc.scholarUser.email,
        department: doc.scholarUser.department,
      }
    : null,
  scholarProfile: doc.scholarProfile
    ? {
        id: doc.scholarProfile._id,
        enrollmentNo: doc.scholarProfile.enrollmentNo,
        researchTitle: doc.scholarProfile.researchTitle,
        currentSemester: doc.scholarProfile.currentSemester,
        supervisor: doc.scholarProfile.supervisor || null,
        racMembers: doc.scholarProfile.racMembers || [],
      }
    : null,
});

// @desc    Create or update a scholar's semester progress report (Draft or Submit)
// @route   POST /api/reports
// @access  Private (Scholar only)
const submitProgressReport = async (req, res) => {
  try {
    const profile = await ScholarProfile.findOne({ user: req.user._id });
    if (!profile) {
      return res.status(400).json({
        success: false,
        message:
          "You must be enrolled by Admin with a Supervisor before submitting reports",
      });
    }

    const {
      semester,
      academicSession,
      workDoneSummary,
      publicationsAndConferences,
      nextSemesterPlan,
      action,
    } = req.body;

    const semNumber = Number(semester) || profile.currentSemester || 1;
    if (!workDoneSummary || !workDoneSummary.trim()) {
      return res.status(400).json({
        success: false,
        message: "Research progress summary is required",
      });
    }

    const targetStatus = action === "draft" ? "draft" : "submitted";

    const uploadedFiles = Array.isArray(req.files)
      ? req.files.map((file) => ({
          originalName: file.originalname,
          fileName: file.filename,
          fileUrl: `/uploads/reports/${file.filename}`,
          mimeType: file.mimetype,
          size: file.size,
        }))
      : [];

    let report = await ProgressReport.findOne({
      scholarProfile: profile._id,
      semester: semNumber,
    });

    if (report) {
      if (
        report.status !== "draft" &&
        report.status !== "resubmission_requested"
      ) {
        return res.status(400).json({
          success: false,
          message: `Semester ${semNumber} report is already ${report.status.replace(
            "_",
            " "
          )} and cannot be overwritten`,
        });
      }

      report.academicSession =
        typeof academicSession === "string"
          ? academicSession.trim()
          : report.academicSession;
      report.workDoneSummary = workDoneSummary.trim();
      report.publicationsAndConferences =
        typeof publicationsAndConferences === "string"
          ? publicationsAndConferences.trim()
          : report.publicationsAndConferences;
      report.nextSemesterPlan =
        typeof nextSemesterPlan === "string"
          ? nextSemesterPlan.trim()
          : report.nextSemesterPlan;
      if (uploadedFiles.length > 0) {
        report.attachments = [...report.attachments, ...uploadedFiles];
      }
      report.status = targetStatus;
      if (targetStatus === "submitted") {
        report.submittedAt = new Date();
      }

      await report.save();
    } else {
      report = await ProgressReport.create({
        scholarProfile: profile._id,
        scholarUser: req.user._id,
        semester: semNumber,
        academicSession: academicSession ? academicSession.trim() : "",
        workDoneSummary: workDoneSummary.trim(),
        publicationsAndConferences: publicationsAndConferences
          ? publicationsAndConferences.trim()
          : "",
        nextSemesterPlan: nextSemesterPlan ? nextSemesterPlan.trim() : "",
        attachments: uploadedFiles,
        status: targetStatus,
        submittedAt: targetStatus === "submitted" ? new Date() : undefined,
      });
    }

    const populated = await ProgressReport.findById(report._id).populate(
      REPORT_POPULATE
    );

    return res.status(201).json({
      success: true,
      message:
        targetStatus === "draft"
          ? `Semester ${semNumber} report saved as draft`
          : `Semester ${semNumber} progress report submitted successfully`,
      report: formatReport(populated),
    });
  } catch (error) {
    console.error("Submit progress report error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while saving progress report",
    });
  }
};

// @desc    Get logged-in scholar's progress reports
// @route   GET /api/reports/my
// @access  Private (Scholar only)
const getMyReports = async (req, res) => {
  try {
    const reports = await ProgressReport.find({ scholarUser: req.user._id })
      .populate(REPORT_POPULATE)
      .sort({ semester: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: reports.length,
      reports: reports.map(formatReport),
    });
  } catch (error) {
    console.error("Get my reports error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching your reports",
    });
  }
};

// @desc    Get progress reports visible to Admin, Supervisor, or RAC Member
// @route   GET /api/reports
// @access  Private (Admin, Supervisor, RAC Member)
const getReportsByRole = async (req, res) => {
  try {
    const query = {};

    if (req.user.role === "supervisor") {
      const assignedProfiles = await ScholarProfile.find({
        supervisor: req.user._id,
      }).select("_id");
      query.scholarProfile = { $in: assignedProfiles.map((p) => p._id) };
      query.status = { $ne: "draft" };
    } else if (req.user.role === "rac_member") {
      const panelProfiles = await ScholarProfile.find({
        racMembers: req.user._id,
      }).select("_id");
      query.scholarProfile = { $in: panelProfiles.map((p) => p._id) };
      query.status = { $ne: "draft" };
    } else if (req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Not authorized to view progress reports",
      });
    }

    const reports = await ProgressReport.find(query)
      .populate(REPORT_POPULATE)
      .sort({ submittedAt: -1, createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: reports.length,
      reports: reports.map(formatReport),
    });
  } catch (error) {
    console.error("Get reports by role error:", error);
    return res.status(500).json({
      success: false,
      message: "Server error while fetching progress reports",
    });
  }
};

module.exports = {
  submitProgressReport,
  getMyReports,
  getReportsByRole,
};