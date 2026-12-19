const ProgressReport = require("../models/ProgressReport");
const ScholarProfile = require("../models/ScholarProfile");
const { streamRacProgressReportPdf } = require("../utils/pdfReportGenerator");

const REPORT_POPULATE = [
  {
    path: "scholarProfile",
    select:
      "enrollmentNo researchTitle currentSemester status supervisor racMembers department",
    populate: [
      { path: "supervisor", select: "name email department" },
      { path: "racMembers", select: "name email department" },
    ],
  },
  {
    path: "scholarUser",
    select: "name email department",
  },
  {
    path: "evaluationHistory.reviewer",
    select: "name email role department",
  },
];

const parseOptionalDate = (value) => {
  if (!value) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
};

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
  supervisorRemarks: doc.supervisorRemarks || "",
  supervisorGrade: doc.supervisorGrade || "",
  supervisorReviewedAt: doc.supervisorReviewedAt || null,
  racRemarks: doc.racRemarks || "",
  racGrade: doc.racGrade || "",
  racReviewedAt: doc.racReviewedAt || null,
  meetingDate: doc.meetingDate || null,
  committeeSummary: doc.committeeSummary || "",
  meetingMinutes: doc.meetingMinutes || "",
  evaluationHistory: Array.isArray(doc.evaluationHistory)
    ? doc.evaluationHistory.map((entry) => ({
        reviewer: entry.reviewer
          ? {
              id: entry.reviewer._id,
              name: entry.reviewer.name,
              email: entry.reviewer.email,
              role: entry.reviewer.role,
              department: entry.reviewer.department,
            }
          : null,
        reviewerRole: entry.reviewerRole,
        decision: entry.decision,
        grade: entry.grade || "",
        remarks: entry.remarks || "",
        meetingDate: entry.meetingDate || null,
        committeeSummary: entry.committeeSummary || "",
        meetingMinutes: entry.meetingMinutes || "",
        reviewedAt: entry.reviewedAt,
      }))
    : [],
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
        department: doc.scholarProfile.department || "",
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

// @desc    Evaluate / review a scholar's submitted progress report
// @route   PUT /api/reports/:id/review
// @access  Private (Supervisor, RAC Member, Admin)
const reviewProgressReport = async (req, res) => {
  try {
    const { id } = req.params;
    const {
      decision,
      grade,
      remarks,
      meetingDate,
      committeeSummary,
      meetingMinutes,
    } = req.body;

    const report = await ProgressReport.findById(id).populate(
      "scholarProfile",
      "supervisor racMembers"
    );
    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Semester progress report not found",
      });
    }

    if (report.status === "draft") {
      return res.status(400).json({
        success: false,
        message: "Cannot evaluate a report that is still in draft state",
      });
    }

    const cleanRemarks = typeof remarks === "string" ? remarks.trim() : "";
    const cleanGrade = typeof grade === "string" ? grade.trim() : "";
    const cleanSummary =
      typeof committeeSummary === "string" ? committeeSummary.trim() : "";
    const cleanMinutes =
      typeof meetingMinutes === "string" ? meetingMinutes.trim() : "";
    const parsedMeetingDate = parseOptionalDate(meetingDate);

    if (!cleanRemarks) {
      return res.status(400).json({
        success: false,
        message: "Evaluation remarks are required",
      });
    }

    const userRole = req.user.role;
    const userIdStr = String(req.user._id);

    if (userRole === "supervisor") {
      const assignedSupId = String(report.scholarProfile?.supervisor || "");
      if (assignedSupId !== userIdStr) {
        return res.status(403).json({
          success: false,
          message:
            "You are not the assigned supervisor for this scholar's report",
        });
      }

      if (!["supervisor_approved", "resubmission_requested"].includes(decision)) {
        return res.status(400).json({
          success: false,
          message:
            "Supervisor decision must be 'supervisor_approved' or 'resubmission_requested'",
        });
      }

      report.status = decision;
      report.supervisorRemarks = cleanRemarks;
      if (cleanGrade) {
        report.supervisorGrade = cleanGrade;
      }
      report.supervisorReviewedAt = new Date();
    } else if (userRole === "rac_member" || userRole === "admin") {
      if (userRole === "rac_member") {
        const racIds = (report.scholarProfile?.racMembers || []).map(String);
        if (!racIds.includes(userIdStr)) {
          return res.status(403).json({
            success: false,
            message:
              "You are not assigned to this scholar's RAC committee panel",
          });
        }
      }

      if (
        ![
          "rac_approved",
          "supervisor_approved",
          "resubmission_requested",
        ].includes(decision)
      ) {
        return res.status(400).json({
          success: false,
          message:
            "RAC / Admin decision must be 'rac_approved', 'supervisor_approved', or 'resubmission_requested'",
        });
      }

      report.status = decision;
      report.racRemarks = cleanRemarks;
      if (cleanGrade) {
        report.racGrade = cleanGrade;
      }
      report.racReviewedAt = new Date();

      if (parsedMeetingDate) {
        report.meetingDate = parsedMeetingDate;
      } else if (decision === "rac_approved" && !report.meetingDate) {
        report.meetingDate = new Date();
      }
      if (committeeSummary !== undefined) {
        report.committeeSummary = cleanSummary;
      }
      if (meetingMinutes !== undefined) {
        report.meetingMinutes = cleanMinutes;
      }
    } else {
      return res.status(403).json({
        success: false,
        message: "Not authorized to evaluate progress reports",
      });
    }

    const effectiveMeetingDate =
      parsedMeetingDate ||
      (userRole === "rac_member" || userRole === "admin"
        ? report.meetingDate
        : null);
    const effectiveSummary =
      committeeSummary !== undefined ? cleanSummary : report.committeeSummary || "";
    const effectiveMinutes =
      meetingMinutes !== undefined ? cleanMinutes : report.meetingMinutes || "";

    const newEntry = {
      reviewer: req.user._id,
      reviewerRole: userRole,
      decision,
      grade: cleanGrade,
      remarks: cleanRemarks,
      meetingDate: effectiveMeetingDate,
      committeeSummary: effectiveSummary,
      meetingMinutes: effectiveMinutes,
      reviewedAt: new Date(),
    };

    report.evaluationHistory = report.evaluationHistory.filter(
      (entry) =>
        !(
          String(entry.reviewer) === userIdStr &&
          entry.reviewerRole === userRole
        )
    );
    report.evaluationHistory.push(newEntry);

    await report.save();

    const populated = await ProgressReport.findById(report._id).populate(
      REPORT_POPULATE
    );

    return res.status(200).json({
      success: true,
      message: "Evaluation recorded and report status updated successfully",
      report: formatReport(populated),
    });
  } catch (error) {
    console.error("Review progress report error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while recording evaluation",
    });
  }
};

