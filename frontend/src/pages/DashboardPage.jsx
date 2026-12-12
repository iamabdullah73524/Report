import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./DashboardPage.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

const ROLE_LABELS = {
  admin: "Admin / RAC",
  supervisor: "Supervisor",
  rac_member: "RAC Member",
  scholar: "Scholar",
};

const ROLE_CONFIG = {
  admin: {
    badge: "Admin / RAC",
    title: "RAC & Department Administration Portal",
    subtitle:
      "Manage PhD scholar enrollments, assign supervisors & RAC members, monitor semester submissions, and generate official RAC reports.",
    stats: [
      { label: "Active Scholars", value: "0", sub: "Ready for enrollment" },
      { label: "Supervisors & RAC", value: "0", sub: "Faculty panel setup" },
      { label: "Pending RAC Reviews", value: "0", sub: "No pending queue" },
    ],
    modules: [
      "Scholar Registration & Enrollment",
      "Supervisor & RAC Committee Mapping",
      "Department Directory & Filters",
      "Official RAC PDF Report Archive",
    ],
  },
  supervisor: {
    badge: "Supervisor",
    title: "Research Supervisor Workspace",
    subtitle:
      "Review assigned PhD scholars' semester progress reports, inspect uploaded research documents, and record remarks or resubmission requests.",
    stats: [
      { label: "Assigned Scholars", value: "0", sub: "Under supervision" },
      { label: "Reports to Review", value: "0", sub: "Awaiting feedback" },
      { label: "Approved Semesters", value: "0", sub: "Forwarded to RAC" },
    ],
    modules: [
      "Assigned PhD Scholars List",
      "Semester Report Review & Remarks",
      "Resubmission Request Tracking",
      "Supervisor Evaluation History",
    ],
  },
  rac_member: {
    badge: "RAC Member",
    title: "Research Advisory Committee (RAC) Panel",
    subtitle:
      "Evaluate semester-wise progress presentations, record committee recommendations, and review verified scholar research milestones.",
    stats: [
      { label: "Assigned Panels", value: "0", sub: "Active RAC committees" },
      { label: "Pending Evaluations", value: "0", sub: "Ready for grading" },
      { label: "Completed Meetings", value: "0", sub: "Signed evaluations" },
    ],
    modules: [
      "RAC Committee Scholar Roster",
      "Semester Evaluation & Grading Form",
      "Committee Remarks & Recommendations",
      "RAC Meeting Summary Records",
    ],
  },
  scholar: {
    badge: "Scholar",
    title: "PhD Scholar Research Dashboard",
    subtitle:
      "Submit semester progress reports, upload publications and academic documents, and track Supervisor and RAC evaluation status.",
    stats: [
      { label: "Current Semester", value: "Sem 1", sub: "Academic progress" },
      { label: "Submitted Reports", value: "0", sub: "Draft & submitted" },
      { label: "RAC Status", value: "Active", sub: "Good standing" },
    ],
    modules: [
      "Submit Semester Progress Report",
      "Upload Research Documents & Papers",
      "Supervisor & RAC Feedback Timeline",
      "Download Approved RAC Reports",
    ],
  },
};

