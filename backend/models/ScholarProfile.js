const mongoose = require("mongoose");

const scholarProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Scholar user account is required"],
      unique: true,
    },
    enrollmentNo: {
      type: String,
      required: [true, "Enrollment / Roll number is required"],
      unique: true,
      uppercase: true,
      trim: true,
    },
    researchTitle: {
      type: String,
      required: [true, "Research title is required"],
      trim: true,
    },
    admissionDate: {
      type: Date,
      default: Date.now,
    },
    currentSemester: {
      type: Number,
      min: 1,
      max: 12,
      default: 1,
    },
    status: {
      type: String,
      enum: ["active", "submitted", "awarded", "on_leave"],
      default: "active",
    },
    supervisor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Assigned supervisor is required"],
    },
    racMembers: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
      },
    ],
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("ScholarProfile", scholarProfileSchema);
