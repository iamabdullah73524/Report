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
    margins: { top: 38, bottom: 38, left: 44, right: 44 },
  });

  const safeEnrollment = String(
    report.scholarProfile?.enrollmentNo || "Report",
  ).replace(/[^a-zA-Z0-9_-]/g, "_");
  const fileName = `RAC_Report_${safeEnrollment}_Sem${report.semester}.pdf`;

  res.setHeader("Content-Type", "application/pdf");
  res.setHeader("Content-Disposition", `attachment; filename="${fileName}"`);

  doc.pipe(res);

  const pageWidth =
    doc.page.width - doc.page.margins.left - doc.page.margins.right;
  const leftX = doc.page.margins.left;

  const ensureSpace = (neededHeight = 36) => {
    if (doc.y + neededHeight > doc.page.height - doc.page.margins.bottom) {
      doc.addPage();
    }
  };

  const drawSectionHeading = (title) => {
    ensureSpace(26);
    doc.moveDown(0.5);
    doc
      .font("Helvetica-Bold")
      .fontSize(10.2)
      .fillColor("#1e3a8a")
      .text(title.toUpperCase(), leftX, doc.y);

    const lineY = doc.y + 2.5;
    doc
      .moveTo(leftX, lineY)
      .lineTo(leftX + pageWidth, lineY)
      .lineWidth(0.85)
      .strokeColor("#cbd5e1")
      .stroke();

    doc.moveDown(0.38);
    doc.fillColor("#0f172a");
  };

  const drawFieldRow = (label, value, fallback = "-") => {
    ensureSpace(18);
    doc
      .font("Helvetica-Bold")
      .fontSize(8.9)
      .fillColor("#475569")
      .text(`${label}: `, leftX, doc.y, { continued: true });
    doc
      .font("Helvetica")
      .fontSize(9.2)
      .fillColor("#0f172a")
      .text(value && String(value).trim() ? String(value).trim() : fallback, {
        lineGap: 1.5,
      });
    doc.moveDown(0.14);
  };

  // Header Banner
  const bannerY = doc.y;
  doc.rect(leftX, bannerY, pageWidth, 56).fillColor("#1e3a8a").fill();

  doc
    .font("Helvetica-Bold")
    .fontSize(13.2)
    .fillColor("#ffffff")
    .text(
      "RESEARCH ADVISORY COMMITTEE (RAC) PROGRESS REPORT",
      leftX + 12,
      bannerY + 10,
      {
        width: pageWidth - 24,
        align: "center",
      },
    );

  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor("#dbeafe")
    .text(
      "Official PhD Doctoral Semester Evaluation & Research Record",
      leftX + 12,
      bannerY + 31,
      {
        width: pageWidth - 24,
        align: "center",
      },
    );

  doc.y = bannerY + 64;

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
    }`,
  );
  drawFieldRow("Report Status", STATUS_LABELS[report.status] || report.status);
  drawFieldRow("Submitted Date", formatDate(report.submittedAt));
  drawFieldRow("Research Supervisor", supervisorName);
  drawFieldRow("RAC Committee Members", racNames);

  // 2. Research Progress Summary
  drawSectionHeading("2. Research Progress & Work Done Summary");
  ensureSpace(28);
  doc
    .font("Helvetica")
    .fontSize(9.2)
    .fillColor("#0f172a")
    .text(report.workDoneSummary || "-", leftX, doc.y, {
      width: pageWidth,
      align: "left",
      lineGap: 2.2,
    });
  doc.moveDown(0.2);

  // 3. Publications & Next Semester Plan
  drawSectionHeading("3. Publications / Conferences & Next Semester Plan");
  drawFieldRow(
    "Publications / Conferences / Workshops",
    report.publicationsAndConferences || "None listed",
  );
  drawFieldRow(
    "Plan for Next Semester",
    report.nextSemesterPlan || "None listed",
  );

  // 4. Evaluation Summary
  drawSectionHeading("4. Supervisor & RAC Committee Evaluation");
  drawFieldRow(
    "Supervisor Remarks & Grade",
    report.supervisorRemarks
      ? `${report.supervisorRemarks}${
          report.supervisorGrade ? ` [Grade: ${report.supervisorGrade}]` : ""
        } (Reviewed: ${formatDate(report.supervisorReviewedAt)})`
      : "Pending supervisor review",
  );
  drawFieldRow(
    "RAC Committee Remarks & Grade",
    report.racRemarks
      ? `${report.racRemarks}${
          report.racGrade ? ` [Grade: ${report.racGrade}]` : ""
        } (Reviewed: ${formatDate(report.racReviewedAt)})`
      : "Pending RAC review",
  );

  if (
    Array.isArray(report.evaluationHistory) &&
    report.evaluationHistory.length > 0
  ) {
    doc.moveDown(0.22);
    doc
      .font("Helvetica-Bold")
      .fontSize(9.1)
      .fillColor("#1e293b")
      .text("Evaluation Log:", leftX, doc.y);
    doc.moveDown(0.14);

    report.evaluationHistory.forEach((entry, idx) => {
      ensureSpace(22);
      const reviewerLabel = `${entry.reviewer?.name || "Reviewer"} (${
        ROLE_LABELS[entry.reviewerRole] || entry.reviewerRole
      })`;
      const decisionLabel = STATUS_LABELS[entry.decision] || entry.decision;
      const gradePart = entry.grade ? ` | Grade: ${entry.grade}` : "";
      doc
        .font("Helvetica-Bold")
        .fontSize(8.7)
        .fillColor("#0f172a")
        .text(
          `${idx + 1}. ${reviewerLabel} - ${decisionLabel}${gradePart} (${formatDate(
            entry.reviewedAt,
          )})`,
          leftX + 7,
          doc.y,
          { width: pageWidth - 7 },
        );
      if (entry.remarks) {
        doc
          .font("Helvetica")
          .fontSize(8.7)
          .fillColor("#334155")
          .text(`Remarks: ${entry.remarks}`, leftX + 16, doc.y, {
            width: pageWidth - 16,
            lineGap: 1.2,
          });
      }
      doc.moveDown(0.18);
    });
  }

  // 5. Official Sign-off Block
  drawSectionHeading("5. Official Signatures & Verification");
  ensureSpace(58);
  doc.moveDown(2.0);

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
      .fontSize(8.9)
      .fillColor("#0f172a")
      .text(titleText, x, sigY + 5, { width: colWidth, align: "center" });
    doc
      .font("Helvetica")
      .fontSize(8.1)
      .fillColor("#64748b")
      .text(subtitleText, x, sigY + 17, { width: colWidth, align: "center" });
  };

  drawSigLine(leftX, "PhD Scholar", scholarName);
  drawSigLine(leftX + colWidth + 15, "Research Supervisor", supervisorName);
  drawSigLine(
    leftX + (colWidth + 15) * 2,
    "RAC Chairperson / Admin",
    "RAC Committee",
  );

  doc.end();
};

module.exports = {
  streamRacProgressReportPdf,
};
