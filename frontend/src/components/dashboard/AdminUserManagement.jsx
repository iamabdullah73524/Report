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
    <section className="panel-card admin-users-section">
      <div className="panel-header-row">
        <div>
          <h3>User &amp; Role Management</h3>
          <p className="panel-subtitle">
            Create accounts for Scholars, Supervisors, and RAC Members, edit
            profiles, or activate/deactivate access.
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
        <div
          className={`inline-feedback ${
            adminFeedback.type === "error"
              ? "feedback-error"
              : "feedback-success"
          }`}
        >
          {adminFeedback.text}
        </div>
      )}

      <form className="create-user-form" onSubmit={handleCreateUser}>
        <div className="form-grid-5">
          <input
            type="text"
            placeholder="Full Name"
            value={newUserForm.name}
            onChange={(e) =>
              setNewUserForm((prev) => ({ ...prev, name: e.target.value }))
            }
            required
          />
          <input
            type="email"
            placeholder="University Email"
            value={newUserForm.email}
            onChange={(e) =>
              setNewUserForm((prev) => ({ ...prev, email: e.target.value }))
            }
            required
          />
          <input
            type="password"
            placeholder="Temp Password (min 6)"
            minLength={6}
            value={newUserForm.password}
            onChange={(e) =>
              setNewUserForm((prev) => ({ ...prev, password: e.target.value }))
            }
            required
          />
          <select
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
          <input
            type="text"
            placeholder="Department"
            value={newUserForm.department}
            onChange={(e) =>
              setNewUserForm((prev) => ({
                ...prev,
                department: e.target.value,
              }))
            }
          />
        </div>
        <div className="form-actions-row">
          <button
            type="submit"
            className="btn-primary-sm"
            disabled={creatingUser}
          >
            {creatingUser ? "Creating Account..." : "+ Create User Account"}
          </button>
        </div>
      </form>

      {editingUser && (
        <form className="edit-user-card" onSubmit={handleUpdateUser}>
          <div className="panel-header-row">
            <h4>Edit User — {editingUser.email}</h4>
            <button
              type="button"
              className="btn-secondary-sm"
              onClick={() => setEditingUser(null)}
            >
              Cancel
            </button>
          </div>
          <div className="form-grid-5">
            <input
              type="text"
              placeholder="Full Name"
              value={editUserForm.name}
              onChange={(e) =>
                setEditUserForm((prev) => ({ ...prev, name: e.target.value }))
              }
              required
            />
            <input
              type="email"
              placeholder="University Email"
              value={editUserForm.email}
              onChange={(e) =>
                setEditUserForm((prev) => ({ ...prev, email: e.target.value }))
              }
              required
            />
            <select
              value={editUserForm.role}
              onChange={(e) =>
                setEditUserForm((prev) => ({ ...prev, role: e.target.value }))
              }
            >
              <option value="scholar">Scholar</option>
              <option value="supervisor">Supervisor</option>
              <option value="rac_member">RAC Member</option>
              <option value="admin">Admin / RAC</option>
            </select>
            <input
              type="text"
              placeholder="Department"
              value={editUserForm.department}
              onChange={(e) =>
                setEditUserForm((prev) => ({
                  ...prev,
                  department: e.target.value,
                }))
              }
            />
            <input
              type="password"
              placeholder="New Password (optional)"
              minLength={6}
              value={editUserForm.password}
              onChange={(e) =>
                setEditUserForm((prev) => ({
                  ...prev,
                  password: e.target.value,
                }))
              }
            />
          </div>
          <div className="form-actions-row">
            <button
              type="submit"
              className="btn-primary-sm"
              disabled={editSaving}
            >
              {editSaving ? "Saving Changes..." : "Save User Changes"}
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
        >
          <option value="all">All Roles</option>
          <option value="admin">Admin / RAC</option>
          <option value="supervisor">Supervisor</option>
          <option value="rac_member">RAC Member</option>
          <option value="scholar">Scholar</option>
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
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {usersLoading ? (
              <tr>
                <td colSpan="6" className="table-empty-cell">
                  Loading users...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan="6" className="table-empty-cell">
                  No matching user accounts found.
                </td>
              </tr>
            ) : (
              users.map((item) => {
                const isSelf = user?.id === item.id;
                return (
                  <tr key={item.id}>
                    <td className="user-name-cell">{item.name}</td>
                    <td>{item.email}</td>
                    <td>
                      <span className="role-tag">
                        {roleLabels[item.role] || item.role}
                      </span>
                    </td>
                    <td>{item.department || "—"}</td>
                    <td>
                      <span
                        className={`status-pill ${
                          item.isActive ? "status-active" : "status-inactive"
                        }`}
                      >
                        {item.isActive ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <div className="action-btn-group">
                        <button
                          type="button"
                          className="btn-edit-row"
                          onClick={() => handleStartEditUser(item)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={
                            item.isActive
                              ? "btn-deactivate"
                              : "btn-activate"
                          }
                          disabled={isSelf || togglingUserId === item.id}
                          onClick={() => {
                            if (item.isActive) {
                              const ok = window.confirm(
                                `Deactivate account for ${item.name} (${item.email})? They won't be able to log in until reactivated.`
                              );
                              if (!ok) return;
                            }
                            handleToggleUserStatus(item);
                          }}
                        >
                          {togglingUserId === item.id
                            ? "Updating..."
                            : item.isActive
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