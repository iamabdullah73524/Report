import { useMemo, useState } from "react";

const REPORT_STATUS_OPTIONS = [
  { value: "all", label: "All Statuses" },
  { value: "submitted", label: "Submitted" },
  { value: "supervisor_approved", label: "Supervisor Approved" },
  { value: "rac_approved", label: "RAC Approved" },
  { value: "resubmission_requested", label: "Resubmission Requested" },
];

const formatDisplayDate = (value) => {
  if (!value) return "-";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "-";
  return parsed.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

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
  const [localSearchQuery, setLocalSearchQuery] = useState("");
  const [localStatusFilter, setLocalStatusFilter] = useState("all");
  const [localSemesterFilter, setLocalSemesterFilter] = useState("all");

  const searchQuery =
    typeof reportSearchQuery === "string" ? reportSearchQuery : localSearchQuery;
  const setSearchQuery = setReportSearchQuery || setLocalSearchQuery;

  const statusFilter =
    typeof reportStatusFilter === "string"
      ? reportStatusFilter
      : localStatusFilter;
  const setStatusFilter = setReportStatusFilter || setLocalStatusFilter;

  const semesterFilter =
    typeof reportSemesterFilter === "string"
      ? reportSemesterFilter
      : localSemesterFilter;
  const setSemesterFilter = setReportSemesterFilter || setLocalSemesterFilter;

  const hasActiveFilters = Boolean(
    searchQuery.trim() || statusFilter !== "all" || semesterFilter !== "all"
  );

  const filteredReports = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return reports.filter((rep) => {
      if (statusFilter !== "all" && rep.status !== statusFilter) {
        return false;
      }
      if (semesterFilter !== "all" && String(rep.semester) !== semesterFilter) {
        return false;
      }
      if (!query) return true;

      const haystack = [
        rep.scholar?.name,
        rep.scholar?.email,
        rep.scholarProfile?.enrollmentNo,
        rep.scholarProfile?.researchTitle,
        rep.academicSession,
        rep.workDoneSummary,
        rep.committeeSummary,
        rep.meetingMinutes,
        rep.status,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [reports, searchQuery, statusFilter, semesterFilter]);

  const handleClearFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setSemesterFilter("all");
  };

  const canRecordMinutes = role === "rac_member" || role === "admin";
  const safeReviewForm = reviewForm || {
    decision: role === "supervisor" ? "supervisor_approved" : "rac_approved",
    grade: "",
    remarks: "",
    meetingDate: "",
    committeeSummary: "",
    meetingMinutes: "",
  };

  return (
    <section className="panel-card submitted-reports-section">
      <div className="panel-header-row">
        <div>
          <h3>Submitted Semester Progress Reports &amp; Evaluation</h3>
          <p className="panel-subtitle">
            {role === "admin"
              ? "Monitor all submitted scholar reports, inspect attachments, export official RAC PDFs, or reset evaluations."
              : role === "supervisor"
              ? "Review progress reports from your assigned scholars, record remarks, or request resubmission."
              : "Evaluate reports for scholars in your RAC committees and record committee recommendations."}
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary-sm"
          onClick={fetchReports}
          disabled={reportsLoading}
        >
          {reportsLoading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      {reviewFeedback && (
        <div
          className={`inline-feedback ${
            reviewFeedback.type === "error"
              ? "feedback-error"
              : "feedback-success"
          }`}
        >
          {reviewFeedback.text}
        </div>
      )}

      <div className="filter-bar">
        <input
          type="text"
          className="search-input"
          placeholder="Search by scholar name, enrollment no, research title, or summary..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <select
          className="role-filter-select"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          aria-label="Filter reports by status"
        >
          {REPORT_STATUS_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        <select
          className="role-filter-select"
          value={semesterFilter}
          onChange={(e) => setSemesterFilter(e.target.value)}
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
            onClick={handleClearFilters}
          >
            Clear Filters
          </button>
        )}
      </div>

      <p className="panel-subtitle" style={{ marginBottom: "12px" }}>
        Showing <strong>{filteredReports.length}</strong> of{" "}
        <strong>{reports.length}</strong> report
        {reports.length === 1 ? "" : "s"}
        {hasActiveFilters ? " (filtered)" : ""}
      </p>

      {reviewingReport && (
        <form className="review-drawer-card" onSubmit={handleSubmitReview}>
          <div className="panel-header-row">
            <div>
              <h4>
                Evaluate Report - {reviewingReport.scholar?.name} (Semester{" "}
                {reviewingReport.semester})
              </h4>
              <p className="panel-subtitle">
                Enrollment: {reviewingReport.scholarProfile?.enrollmentNo || "-"}{" "}
                - Session: {reviewingReport.academicSession || "-"}
              </p>
            </div>
            <button
              type="button"
              className="btn-secondary-sm"
              onClick={() => setReviewingReport(null)}
            >
              Close
            </button>
          </div>

          <div className="report-detail-summary">
            <strong>Work Done Summary:</strong>
            <p>{reviewingReport.workDoneSummary}</p>
            {reviewingReport.publicationsAndConferences && (
              <>
                <strong>Publications &amp; Conferences:</strong>
                <p>{reviewingReport.publicationsAndConferences}</p>
              </>
            )}
            {reviewingReport.nextSemesterPlan && (
              <>
                <strong>Next Semester Plan:</strong>
                <p>{reviewingReport.nextSemesterPlan}</p>
              </>
            )}
          </div>

          <div className="form-grid-2">
            <div className="form-field">
              <label htmlFor="reviewDecision">Evaluation Decision</label>
              <select
                id="reviewDecision"
                value={safeReviewForm.decision}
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
                      Approve &amp; Forward to RAC
                    </option>
                    <option value="resubmission_requested">
                      Request Resubmission
                    </option>
                  </>
                ) : (
                  <>
                    <option value="rac_approved">
                      RAC Approved (Satisfactory)
                    </option>
                    <option value="resubmission_requested">
                      Request Resubmission
                    </option>
                  </>
                )}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="reviewGrade">Grade / Rating (Optional)</label>
              <input
                id="reviewGrade"
                type="text"
                placeholder="e.g., Satisfactory, A, O"
                value={safeReviewForm.grade || ""}
                onChange={(e) =>
                  setReviewForm((prev) => ({ ...prev, grade: e.target.value }))
                }
              />
            </div>
          </div>

          {canRecordMinutes && (
            <>
              <div className="form-grid-2">
                <div className="form-field">
                  <label htmlFor="reviewMeetingDate">RAC Meeting Date</label>
                  <input
                    id="reviewMeetingDate"
                    type="date"
                    value={safeReviewForm.meetingDate || ""}
                    onChange={(e) =>
                      setReviewForm((prev) => ({
                        ...prev,
                        meetingDate: e.target.value,
                      }))
                    }
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="reviewCommitteeSummary">
                    Committee Summary
                  </label>
                  <input
                    id="reviewCommitteeSummary"
                    type="text"
                    placeholder="e.g., Progress satisfactory; proceed to thesis chapter 3"
                    value={safeReviewForm.committeeSummary || ""}
                    onChange={(e) =>
                      setReviewForm((prev) => ({
                        ...prev,
                        committeeSummary: e.target.value,
                      }))
                    }
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="reviewMeetingMinutes">
                  RAC Meeting Minutes
                </label>
                <textarea
                  id="reviewMeetingMinutes"
                  rows="3"
                  placeholder="Record key discussion points, attendance notes, and action items from the RAC meeting..."
                  value={safeReviewForm.meetingMinutes || ""}
                  onChange={(e) =>
                    setReviewForm((prev) => ({
                      ...prev,
                      meetingMinutes: e.target.value,
                    }))
                  }
                />
              </div>
            </>
          )}

          <div className="form-field">
            <label htmlFor="reviewRemarks">
              Evaluation Remarks &amp; Recommendations
            </label>
            <textarea
              id="reviewRemarks"
              rows="3"
              placeholder="Write constructive feedback, corrections required, or RAC committee notes..."
              value={safeReviewForm.remarks || ""}
              onChange={(e) =>
                setReviewForm((prev) => ({ ...prev, remarks: e.target.value }))
              }
              required
            />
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
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {selectedReport && (
        <div className="review-drawer-card">
          <div className="panel-header-row">
            <div>
              <h4>
                Report Details - {selectedReport.scholar?.name} (Semester{" "}
                {selectedReport.semester})
              </h4>
              <p className="panel-subtitle">
                Status:{" "}
                {reportStatusLabels[selectedReport.status] ||
                  selectedReport.status}
              </p>
            </div>
            <button
              type="button"
              className="btn-secondary-sm"
              onClick={() => setSelectedReport(null)}
            >
              Close
            </button>
          </div>

          <div className="report-detail-summary">
            <strong>Research Title:</strong>
            <p>{selectedReport.scholarProfile?.researchTitle || "-"}</p>
            <strong>Work Done Summary:</strong>
            <p>{selectedReport.workDoneSummary}</p>
            <strong>Publications &amp; Conferences:</strong>
            <p>{selectedReport.publicationsAndConferences || "-"}</p>
            <strong>Next Semester Plan:</strong>
            <p>{selectedReport.nextSemesterPlan || "-"}</p>
            <strong>Supervisor Remarks:</strong>
            <p>
              {selectedReport.supervisorRemarks || "Pending supervisor review"}
              {selectedReport.supervisorGrade
                ? ` (Grade: ${selectedReport.supervisorGrade})`
                : ""}
            </p>
            <strong>RAC Remarks:</strong>
            <p>
              {selectedReport.racRemarks || "Pending RAC evaluation"}
              {selectedReport.racGrade
                ? ` (Grade: ${selectedReport.racGrade})`
                : ""}
            </p>
            <strong>RAC Meeting Date:</strong>
            <p>{formatDisplayDate(selectedReport.meetingDate)}</p>
            <strong>Committee Summary:</strong>
            <p>{selectedReport.committeeSummary || "Not recorded"}</p>
            <strong>Meeting Minutes:</strong>
            <p>{selectedReport.meetingMinutes || "Not recorded"}</p>
            {selectedReport.attachments?.length > 0 && (
              <>
                <strong>Uploaded Documents:</strong>
                <div className="attachment-list">
                  {selectedReport.attachments.map((file) => (
                    <a
                      key={file.fileName || file.storedName || file.originalName}
                      href={`${apiBaseUrl}${
                        file.fileUrl ||
                        `/uploads/reports/${file.fileName || file.storedName}`
                      }`}
                      target="_blank"
                      rel="noreferrer"
                      className="attachment-chip"
                    >
                      {file.originalName}
                    </a>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      )}

      <div className="users-table-wrap">
        <table className="users-table">
          <thead>
            <tr>
              <th>Scholar</th>
              <th>Semester</th>
              <th>Summary &amp; Docs</th>
              <th>Status</th>
              <th>Evaluations</th>
              <th>Actions</th>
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
                      {rep.scholar?.name || "-"}
                    </div>
                    <div className="cell-subtext">
                      {rep.scholarProfile?.enrollmentNo || rep.scholar?.email}
                    </div>
                  </td>
                  <td>
                    <div className="role-tag">Sem {rep.semester}</div>
                    <div className="cell-subtext">
                      {rep.academicSession || "-"}
                    </div>
                  </td>
                  <td>
                    <div className="report-summary-preview">
                      {rep.workDoneSummary}
                    </div>
                    {rep.attachments?.length > 0 && (
                      <div className="attachment-list">
                        {rep.attachments.map((file) => (
                          <a
                            key={
                              file.fileName ||
                              file.storedName ||
                              file.originalName
                            }
                            href={`${apiBaseUrl}${
                              file.fileUrl ||
                              `/uploads/reports/${
                                file.fileName || file.storedName
                              }`
                            }`}
                            target="_blank"
                            rel="noreferrer"
                            className="attachment-chip"
                          >
                            {file.originalName}
                          </a>
                        ))}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`report-status-pill status-${rep.status}`}>
                      {reportStatusLabels[rep.status] || rep.status}
                    </span>
                  </td>
                  <td>
                    <div className="cell-subtext">
                      <strong>Sup:</strong>{" "}
                      {rep.supervisorGrade ||
                        (rep.supervisorRemarks ? "Reviewed" : "Pending")}
                    </div>
                    <div className="cell-subtext">
                      <strong>RAC:</strong>{" "}
                      {rep.racGrade || (rep.racRemarks ? "Reviewed" : "Pending")}
                    </div>
                    <div className="cell-subtext">
                      <strong>Minutes:</strong>{" "}
                      {rep.meetingMinutes || rep.committeeSummary
                        ? formatDisplayDate(rep.meetingDate)
                        : "Pending"}
                    </div>
                  </td>
                  <td>
                    <div className="action-btn-group">
                      <button
                        type="button"
                        className="btn-secondary-sm"
                        onClick={() => {
                          setReviewingReport(null);
                          setSelectedReport(rep);
                        }}
                      >
                        View
                      </button>
                      <button
                        type="button"
                        className="btn-secondary-sm"
                        disabled={downloadingPdfId === rep.id}
                        onClick={() => handleDownloadPdf(rep)}
                      >
                        {downloadingPdfId === rep.id ? "PDF..." : "PDF"}
                      </button>
                      {(role === "supervisor" || role === "rac_member") &&
                        rep.status !== "draft" && (
                          <button
                            type="button"
                            className="btn-primary-sm"
                            onClick={() => handleStartReviewReport(rep)}
                          >
                            Evaluate
                          </button>
                        )}
                      {role === "admin" && rep.status !== "submitted" && (
                        <button
                          type="button"
                          className="btn-edit-row"
                          disabled={resettingReportId === rep.id}
                          onClick={() => {
                            const ok = window.confirm(
                              `Reset evaluation for ${
                                rep.scholar?.name || "this scholar"
                              } (Semester ${
                                rep.semester
                              })? This will clear existing remarks, grades, and meeting minutes.`
                            );
                            if (ok) handleResetEvaluation(rep);
                          }}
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