function DashboardPage({ role }) {
  const navigate = useNavigate();
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("report_user")) || null;
    } catch {
      return null;
    }
  });

  // Account Settings: Toggle open/close states for forms
  const [isProfileFormOpen, setIsProfileFormOpen] = useState(false);
  const [isPasswordFormOpen, setIsPasswordFormOpen] = useState(false);

  // Account Settings: Profile state
  const [profileForm, setProfileForm] = useState({ name: "", department: "" });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState(null);

  // Account Settings: Change Password state
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState(null);

  // Admin User Management state
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [roleFilter, setRoleFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [adminFeedback, setAdminFeedback] = useState(null);
  const [creatingUser, setCreatingUser] = useState(false);
  const [togglingUserId, setTogglingUserId] = useState("");
  const [newUserForm, setNewUserForm] = useState({
    name: "",
    email: "",
    password: "",
    role: "scholar",
    department: "",
  });

  // Admin Edit User state
  const [editingUser, setEditingUser] = useState(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editUserForm, setEditUserForm] = useState({
    name: "",
    email: "",
    role: "scholar",
    department: "",
    password: "",
  });

  const handleUnauthorized = useCallback(() => {
    localStorage.removeItem("report_token");
    localStorage.removeItem("report_user");
    navigate("/login", { replace: true });
  }, [navigate]);

  const fetchUsers = useCallback(async () => {
    const token = localStorage.getItem("report_token");
    if (!token) return;

    setUsersLoading(true);
    try {
      const params = new URLSearchParams();
      if (roleFilter !== "all") params.set("role", roleFilter);
      if (searchQuery.trim()) params.set("search", searchQuery.trim());

      const queryString = params.toString();
      const url = `${API_BASE_URL}/api/users${queryString ? `?${queryString}` : ""}`;

      const res = await fetch(url, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (res.ok && data.success) {
        setUsers(data.users || []);
      } else {
        setAdminFeedback({
          type: "error",
          text: data.message || "Failed to load users",
        });
      }
    } catch {
      setAdminFeedback({
        type: "error",
        text: "Network error while loading user list",
      });
    } finally {
      setUsersLoading(false);
    }
  }, [roleFilter, searchQuery, handleUnauthorized]);

  useEffect(() => {
    const token = localStorage.getItem("report_token");
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }

    fetch(`${API_BASE_URL}/api/auth/me`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error("Session expired");
        }
        return res.json();
      })
      .then((data) => {
        if (data.success && data.user) {
          setUser(data.user);
          setProfileForm({
            name: data.user.name || "",
            department: data.user.department || "",
          });
          localStorage.setItem("report_user", JSON.stringify(data.user));
        }
      })
      .catch(() => {
        handleUnauthorized();
      });
  }, [navigate, handleUnauthorized]);

  useEffect(() => {
    if (role === "admin") {
      fetchUsers();
    }
  }, [role, fetchUsers]);

  const handleLogout = () => {
    localStorage.removeItem("report_token");
    localStorage.removeItem("report_user");
    navigate("/login", { replace: true });
  };

  const handleOpenProfileForm = () => {
    setProfileFeedback(null);
    setProfileForm({
      name: user?.name || "",
      department: user?.department || "",
    });
    setIsProfileFormOpen(true);
  };

  const handleOpenPasswordForm = () => {
    setPasswordFeedback(null);
    setPasswordForm({
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    });
    setIsPasswordFormOpen(true);
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    setProfileFeedback(null);

    if (!profileForm.name.trim()) {
      setProfileFeedback({ type: "error", text: "Name cannot be empty." });
      return;
    }

    const token = localStorage.getItem("report_token");
    if (!token) return handleUnauthorized();

    setProfileSaving(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/profile`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: profileForm.name.trim(),
          department: profileForm.department.trim(),
        }),
      });

      if (res.status === 401) return handleUnauthorized();

      const data = await res.json();
      if (!res.ok || !data.success) {
        setProfileFeedback({
          type: "error",
          text: data.message || "Could not update profile.",
        });
        return;
      }

      setUser(data.user);
      setProfileForm({
        name: data.user.name || "",
        department: data.user.department || "",
      });
      localStorage.setItem("report_user", JSON.stringify(data.user));
      setIsProfileFormOpen(false);
      setProfileFeedback({
        type: "success",
        text: data.message || "Profile updated successfully.",
      });
      if (role === "admin") {
        fetchUsers();
      }
    } catch {
      setProfileFeedback({
        type: "error",
        text: "Network error while updating profile.",
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordSubmit = async (e) => {
    e.preventDefault();
    setPasswordFeedback(null);

    if (passwordForm.newPassword.length < 6) {
      setPasswordFeedback({
        type: "error",
        text: "New password must be at least 6 characters long.",
      });
      return;
    }

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordFeedback({
        type: "error",
        text: "New password and confirm password do not match.",
      });
      return;
    }

    const token = localStorage.getItem("report_token");
    if (!token) return handleUnauthorized();

    setPasswordSaving(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/auth/password`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          currentPassword: passwordForm.currentPassword,
          newPassword: passwordForm.newPassword,
        }),
      });

      if (res.status === 401) {
        const data = await res.json().catch(() => ({}));
        setPasswordFeedback({
          type: "error",
          text: data.message || "Current password is incorrect.",
        });
        return;
      }

      const data = await res.json();
      if (!res.ok || !data.success) {
        setPasswordFeedback({
          type: "error",
          text: data.message || "Could not change password.",
        });
        return;
      }

      setPasswordForm({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      setIsPasswordFormOpen(false);
      setPasswordFeedback({
        type: "success",
        text: data.message || "Password updated successfully.",
      });
    } catch {
      setPasswordFeedback({
        type: "error",
        text: "Network error while changing password.",
      });
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleCreateUser = async (e) => {
    e.preventDefault();
    setAdminFeedback(null);

    const token = localStorage.getItem("report_token");
    if (!token) return handleUnauthorized();

    setCreatingUser(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/users`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name: newUserForm.name.trim(),
          email: newUserForm.email.trim(),
          password: newUserForm.password,
          role: newUserForm.role,
          department: newUserForm.department.trim(),
        }),
      });

      if (res.status === 401) return handleUnauthorized();

      const data = await res.json();
      if (!res.ok || !data.success) {
        setAdminFeedback({
          type: "error",
          text: data.message || "Failed to create user account.",
        });
        return;
      }

      setNewUserForm({
        name: "",
        email: "",
        password: "",
        role: "scholar",
        department: "",
      });
      setAdminFeedback({
        type: "success",
        text: data.message || "User account created successfully.",
      });
      fetchUsers();
    } catch {
      setAdminFeedback({
        type: "error",
        text: "Network error while creating user.",
      });
    } finally {
      setCreatingUser(false);
    }
  };

  const handleStartEditUser = (targetUser) => {
    setAdminFeedback(null);
    setEditingUser(targetUser);
    setEditUserForm({
      name: targetUser.name || "",
      email: targetUser.email || "",
      role: targetUser.role || "scholar",
      department: targetUser.department || "",
      password: "",
    });
  };

  const handleUpdateUser = async (e) => {
    e.preventDefault();
    if (!editingUser) return;
    setAdminFeedback(null);

    const token = localStorage.getItem("report_token");
    if (!token) return handleUnauthorized();

    setEditSaving(true);
    try {
      const payload = {
        name: editUserForm.name.trim(),
        email: editUserForm.email.trim(),
        role: editUserForm.role,
        department: editUserForm.department.trim(),
      };
      if (editUserForm.password.trim()) {
        payload.password = editUserForm.password.trim();
      }

      const res = await fetch(`${API_BASE_URL}/api/users/${editingUser.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 401) return handleUnauthorized();

      const data = await res.json();
      if (!res.ok || !data.success) {
        setAdminFeedback({
          type: "error",
          text: data.message || "Failed to update user details.",
        });
        return;
      }

      setUsers((prev) =>
        prev.map((item) => (item.id === editingUser.id ? data.user : item))
      );

      if (user?.id === editingUser.id) {
        setUser(data.user);
        localStorage.setItem("report_user", JSON.stringify(data.user));
      }

      setEditingUser(null);
      setAdminFeedback({
        type: "success",
        text: data.message || "User details updated successfully.",
      });
    } catch {
      setAdminFeedback({
        type: "error",
        text: "Network error while updating user details.",
      });
    } finally {
      setEditSaving(false);
    }
  };

  const handleToggleUserStatus = async (targetUser) => {
    setAdminFeedback(null);
    const token = localStorage.getItem("report_token");
    if (!token) return handleUnauthorized();

    setTogglingUserId(targetUser.id);
    try {
      const res = await fetch(`${API_BASE_URL}/api/users/${targetUser.id}/status`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ isActive: !targetUser.isActive }),
      });

      if (res.status === 401) return handleUnauthorized();

      const data = await res.json();
      if (!res.ok || !data.success) {
        setAdminFeedback({
          type: "error",
          text: data.message || "Failed to update user status.",
        });
        return;
      }

      setUsers((prev) =>
        prev.map((item) =>
          item.id === targetUser.id ? { ...item, isActive: data.user.isActive } : item
        )
      );
      setAdminFeedback({
        type: "success",
        text: data.message || "User status updated.",
      });
    } catch {
      setAdminFeedback({
        type: "error",
        text: "Network error while updating user status.",
      });
    } finally {
      setTogglingUserId("");
    }
  };

  const config = ROLE_CONFIG[role] || ROLE_CONFIG.scholar;

  const computedStats =
    role === "admin" && users.length > 0
      ? [
          {
            label: "Active Scholars",
            value: String(
              users.filter((u) => u.role === "scholar" && u.isActive).length
            ),
            sub: `${users.filter((u) => u.role === "scholar").length} total scholars`,
          },
          {
            label: "Supervisors & RAC",
            value: String(
              users.filter(
                (u) =>
                  (u.role === "supervisor" || u.role === "rac_member") &&
                  u.isActive
              ).length
            ),
            sub: "Faculty panel members",
          },
          {
            label: "Total Accounts",
            value: String(users.length),
            sub: `${users.filter((u) => u.isActive).length} active accounts`,
          },
        ]
      : config.stats;

  return (
    <div className="dashboard-shell">
      <header className="dashboard-topbar">
        <div className="topbar-left">
          <h1 className="topbar-logo">REPORT</h1>
          <span className="topbar-role-pill">{config.badge}</span>
        </div>

        <div className="topbar-right">
          <div className="topbar-user-info">
            <p className="topbar-user-name">
              {user?.name || "University User"}
            </p>
            <p className="topbar-user-meta">
              {user?.email}
              {user?.department ? ` • ${user.department}` : ""}
            </p>
          </div>
          <button type="button" className="btn-logout" onClick={handleLogout}>
            Logout
          </button>
        </div>
      </header>

      <main className="dashboard-main">
        <section className="welcome-card">
          <h2>
            Welcome, {user?.name || config.badge} — {config.title}
          </h2>
          <p>{config.subtitle}</p>
        </section>

        <section className="stats-grid">
          {computedStats.map((stat) => (
            <div key={stat.label} className="stat-card">
              <p className="stat-label">{stat.label}</p>
              <p className="stat-value">{stat.value}</p>
              <p className="stat-subtext">{stat.sub}</p>
            </div>
          ))}
        </section>

        {role === "admin" && (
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
                    setNewUserForm((prev) => ({
                      ...prev,
                      password: e.target.value,
                    }))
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
                    setNewUserForm((prev) => ({
                      ...prev,
                      department: e.target.value,
                    }))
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
                        setEditUserForm((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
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
                        setEditUserForm((prev) => ({
                          ...prev,
                          email: e.target.value,
                        }))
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
                        setEditUserForm((prev) => ({
                          ...prev,
                          role: e.target.value,
                        }))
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
                              {ROLE_LABELS[u.role] || u.role}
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
        )}

        <section className="panel-card settings-section">
          <h3>Account Settings</h3>
          <p className="panel-subtitle">
            Click a button below to update your profile details or change your password.
          </p>

          <div className="settings-grid">
            <div className="settings-box">
              <div className="settings-box-header">
                <div>
                  <h4>Profile Information</h4>
                  <p className="settings-summary-text">
                    {user?.name || "—"} • {user?.department || "No department set"}
                  </p>
                </div>
                {!isProfileFormOpen && (
                  <button
                    type="button"
                    className="btn-primary-sm"
                    onClick={handleOpenProfileForm}
                  >
                    Edit Profile
                  </button>
                )}
              </div>

              {profileFeedback && (
                <div className={`feedback-banner ${profileFeedback.type}`}>
                  {profileFeedback.text}
                </div>
              )}

              {isProfileFormOpen && (
                <form className="settings-inline-form" onSubmit={handleProfileSubmit}>
                  <div className="form-field">
                    <label htmlFor="profile-name">Full Name</label>
                    <input
                      id="profile-name"
                      type="text"
                      value={profileForm.name}
                      onChange={(e) =>
                        setProfileForm((prev) => ({
                          ...prev,
                          name: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="profile-department">Department</label>
                    <input
                      id="profile-department"
                      type="text"
                      placeholder="e.g. Computer Science"
                      value={profileForm.department}
                      onChange={(e) =>
                        setProfileForm((prev) => ({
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
                      disabled={profileSaving}
                    >
                      {profileSaving ? "Saving..." : "Save Profile"}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary-sm"
                      onClick={() => setIsProfileFormOpen(false)}
                      disabled={profileSaving}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>

            <div className="settings-box">
              <div className="settings-box-header">
                <div>
                  <h4>Account Password</h4>
                  <p className="settings-summary-text">
                    Keep your university account secure with a strong password.
                  </p>
                </div>
                {!isPasswordFormOpen && (
                  <button
                    type="button"
                    className="btn-primary-sm"
                    onClick={handleOpenPasswordForm}
                  >
                    Change Password
                  </button>
                )}
              </div>

              {passwordFeedback && (
                <div className={`feedback-banner ${passwordFeedback.type}`}>
                  {passwordFeedback.text}
                </div>
              )}

              {isPasswordFormOpen && (
                <form
                  className="settings-inline-form"
                  onSubmit={handlePasswordSubmit}
                >
                  <div className="form-field">
                    <label htmlFor="current-password">Current Password</label>
                    <input
                      id="current-password"
                      type="password"
                      value={passwordForm.currentPassword}
                      onChange={(e) =>
                        setPasswordForm((prev) => ({
                          ...prev,
                          currentPassword: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="new-password">New Password</label>
                    <input
                      id="new-password"
                      type="password"
                      placeholder="At least 6 characters"
                      value={passwordForm.newPassword}
                      onChange={(e) =>
                        setPasswordForm((prev) => ({
                          ...prev,
                          newPassword: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>

                  <div className="form-field">
                    <label htmlFor="confirm-password">Confirm New Password</label>
                    <input
                      id="confirm-password"
                      type="password"
                      placeholder="Re-enter new password"
                      value={passwordForm.confirmPassword}
                      onChange={(e) =>
                        setPasswordForm((prev) => ({
                          ...prev,
                          confirmPassword: e.target.value,
                        }))
                      }
                      required
                    />
                  </div>

                  <div className="form-actions-row">
                    <button
                      type="submit"
                      className="btn-primary-sm"
                      disabled={passwordSaving}
                    >
                      {passwordSaving ? "Updating..." : "Update Password"}
                    </button>
                    <button
                      type="button"
                      className="btn-secondary-sm"
                      onClick={() => setIsPasswordFormOpen(false)}
                      disabled={passwordSaving}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </section>

        <section className="modules-card">
          <h3>{config.badge} Workspace Modules</h3>
          <ul className="modules-list">
            {config.modules.map((mod) => (
              <li key={mod} className="module-item">
                <span>{mod}</span>
                <span className="module-badge">Planned</span>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </div>
  );
}

export default DashboardPage;