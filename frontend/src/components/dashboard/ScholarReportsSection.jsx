const formatDisplayDate = (value) => {
  if (!value) return "Not recorded";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Not recorded";
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

function ScholarReportsSection({
  apiBaseUrl,
  myScholarProfile,
  reports,
  reportsLoading,
  fetchReports,
  reportFeedback,
  reportForm,
  setReportForm,
  reportFiles,
  setReportFiles,
  fileInputKey,
  submittingReport,
  handleSubmitProgressReport,
  selectedReport,
  setSelectedReport,
  handleLoadDraftIntoForm,
  downloadingPdfId,
  handleDownloadPdf,
  roleLabels,
  reportStatusLabels,
}) {
  return (
    <section className="panel-card scholar-report-section">
      <div className="panel-header-row">
        <div>
          <h3>Semester Progress Report &amp; Document Upload</h3>
          <p className="panel-subtitle">
            Submit your semester research progress summary and attach supporting PDFs, manuscripts, or certificates (max 5 files, 10 MB each).
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary-sm"
          onClick={fetchReports}
          disabled={reportsLoading}
        >
          {reportsLoading ? "Refreshing..." : "Refresh Reports"}
        </button>
      </div>

      {reportFeedback && (
        <div className={`feedback-banner ${reportFeedback.type}`}>
          {reportFeedback.text}
        </div>
      )}

      {!myScholarProfile ? (
        <div className="empty-state-box">
          Semester report submission will unlock once Admin maps your PhD enrollment profile and Supervisor.
        </div>
      ) : (
        <form
          className="enroll-scholar-form"
          onSubmit={(e) => {
            e.preventDefault();
            handleSubmitProgressReport("submit");
          }}
        >
          <div className="enroll-grid">
            <div className="form-field">
              <label htmlFor="report-semester">Semester</label>
              <select
                id="report-semester"
                value={reportForm.semester}
                onChange={(e) =>
                  setReportForm((prev) => ({
                    ...prev,
                    semester: e.target.value,
                  }))
                }
              >
                {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((sem) => (
                  <option key={sem} value={sem}>
                    Semester {sem}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="report-session">Academic Session</label>
              <input
                id="report-session"
                type="text"
                placeholder="e.g. 2026-27 (Odd)"
                value={reportForm.academicSession}
                onChange={(e) =>
                  setReportForm((prev) => ({
                    ...prev,
                    academicSession: e.target.value,
                  }))
                }
              />
            </div>

            <div className="form-field enroll-span-full">
              <label htmlFor="report-work-done">
                Research Progress &amp; Work Done Summary *
              </label>
              <textarea
                id="report-work-done"
                rows="4"
                className="report-textarea"
                placeholder="Describe literature review, methodology, experiments, datasets, or thesis chapters completed in this semester..."
                value={reportForm.workDoneSummary}
                onChange={(e) =>
                  setReportForm((prev) => ({
                    ...prev,
                    workDoneSummary: e.target.value,
                  }))
                }
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="report-publications">
                Publications / Conferences / Workshops
              </label>
              <textarea
                id="report-publications"
                rows="3"
                className="report-textarea"
                placeholder="List papers submitted/published, seminars, or coursework completed..."
                value={reportForm.publicationsAndConferences}
                onChange={(e) =>
                  setReportForm((prev) => ({
                    ...prev,
                    publicationsAndConferences: e.target.value,
                  }))
                }
              />
            </div>

            <div className="form-field">
              <label htmlFor="report-next-plan">Plan for Next Semester</label>
              <textarea
                id="report-next-plan"
                rows="3"
                className="report-textarea"
                placeholder="Outline upcoming research milestones and target deliverables..."
                value={reportForm.nextSemesterPlan}
                onChange={(e) =>
                  setReportForm((prev) => ({
                    ...prev,
                    nextSemesterPlan: e.target.value,
                  }))
                }
              />
            </div>

            <div className="form-field enroll-span-full">
              <label htmlFor="report-docs">
                Attach Supporting Documents (PDF, DOC, DOCX, PNG, JPG)
              </label>
              <input
                key={fileInputKey}
                id="report-docs"
                type="file"
                multiple
                accept=".pdf,.doc,.docx,.png,.jpg,.jpeg"
                onChange={(e) =>
                  setReportFiles(Array.from(e.target.files || []))
                }
              />
              {reportFiles.length > 0 && (
                <div className="rac-chip-list">
                  {reportFiles.map((f) => (
                    <span key={f.name} className="rac-chip">
                      {f.name} ({Math.max(1, Math.round(f.size / 1024))} KB)
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="form-actions-row">
            <button
              type="submit"
              className="btn-primary-sm"
              disabled={submittingReport}
            >
              {submittingReport ? "Uploading..." : "Submit Semester Report"}
            </button>
            <button
              type="button"
              className="btn-secondary-sm"
              disabled={submittingReport}
              onClick={() => handleSubmitProgressReport("draft")}
            >
              Save as Draft
            </button>
          </div>
        </form>
      )}

      {selectedReport && (
        <div className="edit-user-panel">
          <div className="edit-user-header">
            <h4>
              Evaluation Feedback - Semester {selectedReport.semester} (
              {reportStatusLabels[selectedReport.status] ||
                selectedReport.status}
              )
            </h4>
            <button
              type="button"
              className="btn-secondary-sm"
              onClick={() => setSelectedReport(null)}
            >
              Close
            </button>
          </div>

          <div className="scholar-overview-grid">
            <div className="overview-item">
              <span className="overview-label">Supervisor Evaluation</span>
              <span className="overview-value">
                {selectedReport.supervisorGrade
                  ? `Grade: ${selectedReport.supervisorGrade}`
                  : "Pending / No Grade"}
              </span>
              <span className="overview-sub">
                {selectedReport.supervisorRemarks ||
                  "No supervisor remarks recorded yet."}
              </span>
            </div>

            <div className="overview-item">
              <span className="overview-label">RAC Committee Evaluation</span>
              <span className="overview-value">
                {selectedReport.racGrade
                  ? `Grade: ${selectedReport.racGrade}`
                  : "Pending / No Grade"}
              </span>
              <span className="overview-sub">
                {selectedReport.racRemarks || "No RAC remarks recorded yet."}
              </span>
            </div>

            <div className="overview-item overview-span-full">
              <span className="overview-label">
                RAC Meeting Minutes &amp; Summary
              </span>
              <span className="overview-value">
                Meeting Date: {formatDisplayDate(selectedReport.meetingDate)}
              </span>
              <span className="overview-sub">
                <strong>Summary:</strong>{" "}
                {selectedReport.committeeSummary || "Not recorded"}
              </span>
              <span className="overview-sub">
                <strong>Minutes:</strong>{" "}
                {selectedReport.meetingMinutes || "Not recorded"}
              </span>
            </div>

            {selectedReport.evaluationHistory?.length > 0 && (
              <div className="overview-item overview-span-full">
                <span className="overview-label">Evaluation Timeline</span>
                <div className="eval-history-list">
                  {selectedReport.evaluationHistory.map((item, idx) => (
                    <div key={idx} className="eval-history-item">
                      <div className="eval-history-top">
                        <strong>
                          {item.reviewer?.name || "Reviewer"} (
                          {roleLabels[item.reviewerRole] || item.reviewerRole})
                        </strong>
                        <span className="role-tag">
                          {reportStatusLabels[item.decision] || item.decision}
                          {item.grade ? ` - Grade: ${item.grade}` : ""}
                        </span>
                      </div>
                      {item.remarks && (
                        <p className="overview-sub">{item.remarks}</p>
                      )}
                      {item.committeeSummary && (
                        <p className="overview-sub">
                          <strong>Summary:</strong> {item.committeeSummary}
                        </p>
                      )}
                      {item.meetingMinutes && (
                        <p className="overview-sub">
                          <strong>Minutes:</strong> {item.meetingMinutes}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="users-table-wrap">
        <table className="users-table">
          <thead>
            <tr>
              <th>Semester</th>
              <th>Session</th>
              <th>Progress Summary</th>
              <th>Documents</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {reportsLoading ? (
              <tr>
                <td colSpan="6" className="table-empty-cell">
                  Loading your reports...
                </td>
              </tr>
            ) : reports.length === 0 ? (
              <tr>
                <td colSpan="6" className="table-empty-cell">
                  No semester progress reports created yet.
                </td>
              </tr>
            ) : (
              reports.map((rep) => (
                <tr key={rep.id}>
                  <td className="user-name-cell">Semester {rep.semester}</td>
                  <td>{rep.academicSession || "-"}</td>
                  <td className="summary-preview-cell">
                    {rep.workDoneSummary}
                  </td>
                  <td>
                    {rep.attachments?.length > 0 ? (
                      <div className="doc-links-col">
                        {rep.attachments.map((att, idx) => (
                          <a
                            key={`${att.fileName}-${idx}`}
                            href={`${apiBaseUrl}${att.fileUrl}`}
                            target="_blank"
                            rel="noreferrer"
                            className="doc-download-link"
                          >
                            {att.originalName}
                          </a>
                        ))}
                      </div>
                    ) : (
                      "-"
                    )}
                  </td>
                  <td>
                    <span className="role-tag">
                      {reportStatusLabels[rep.status] || rep.status}
                    </span>
                  </td>
                  <td>
                    <div className="table-action-group">
                      {rep.status !== "draft" && (
                        <button
                          type="button"
                          className="btn-edit-row"
                          onClick={() => setSelectedReport(rep)}
                        >
                          Feedback
                        </button>
                      )}
                      {rep.status !== "draft" && (
                        <button
                          type="button"
                          className="btn-edit-row"
                          disabled={downloadingPdfId === rep.id}
                          onClick={() => handleDownloadPdf(rep)}
                        >
                          {downloadingPdfId === rep.id ? "PDF..." : "PDF"}
                        </button>
                      )}
                      {(rep.status === "draft" ||
                        rep.status === "resubmission_requested") && (
                        <button
                          type="button"
                          className="btn-edit-row"
                          onClick={() => handleLoadDraftIntoForm(rep)}
                        >
                          {rep.status === "resubmission_requested"
                            ? "Revise"
                            : "Edit Draft"}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default ScholarReportsSection;