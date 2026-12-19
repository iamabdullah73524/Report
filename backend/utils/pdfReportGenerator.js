const PDFDocument = require("pdfkit");

const STATUS_LABELS = {
  draft: "Draft",
  submitted: "Submitted",
  resubmission_requested: "Resubmission Requested",
  supervisor_approved: "Supervisor Approved",
  rac_approved: "RAC Approved",
};

const ROLE_LABELS = {
  admin: "Admin / RAC",
  supervisor: "Supervisor",
  rac_member: "RAC Member",
  scholar: "Scholar",
};

const formatDate = (value) => {
  if (!value) return "-";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const streamRacProgressReportPdf = (res, report) => {
  const doc = new PDFDocument({
    size: "A4",
    margins: { top: 48, bottom: 48, left: 48, right: 48 },
  });

  const safeEnrollment = String(
    report.scholarProfile?.enrollmentNo || "Report"
  ).replace(/[^a-zA-Z0-9_-]/g, "_");
  const fileName = `RAC_Report_${safeEnrollment}_Sem${report.semester}.pdf`;

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);

  doc.pipe(res);

  const pageWidth =
    doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const leftX = doc.page.margins.left;

  const ensureSpace = (neededHeight = 60) => {
    if (doc.y + neededHeight > doc.page.height - doc.page.margins.bottom) {
      doc.addPage();
    }
  };

  const drawSectionHeading = (title) => {
    ensureSpace(34);
    doc.moveDown(0.6);
    doc
      .font("Helvetica-Bold")
      .fontSize(11.5)
      .fillColor("#1e3a8a")
      .text(title.toUpperCase(), leftX, doc.y);

    const lineY = doc.y + 3;
    doc
      .moveTo(leftX, lineY)
      .lineTo(leftX + pageWidth, lineY)
      .lineWidth(1)
      .strokeColor("#cbd5e1")
      .stroke();

    doc.moveDown(0.5);
    doc.fillColor("#0f172a");
  };

  const drawFieldRow = (label, value, fallback = "-") => {
    ensureSpace(24);
    doc
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .fillColor("#475569")
      .text(`${label}: `, leftX, doc.y, { continued: true });
    doc
      .font("Helvetica")
      .fontSize(10)
      .fillColor("#0f172a")
      .text(value && String(value).trim() ? String(value).trim() : fallback);
    doc.moveDown(0.2);
  };

  // Header Banner
  doc.rect(leftX, doc.y, pageWidth, 68).fillColor("#1e3a8a").fill();

  const bannerTop = doc.y + 12;
  doc
    .font("Helvetica-Bold")
    .fontSize(15)
    .fillColor("#ffffff")
    .text(
      "RESEARCH ADVISORY COMMITTEE (RAC) PROGRESS REPORT",
      leftX + 14,
      bannerTop,
      {
        width: pageWidth - 28,
        align: "center",
      }
    );

  doc
    .font("Helvetica")
    .fontSize(10)
    .fillColor("#dbeafe")
    .text(
      "Official PhD Doctoral Semester Evaluation & Research Record",
      leftX + 14,
      bannerTop + 22,
      {
        width: pageWidth - 28,
        align: "center",
      }
    );

  doc.y = bannerTop + 68;
  doc.moveDown(0.4);

  // 1. Scholar & Semester Metadata
  drawSectionHeading("1. Scholar & Semester Details");

  const scholarName = report.scholar?.name || "-";
  const scholarEmail = report.scholar?.email || "-";
  const department =
    report.scholarProfile?.department || report.scholar?.department || "-";
  const enrollmentNo = report.scholarProfile?.enrollmentNo || "-";
  const researchTitle = report.scholarProfile?.researchTitle || "-";
  const supervisorName = report.scholarProfile?.supervisor?.name || "-";
  const racNames =
    Array.isArray(report.scholarProfile?.racMembers) &&
    report.scholarProfile.racMembers.length > 0
      ? report.scholarProfile.racMembers.map((m) => m.name).join(", ")
      : "-";

  drawFieldRow("Scholar Name", scholarName);
  drawFieldRow("Scholar Email", scholarEmail);
  drawFieldRow("Department", department);
  drawFieldRow("Enrollment Number", enrollmentNo);
  drawFieldRow("Research Topic / Title", researchTitle);
  drawFieldRow(
    "Semester & Session",
    `Semester ${report.semester}${
      report.academicSession ? ` (${report.academicSession})` : ""
    }`
  );
  drawFieldRow("Report Status", STATUS_LABELS[report.status] || report.status);
  drawFieldRow("Submitted Date", formatDate(report.submittedAt));
  drawFieldRow("Research Supervisor", supervisorName);
  drawFieldRow("RAC Committee Members", racNames);

  // 2. Research Progress Summary
  drawSectionHeading("2. Research Progress & Work Done Summary");
  ensureSpace(40);
  doc
    .font("Helvetica")
    .fontSize(10)
    .fillColor("#0f172a")
    .text(report.workDoneSummary || "-", leftX, doc.y, {
      width: pageWidth,
      align: "left",
      lineGap: 3,
    });
  doc.moveDown(0.4);

  // 3. Publications & Next Semester Plan
  drawSectionHeading("3. Publications / Conferences & Next Semester Plan");
  drawFieldRow(
    "Publications / Conferences / Workshops",
    report.publicationsAndConferences || "None listed"
  );
  drawFieldRow(
    "Plan for Next Semester",
    report.nextSemesterPlan || "None listed"
  );

  // 4. Evaluation Summary
  drawSectionHeading("4. Supervisor & RAC Committee Evaluation");
  drawFieldRow(
    "Supervisor Remarks & Grade",
    report.supervisorRemarks
      ? `${report.supervisorRemarks}${
          report.supervisorGrade ? ` [Grade: ${report.supervisorGrade}]` : ""
        } (Reviewed: ${formatDate(report.supervisorReviewedAt)})`
      : "Pending supervisor review"
  );
  drawFieldRow(
    "RAC Committee Remarks & Grade",
    report.racRemarks
      ? `${report.racRemarks}${
          report.racGrade ? ` [Grade: ${report.racGrade}]` : ""
        } (Reviewed: ${formatDate(report.racReviewedAt)})`
      : "Pending RAC review"
  );

  if (
    Array.isArray(report.evaluationHistory) &&
    report.evaluationHistory.length > 0
  ) {
    doc.moveDown(0.3);
    doc
      .font("Helvetica-Bold")
      .fontSize(10)
      .fillColor("#1e293b")
      .text("Evaluation Log:", leftX, doc.y);
    doc.moveDown(0.25);

    report.evaluationHistory.forEach((entry, idx) => {
      ensureSpace(42);
      const reviewerLabel = `${entry.reviewer?.name || "Reviewer"} (${
        ROLE_LABELS[entry.reviewerRole] || entry.reviewerRole
      })`;
      const decisionLabel = STATUS_LABELS[entry.decision] || entry.decision;
      const gradePart = entry.grade ? ` | Grade: ${entry.grade}` : "";
      doc
        .font("Helvetica-Bold")
        .fontSize(9.5)
        .fillColor("#0f172a")
        .text(
          `${idx + 1}. ${reviewerLabel} - ${decisionLabel}${gradePart} (${formatDate(
            entry.reviewedAt
          )})`,
          leftX + 8,
          doc.y,
          { width: pageWidth - 8 }
        );
      if (entry.remarks) {
        doc
          .font("Helvetica")
          .fontSize(9.5)
          .fillColor("#334155")
          .text(`Remarks: ${entry.remarks}`, leftX + 18, doc.y, {
            width: pageWidth - 18,
          });
      }
      if (entry.committeeSummary) {
        doc
          .font("Helvetica")
          .fontSize(9)
          .fillColor("#475569")
          .text(
            `Committee Summary: ${entry.committeeSummary}`,
            leftX + 18,
            doc.y,
            { width: pageWidth - 18 }
          );
      }
      if (entry.meetingMinutes) {
        doc
          .font("Helvetica")
          .fontSize(9)
          .fillColor("#475569")
          .text(`Meeting Minutes: ${entry.meetingMinutes}`, leftX + 18, doc.y, {
            width: pageWidth - 18,
          });
      }
      doc.moveDown(0.35);
    });
  }

  // 5. RAC Meeting Minutes & Committee Summary
  drawSectionHeading("5. RAC Meeting Minutes & Committee Summary");
  drawFieldRow(
    "RAC Meeting Date",
    report.meetingDate ? formatDate(report.meetingDate) : "Not recorded"
  );
  drawFieldRow(
    "Committee Summary",
    report.committeeSummary || "Not recorded"
  );
  ensureSpace(45);
  doc
    .font("Helvetica-Bold")
    .fontSize(9.5)
    .fillColor("#475569")
    .text("Meeting Minutes:", leftX, doc.y);
  doc.moveDown(0.2);
  doc
    .font("Helvetica")
    .fontSize(10)
    .fillColor("#0f172a")
    .text(report.meetingMinutes || "Not recorded", leftX, doc.y, {
      width: pageWidth,
      align: "left",
      lineGap: 3,
    });
  doc.moveDown(0.4);

  // 6. Official Sign-off Block
  drawSectionHeading("6. Official Signatures & Verification");
  ensureSpace(75);
  doc.moveDown(1.4);

  const sigY = doc.y;
  const colWidth = pageWidth / 3 - 10;

  const drawSigLine = (x, titleText, subtitleText) => {
    doc
      .moveTo(x, sigY)
      .lineTo(x + colWidth, sigY)
      .lineWidth(0.8)
      .strokeColor("#475569")
      .stroke();
    doc
      .font("Helvetica-Bold")
      .fontSize(9.5)
      .fillColor("#0f172a")
      .text(titleText, x, sigY + 6, { width: colWidth, align: "center" });
    doc
      .font("Helvetica")
      .fontSize(8.5)
      .fillColor("#64748b")
      .text(subtitleText, x, sigY + 19, { width: colWidth, align: "center" });
  };

  drawSigLine(leftX, "PhD Scholar", scholarName);
  drawSigLine(leftX + colWidth + 15, "Research Supervisor", supervisorName);
  drawSigLine(
    leftX + (colWidth + 15) * 2,
    "RAC Chairperson / Admin",
    "RAC Committee"
  );

  doc.end();
};

module.exports = {
  streamRacProgressReportPdf,
};