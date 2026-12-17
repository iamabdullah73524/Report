function ScholarMappingSection({
  scholars,
  scholarsLoading,
  fetchScholars,
  mappingFeedback,
  enrollForm,
  setEnrollForm,
  enrollingScholar,
  handleEnrollScholar,
  availableScholarAccounts,
  supervisorAccounts,
  racMemberAccounts,
  toggleRacSelection,
  editingScholar,
  setEditingScholar,
  editScholarForm,
  setEditScholarForm,
  savingScholarEdit,
  handleStartEditScholar,
  handleSaveScholarEdit,
}) {
  return (
    <section className="panel-card mapping-section">
      <div className="panel-header-row">
        <div>
          <h3>Scholar Enrollment & RAC Committee Mapping</h3>
          <p className="panel-subtitle">
            Enroll PhD scholars with their research topic and assign a Supervisor and RAC committee members.
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary-sm"
          onClick={fetchScholars}
          disabled={scholarsLoading}
        >
          {scholarsLoading ? "Refreshing..." : "Refresh Roster"}
        </button>
      </div>

      {mappingFeedback && (
        <div className={`feedback-banner ${mappingFeedback.type}`}>
          {mappingFeedback.text}
        </div>
      )}

      <form className="enroll-scholar-form" onSubmit={handleEnrollScholar}>
        <div className="enroll-grid">
          <div className="form-field">
            <label htmlFor="enroll-scholar-select">Scholar Account</label>
            <select
              id="enroll-scholar-select"
              value={enrollForm.scholarUserId}
              onChange={(e) =>
                setEnrollForm((prev) => ({
                  ...prev,
                  scholarUserId: e.target.value,
                }))
              }
              required
            >
              <option value="">-- Select Unenrolled Scholar --</option>
              {availableScholarAccounts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.email})
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="enroll-no">Enrollment / Roll No</label>
            <input
              id="enroll-no"
              type="text"
              placeholder="e.g. PHD-CS-2026-001"
              value={enrollForm.enrollmentNo}
              onChange={(e) =>
                setEnrollForm((prev) => ({
                  ...prev,
                  enrollmentNo: e.target.value,
                }))
              }
              required
            />
          </div>

          <div className="form-field">
            <label htmlFor="enroll-semester">Current Semester</label>
            <select
              id="enroll-semester"
              value={enrollForm.currentSemester}
              onChange={(e) =>
                setEnrollForm((prev) => ({
                  ...prev,
                  currentSemester: e.target.value,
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
            <label htmlFor="enroll-supervisor">Assign Supervisor</label>
            <select
              id="enroll-supervisor"
              value={enrollForm.supervisorId}
              onChange={(e) =>
                setEnrollForm((prev) => ({
                  ...prev,
                  supervisorId: e.target.value,
                }))
              }
              required
            >
              <option value="">-- Select Supervisor --</option>
              {supervisorAccounts.map((sup) => (
                <option key={sup.id} value={sup.id}>
                  {sup.name} ({sup.department || sup.email})
                </option>
              ))}
            </select>
          </div>

          <div className="form-field enroll-span-full">
            <label htmlFor="enroll-title">PhD Research Title / Topic</label>
            <input
              id="enroll-title"
              type="text"
              placeholder="e.g. Privacy-Preserving Federated Learning for Healthcare Systems"
              value={enrollForm.researchTitle}
              onChange={(e) =>
                setEnrollForm((prev) => ({
                  ...prev,
                  researchTitle: e.target.value,
                }))
              }
              required
            />
          </div>

          <div className="form-field enroll-span-full">
            <label>Assign RAC Committee Members</label>
            {racMemberAccounts.length === 0 ? (
              <p className="settings-summary-text">
                No active RAC Member accounts available. Create RAC Member users below first.
              </p>
            ) : (
              <div className="rac-checkbox-grid">
                {racMemberAccounts.map((rac) => {
                  const checked = enrollForm.racMemberIds.includes(rac.id);
                  return (
                    <label
                      key={rac.id}
                      className={`rac-checkbox-pill ${
                        checked ? "selected" : ""
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          toggleRacSelection(setEnrollForm, rac.id)
                        }
                      />
                      <span>
                        {rac.name}
                        {rac.department ? ` (${rac.department})` : ""}
                      </span>
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <button
          type="submit"
          className="btn-primary-sm"
          disabled={enrollingScholar}
        >
          {enrollingScholar ? "Enrolling Scholar..." : "Enroll & Map Committee"}
        </button>
      </form>

      {editingScholar && (
        <form className="edit-user-panel" onSubmit={handleSaveScholarEdit}>
          <div className="edit-user-header">
            <h4>
              Edit Mapping: {editingScholar.scholar?.name} (
              {editingScholar.enrollmentNo})
            </h4>
            <button
              type="button"
              className="btn-secondary-sm"
              onClick={() => setEditingScholar(null)}
              disabled={savingScholarEdit}
            >
              Close
            </button>
          </div>

          <div className="edit-user-grid">
            <div className="form-field">
              <label htmlFor="edit-enroll-no">Enrollment No</label>
              <input
                id="edit-enroll-no"
                type="text"
                value={editScholarForm.enrollmentNo}
                onChange={(e) =>
                  setEditScholarForm((prev) => ({
                    ...prev,
                    enrollmentNo: e.target.value,
                  }))
                }
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="edit-enroll-sem">Semester</label>
              <select
                id="edit-enroll-sem"
                value={editScholarForm.currentSemester}
                onChange={(e) =>
                  setEditScholarForm((prev) => ({
                    ...prev,
                    currentSemester: e.target.value,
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
              <label htmlFor="edit-enroll-status">Status</label>
              <select
                id="edit-enroll-status"
                value={editScholarForm.status}
                onChange={(e) =>
                  setEditScholarForm((prev) => ({
                    ...prev,
                    status: e.target.value,
                  }))
                }
              >
                <option value="active">Active</option>
                <option value="submitted">Thesis Submitted</option>
                <option value="awarded">PhD Awarded</option>
                <option value="on_leave">On Leave</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="edit-enroll-sup">Supervisor</label>
              <select
                id="edit-enroll-sup"
                value={editScholarForm.supervisorId}
                onChange={(e) =>
                  setEditScholarForm((prev) => ({
                    ...prev,
                    supervisorId: e.target.value,
                  }))
                }
                required
              >
                {supervisorAccounts.map((sup) => (
                  <option key={sup.id} value={sup.id}>
                    {sup.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field enroll-span-full">
              <label htmlFor="edit-enroll-title">Research Title</label>
              <input
                id="edit-enroll-title"
                type="text"
                value={editScholarForm.researchTitle}
                onChange={(e) =>
                  setEditScholarForm((prev) => ({
                    ...prev,
                    researchTitle: e.target.value,
                  }))
                }
                required
              />
            </div>

            <div className="form-field enroll-span-full">
              <label>RAC Committee Members</label>
              <div className="rac-checkbox-grid">
                {racMemberAccounts.map((rac) => {
                  const checked = editScholarForm.racMemberIds.includes(rac.id);
                  return (
                    <label
                      key={rac.id}
                      className={`rac-checkbox-pill ${
                        checked ? "selected" : ""
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          toggleRacSelection(setEditScholarForm, rac.id)
                        }
                      />
                      <span>{rac.name}</span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="form-actions-row">
            <button
              type="submit"
              className="btn-primary-sm"
              disabled={savingScholarEdit}
            >
              {savingScholarEdit ? "Saving..." : "Save Mapping"}
            </button>
            <button
              type="button"
              className="btn-secondary-sm"
              onClick={() => setEditingScholar(null)}
              disabled={savingScholarEdit}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="users-table-wrap">
        <table className="users-table">
          <thead>
            <tr>
              <th>Enrollment No</th>
              <th>Scholar</th>
              <th>Research Title</th>
              <th>Sem</th>
              <th>Supervisor</th>
              <th>RAC Members</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {scholarsLoading ? (
              <tr>
                <td colSpan="7" className="table-empty-cell">
                  Loading enrolled scholars...
                </td>
              </tr>
            ) : scholars.length === 0 ? (
              <tr>
                <td colSpan="7" className="table-empty-cell">
                  No PhD scholars enrolled yet. Use the form above to enroll a scholar.
                </td>
              </tr>
            ) : (
              scholars.map((item) => (
                <tr key={item.id}>
                  <td className="user-name-cell">{item.enrollmentNo}</td>
                  <td>
                    <div className="user-name-cell">
                      {item.scholar?.name || "—"}
                    </div>
                    <div className="cell-subtext">{item.scholar?.email}</div>
                  </td>
                  <td>{item.researchTitle}</td>
                  <td>
                    <span className="role-tag">Sem {item.currentSemester}</span>
                  </td>
                  <td>{item.supervisor?.name || "—"}</td>
                  <td>
                    {item.racMembers?.length > 0
                      ? item.racMembers.map((m) => m.name).join(", ")
                      : "—"}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="btn-edit-row"
                      onClick={() => handleStartEditScholar(item)}
                    >
                      Edit
                    </button>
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

export default ScholarMappingSection;