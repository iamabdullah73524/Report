function AdminUserManagement({
  user,
  users,
  usersLoading,
  roleLabels,
  adminFeedback,
  creatingUser,
  newUserForm,
  setNewUserForm,
  handleCreateUser,
  editingUser,
  setEditingUser,
  editSaving,
  editUserForm,
  setEditUserForm,
  handleStartEditUser,
  handleUpdateUser,
  togglingUserId,
  handleToggleUserStatus,
  searchQuery,
  setSearchQuery,
  roleFilter,
  setRoleFilter,
  fetchUsers,
}) {
  return (
    <section className="panel-card admin-section">
      <div className="panel-header-row">
        <div>
          <h3>User Management & Account Provisioning</h3>
          <p className="panel-subtitle">
            Create, edit, or toggle access for scholar, supervisor, and RAC member accounts.
          </p>
        </div>
        <button
          type="button"
          className="btn-secondary-sm"
          onClick={fetchUsers}
          disabled={usersLoading}
        >
          {usersLoading ? "Refreshing..." : "Refresh List"}
        </button>
      </div>

      {adminFeedback && (
        <div className={`feedback-banner ${adminFeedback.type}`}>
          {adminFeedback.text}
        </div>
      )}

      <form className="create-user-form" onSubmit={handleCreateUser}>
        <div className="form-field">
          <label htmlFor="new-user-name">Full Name</label>
          <input
            id="new-user-name"
            type="text"
            placeholder="e.g. Ayesha Siddiqui"
            value={newUserForm.name}
            onChange={(e) =>
              setNewUserForm((prev) => ({ ...prev, name: e.target.value }))
            }
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="new-user-email">University Email</label>
          <input
            id="new-user-email"
            type="email"
            placeholder="ayesha@university.edu"
            value={newUserForm.email}
            onChange={(e) =>
              setNewUserForm((prev) => ({ ...prev, email: e.target.value }))
            }
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="new-user-password">Temporary Password</label>
          <input
            id="new-user-password"
            type="password"
            placeholder="Min 6 characters"
            value={newUserForm.password}
            onChange={(e) =>
              setNewUserForm((prev) => ({ ...prev, password: e.target.value }))
            }
            required
          />
        </div>

        <div className="form-field">
          <label htmlFor="new-user-role">Role</label>
          <select
            id="new-user-role"
            value={newUserForm.role}
            onChange={(e) =>
              setNewUserForm((prev) => ({ ...prev, role: e.target.value }))
            }
          >
            <option value="scholar">Scholar</option>
            <option value="supervisor">Supervisor</option>
            <option value="rac_member">RAC Member</option>
            <option value="admin">Admin / RAC</option>
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="new-user-dept">Department</label>
          <input
            id="new-user-dept"
            type="text"
            placeholder="Computer Science"
            value={newUserForm.department}
            onChange={(e) =>
              setNewUserForm((prev) => ({ ...prev, department: e.target.value }))
            }
          />
        </div>

        <div className="form-field form-submit-col">
          <button
            type="submit"
            className="btn-primary-sm"
            disabled={creatingUser}
          >
            {creatingUser ? "Creating..." : "Create User"}
          </button>
        </div>
      </form>

      {editingUser && (
        <form className="edit-user-panel" onSubmit={handleUpdateUser}>
          <div className="edit-user-header">
            <h4>Edit Account: {editingUser.name}</h4>
            <button
              type="button"
              className="btn-secondary-sm"
              onClick={() => setEditingUser(null)}
              disabled={editSaving}
            >
              Close
            </button>
          </div>

          <div className="edit-user-grid">
            <div className="form-field">
              <label htmlFor="edit-user-name">Full Name</label>
              <input
                id="edit-user-name"
                type="text"
                value={editUserForm.name}
                onChange={(e) =>
                  setEditUserForm((prev) => ({ ...prev, name: e.target.value }))
                }
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="edit-user-email">University Email</label>
              <input
                id="edit-user-email"
                type="email"
                value={editUserForm.email}
                onChange={(e) =>
                  setEditUserForm((prev) => ({ ...prev, email: e.target.value }))
                }
                required
              />
            </div>

            <div className="form-field">
              <label htmlFor="edit-user-role">Role</label>
              <select
                id="edit-user-role"
                value={editUserForm.role}
                disabled={user?.id === editingUser.id}
                onChange={(e) =>
                  setEditUserForm((prev) => ({ ...prev, role: e.target.value }))
                }
              >
                <option value="scholar">Scholar</option>
                <option value="supervisor">Supervisor</option>
                <option value="rac_member">RAC Member</option>
                <option value="admin">Admin / RAC</option>
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="edit-user-dept">Department</label>
              <input
                id="edit-user-dept"
                type="text"
                value={editUserForm.department}
                onChange={(e) =>
                  setEditUserForm((prev) => ({
                    ...prev,
                    department: e.target.value,
                  }))
                }
              />
            </div>

            <div className="form-field">
              <label htmlFor="edit-user-password">
                Reset Password (Optional)
              </label>
              <input
                id="edit-user-password"
                type="password"
                placeholder="Leave blank to keep current"
                value={editUserForm.password}
                onChange={(e) =>
                  setEditUserForm((prev) => ({
                    ...prev,
                    password: e.target.value,
                  }))
                }
              />
            </div>
          </div>

          <div className="form-actions-row">
            <button
              type="submit"
              className="btn-primary-sm"
              disabled={editSaving}
            >
              {editSaving ? "Saving Changes..." : "Save Changes"}
            </button>
            <button
              type="button"
              className="btn-secondary-sm"
              onClick={() => setEditingUser(null)}
              disabled={editSaving}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="filter-bar">
        <input
          type="text"
          className="search-input"
          placeholder="Search by name, email, or department..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <select
          className="role-filter-select"
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          aria-label="Filter users by role"
        >
          <option value="all">All Roles</option>
          <option value="scholar">Scholars</option>
          <option value="supervisor">Supervisors</option>
          <option value="rac_member">RAC Members</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      <div className="users-table-wrap">
        <table className="users-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Email</th>
              <th>Role</th>
              <th>Department</th>
              <th>Status</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {usersLoading ? (
              <tr>
                <td colSpan="6" className="table-empty-cell">
                  Loading directory...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan="6" className="table-empty-cell">
                  No matching users found.
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const isSelf = user?.id === u.id;
                return (
                  <tr key={u.id}>
                    <td className="user-name-cell">{u.name}</td>
                    <td>{u.email}</td>
                    <td>
                      <span className="role-tag">
                        {roleLabels[u.role] || u.role}
                      </span>
                    </td>
                    <td>{u.department || "—"}</td>
                    <td>
                      <span
                        className={`status-pill ${
                          u.isActive ? "active" : "inactive"
                        }`}
                      >
                        {u.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <div className="table-action-group">
                        <button
                          type="button"
                          className="btn-edit-row"
                          onClick={() => handleStartEditUser(u)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={`btn-status-toggle ${
                            u.isActive ? "deactivate" : "activate"
                          }`}
                          disabled={isSelf || togglingUserId === u.id}
                          onClick={() => handleToggleUserStatus(u)}
                          title={
                            isSelf
                              ? "Cannot deactivate your own account"
                              : undefined
                          }
                        >
                          {togglingUserId === u.id
                            ? "Updating..."
                            : u.isActive
                            ? "Deactivate"
                            : "Activate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default AdminUserManagement;