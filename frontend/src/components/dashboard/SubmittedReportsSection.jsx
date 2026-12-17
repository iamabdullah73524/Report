function SubmittedReportsSection({
  role,
  apiBaseUrl,
  reports,
  reportsLoading,
  fetchReports,
  reviewFeedback,
  reviewingReport,
  setReviewingReport,
  reviewForm,
  setReviewForm,
  reviewSaving,
  handleStartReviewReport,
  handleSubmitReview,
  selectedReport,
  setSelectedReport,
  downloadingPdfId,
  handleDownloadPdf,
  resettingReportId,
  handleResetEvaluation,
  reportStatusLabels,
  reportSearchQuery,
  setReportSearchQuery,
  reportStatusFilter,
  setReportStatusFilter,
  reportSemesterFilter,
  setReportSemesterFilter,
}) {
  const normalizedSearch = reportSearchQuery.trim().toLowerCase();
  const filteredReports = reports.filter((rep) => {
    if (reportStatusFilter !== "all" && rep.status !== reportStatusFilter) {
      return false;
    }
    if (
      reportSemesterFilter !== "all" &&
      String(rep.semester) !== reportSemesterFilter
    ) {
      return false;
    }
    if (!normalizedSearch) return true;

    const haystack = [
      rep.scholar?.name,
      rep.scholar?.email,
      rep.scholarProfile?.enrollmentNo,
      rep.scholarProfile?.researchTitle,
      rep.academicSession,
      rep.workDoneSummary,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalizedSearch);
  });

  const hasActiveFilters =
    Boolean(reportSearchQuery.trim()) ||
    reportStatusFilter !== "all" ||
    reportSemesterFilter !== "all";

  return (
    <section className="panel-card submitted-reports-section">
      <div className="panel-header-row">
        <div>
          <h3>Submitted Semester Progress Reports & Evaluation</h3>
          <p className="panel-subtitle">
            Inspect semester submissions, download scholar documents, export official RAC PDFs, and record supervisor or RAC evaluation remarks.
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

      {reviewFeedback && (
        <div className={`feedback-banner ${reviewFeedback.type}`}>
          {reviewFeedback.text}
        </div>
      )}

      <div className="filter-bar">
        <input
          type="text"
          className="search-input"
          placeholder="Search by scholar name, enrollment no, research title, or summary..."
          value={reportSearchQuery}
          onChange={(e) => setReportSearchQuery(e.target.value)}
        />
        <select
          className="role-filter-select"
          value={reportStatusFilter}
          onChange={(e) => setReportStatusFilter(e.target.value)}
          aria-label="Filter reports by status"
        >
          <option value="all">All Statuses</option>
          <option value="submitted">Submitted</option>
          <option value="supervisor_approved">Supervisor Approved</option>
          <option value="rac_approved">RAC Approved</option>
          <option value="resubmission_requested">Resubmission Requested</option>
        </select>
        <select
          className="role-filter-select"
          value={reportSemesterFilter}
          onChange={(e) => setReportSemesterFilter(e.target.value)}
          aria-label="Filter reports by semester"
        >
          <option value="all">All Semesters</option>
          {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((sem) => (
            <option key={sem} value={String(sem)}>
              Semester {sem}
            </option>
          ))}
        </select>
        {hasActiveFilters && (
          <button
            type="button"
            className="btn-secondary-sm"
            onClick={() => {
              setReportSearchQuery("");
              setReportStatusFilter("all");
              setReportSemesterFilter("all");
            }}
          >
            Clear Filters
          </button>
        )}
      </div>

      {reviewingReport && (
        <form className="edit-user-panel" onSubmit={handleSubmitReview}>
          <div className="edit-user-header">
            <h4>
              Evaluate Report: {reviewingReport.scholar?.name} (
              {reviewingReport.scholarProfile?.enrollmentNo}) — Semester{" "}
              {reviewingReport.semester}
            </h4>
            <button
              type="button"
              className="btn-secondary-sm"
              onClick={() => setReviewingReport(null)}
              disabled={reviewSaving}
            >
              Close
            </button>
          </div>

          <div className="edit-user-grid">
            <div className="form-field">
              <label htmlFor="review-decision">Evaluation Decision</label>
              <select
                id="review-decision"
                value={reviewForm.decision}
                onChange={(e) =>
                  setReviewForm((prev) => ({
                    ...prev,
                    decision: e.target.value,
                  }))
                }
              >
                {role === "supervisor" ? (
                  <>
                    <option value="supervisor_approved">
                      Approve for RAC (Supervisor Approved)
                    </option>
                    <option value="resubmission_requested">
                      Request Resubmission
                    </option>
                  </>
                ) : (
                  <>
                    <option value="rac_approved">RAC Approved</option>
                    <option value="supervisor_approved">
                      Supervisor Approved
                    </option>
                    <option value="resubmission_requested">
                      Request Resubmission
                    </option>
                  </>
                )}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="review-grade">Grade / Rating (Optional)</label>
              <input
                id="review-grade"
                type="text"
                placeholder="e.g. A / Satisfactory / 9.0"
                value={reviewForm.grade}
                onChange={(e) =>
                  setReviewForm((prev) => ({
                    ...prev,
                    grade: e.target.value,
                  }))
                }
              />
            </div>

            <div className="form-field enroll-span-full">
              <label htmlFor="review-remarks">
                Evaluation Remarks / Recommendations *
              </label>
              <textarea
                id="review-remarks"
                rows="3"
                className="report-textarea"
                placeholder="Write constructive feedback, milestones achieved, or revision instructions for the scholar..."
                value={reviewForm.remarks}
                onChange={(e) =>
                  setReviewForm((prev) => ({
                    ...prev,
                    remarks: e.target.value,
                  }))
                }
                required
              />
            </div>
          </div>

          <div className="form-actions-row">
            <button
              type="submit"
              className="btn-primary-sm"
              disabled={reviewSaving}
            >
              {reviewSaving ? "Saving Evaluation..." : "Submit Evaluation"}
            </button>
            <button
              type="button"
              className="btn-secondary-sm"
              onClick={() => setReviewingReport(null)}
              disabled={reviewSaving}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {selectedReport && (
        <div className="edit-user-panel">
          <div className="edit-user-header">
            <h4>
              {selectedReport.scholar?.name} (
              {selectedReport.scholarProfile?.enrollmentNo}) — Semester{" "}
              {selectedReport.semester}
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
            <div className="overview-item overview-span-full">
              <span className="overview-label">Work Done Summary</span>
              <span className="overview-value">
                {selectedReport.workDoneSummary}
              </span>
            </div>
            <div className="overview-item">
              <span className="overview-label">Publications & Conferences</span>
              <span className="overview-sub">
                {selectedReport.publicationsAndConferences || "None listed"}
              </span>
            </div>
            <div className="overview-item">
              <span className="overview-label">Next Semester Plan</span>
              <span className="overview-sub">
                {selectedReport.nextSemesterPlan || "None listed"}
              </span>
            </div>
            <div className="overview-item">
              <span className="overview-label">Supervisor Remarks</span>
              <span className="overview-sub">
                {selectedReport.supervisorRemarks
                  ? `${selectedReport.supervisorRemarks}${
                      selectedReport.supervisorGrade
                        ? ` (Grade: ${selectedReport.supervisorGrade})`
                        : ""
                    }`
                  : "Pending review"}
              </span>
            </div>
            <div className="overview-item">
              <span className="overview-label">RAC Remarks</span>
              <span className="overview-sub">
                {selectedReport.racRemarks
                  ? `${selectedReport.racRemarks}${
                      selectedReport.racGrade
                        ? ` (Grade: ${selectedReport.racGrade})`
                        : ""
                    }`
                  : "Pending RAC review"}
              </span>
            </div>
          </div>
        </div>
      )}

      <div className="users-table-wrap">
        <table className="users-table">
          <thead>
            <tr>
              <th>Scholar</th>
              <th>Semester</th>
              <th>Summary</th>
              <th>Attachments</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {reportsLoading ? (
              <tr>
                <td colSpan="6" className="table-empty-cell">
                  Loading semester reports...
                </td>
              </tr>
            ) : filteredReports.length === 0 ? (
              <tr>
                <td colSpan="6" className="table-empty-cell">
                  {hasActiveFilters
                    ? "No semester progress reports match your search or filter criteria."
                    : "No semester progress reports submitted yet."}
                </td>
              </tr>
            ) : (
              filteredReports.map((rep) => (
                <tr key={rep.id}>
                  <td>
                    <div className="user-name-cell">
                      {rep.scholar?.name || "—"}
                    </div>
                    <div className="cell-subtext">
                      {rep.scholarProfile?.enrollmentNo}
                    </div>
                  </td>
                  <td>
                    <span className="role-tag">Sem {rep.semester}</span>
                    {rep.academicSession && (
                      <div className="cell-subtext">{rep.academicSession}</div>
                    )}
                  </td>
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
                      "—"
                    )}
                  </td>
                  <td>
                    <span className="role-tag">
                      {reportStatusLabels[rep.status] || rep.status}
                    </span>
                    {(rep.supervisorGrade || rep.racGrade) && (
                      <div className="cell-subtext">
                        {rep.racGrade
                          ? `RAC Grade: ${rep.racGrade}`
                          : `Sup Grade: ${rep.supervisorGrade}`}
                      </div>
                    )}
                  </td>
                  <td>
                    <div className="table-action-group">
                      <button
                        type="button"
                        className="btn-edit-row"
                        onClick={() => handleStartReviewReport(rep)}
                      >
                        Evaluate
                      </button>
                      <button
                        type="button"
                        className="btn-edit-row"
                        disabled={downloadingPdfId === rep.id}
                        onClick={() => handleDownloadPdf(rep)}
                      >
                        {downloadingPdfId === rep.id ? "PDF..." : "PDF"}
                      </button>
                      <button
                        type="button"
                        className="btn-edit-row"
                        onClick={() => {
                          setReviewingReport(null);
                          setSelectedReport(rep);
                        }}
                      >
                        Details
                      </button>
                      {role === "admin" && rep.status !== "submitted" && (
                        <button
                          type="button"
                          className="btn-edit-row"
                          disabled={resettingReportId === rep.id}
                          onClick={() => handleResetEvaluation(rep)}
                        >
                          {resettingReportId === rep.id
                            ? "Resetting..."
                            : "Reset"}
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

export default SubmittedReportsSection;