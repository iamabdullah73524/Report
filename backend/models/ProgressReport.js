const mongoose = require("mongoose");

const attachmentSchema = new mongoose.Schema(
  {
    originalName: { type: String, required: true },
    fileName: { type: String, required: true },
    fileUrl: { type: String, required: true },
    mimeType: { type: String, default: "" },
    size: { type: Number, default: 0 },
  },
  { _id: false }
);

const evaluationLogSchema = new mongoose.Schema(
  {
    reviewer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    reviewerRole: {
      type: String,
      enum: ["supervisor", "rac_member", "admin"],
      required: true,
    },
    decision: {
      type: String,
      required: true,
      trim: true,
    },
    grade: {
      type: String,
      trim: true,
      default: "",
    },
    remarks: {
      type: String,
      trim: true,
      default: "",
    },
    meetingDate: {
      type: Date,
      default: null,
    },
    committeeSummary: {
      type: String,
      trim: true,
      default: "",
    },
    meetingMinutes: {
      type: String,
      trim: true,
      default: "",
    },
    reviewedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false }
);

const progressReportSchema = new mongoose.Schema(
  {
    scholarProfile: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "ScholarProfile",
      required: true,
    },
    scholarUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    semester: {
      type: Number,
      required: [true, "Semester number is required"],
      min: 1,
      max: 12,
    },
    academicSession: {
      type: String,
      trim: true,
      default: "",
    },
    workDoneSummary: {
      type: String,
      required: [true, "Research progress summary is required"],
      trim: true,
    },
    publicationsAndConferences: {
      type: String,
      trim: true,
      default: "",
    },
    nextSemesterPlan: {
      type: String,
      trim: true,
      default: "",
    },
    attachments: [attachmentSchema],
    status: {
      type: String,
      enum: [
        "draft",
        "submitted",
        "resubmission_requested",
        "supervisor_approved",
        "rac_approved",
      ],
      default: "submitted",
    },
    submittedAt: {
      type: Date,
      default: Date.now,
    },
    supervisorRemarks: {
      type: String,
      trim: true,
      default: "",
    },
    supervisorGrade: {
      type: String,
      trim: true,
      default: "",
    },
    supervisorReviewedAt: {
      type: Date,
      default: null,
    },
    racRemarks: {
      type: String,
      trim: true,
      default: "",
    },
    racGrade: {
      type: String,
      trim: true,
      default: "",
    },
    racReviewedAt: {
      type: Date,
      default: null,
    },
    meetingDate: {
      type: Date,
      default: null,
    },
    committeeSummary: {
      type: String,
      trim: true,
      default: "",
    },
    meetingMinutes: {
      type: String,
      trim: true,
      default: "",
    },
    evaluationHistory: [evaluationLogSchema],
  },
  {
    timestamps: true,
  }
);

progressReportSchema.index({ scholarProfile: 1, semester: 1 }, { unique: true });

module.exports = mongoose.model("ProgressReport", progressReportSchema);