// @desc    Reset evaluation & approvals on a report back to submitted
// @route   PUT /api/reports/:id/reset
// @access  Private (Admin only)
const resetReportEvaluation = async (req, res) => {
  try {
    const report = await ProgressReport.findById(req.params.id);
    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Semester progress report not found",
      });
    }

    if (report.status === "draft") {
      return res.status(400).json({
        success: false,
        message: "Draft reports do not have evaluations to reset",
      });
    }

    report.status = "submitted";
    report.supervisorRemarks = "";
    report.supervisorGrade = "";
    report.supervisorReviewedAt = null;
    report.racRemarks = "";
    report.racGrade = "";
    report.racReviewedAt = null;
    report.meetingDate = null;
    report.committeeSummary = "";
    report.meetingMinutes = "";
    report.evaluationHistory = [];

    await report.save();

    const populated = await ProgressReport.findById(report._id).populate(
      REPORT_POPULATE
    );

    return res.status(200).json({
      success: true,
      message: "Evaluation and approvals reset to Submitted successfully",
      report: formatReport(populated),
    });
  } catch (error) {
    console.error("Reset report evaluation error:", error);
    return res.status(500).json({
      success: false,
      message: error.message || "Server error while resetting evaluation",
    });
  }
};

// @desc    Download official RAC progress report as PDF
// @route   GET /api/reports/:id/pdf
// @access  Private (Scholar owner, Assigned Supervisor, RAC Member, Admin)
const downloadReportPdf = async (req, res) => {
  try {
    const report = await ProgressReport.findById(req.params.id).populate(
      REPORT_POPULATE
    );

    if (!report) {
      return res.status(404).json({
        success: false,
        message: "Semester progress report not found",
      });
    }

    const userRole = req.user.role;
    const userIdStr = String(req.user._id);

    if (userRole === "scholar") {
      if (String(report.scholarUser?._id || report.scholarUser) !== userIdStr) {
        return res.status(403).json({
          success: false,
          message: "Not authorized to download another scholar's report PDF",
        });
      }
    } else if (userRole === "supervisor") {
      const supId = String(
        report.scholarProfile?.supervisor?._id ||
          report.scholarProfile?.supervisor ||
          ""
      );
      if (supId !== userIdStr) {
        return res.status(403).json({
          success: false,
          message: "You are not the assigned supervisor for this report",
        });
      }
    } else if (userRole === "rac_member") {
      const racIds = (report.scholarProfile?.racMembers || []).map((m) =>
        String(m._id || m)
      );
      if (!racIds.includes(userIdStr)) {
        return res.status(403).json({
          success: false,
          message: "You are not assigned to this scholar's RAC panel",
        });
      }
    } else if (userRole !== "admin") {
      return res.status(403).json({
        success: false,
        message: "Not authorized to download this report PDF",
      });
    }

    streamRacProgressReportPdf(res, formatReport(report));
  } catch (error) {
    console.error("Download report PDF error:", error);
    if (!res.headersSent) {
      return res.status(500).json({
        success: false,
        message: error.message || "Server error while generating PDF report",
      });
    }
  }
};

module.exports = {
  submitProgressReport,
  getMyReports,
  getReportsByRole,
  reviewProgressReport,
  resetReportEvaluation,
  downloadReportPdf,
};