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

const SCHOLAR_STATUS_LABELS = {
  active: "Active",
  submitted: "Thesis Submitted",
  awarded: "PhD Awarded",
  on_leave: "On Leave",
};

const REPORT_STATUS_LABELS = {
  draft: "Draft",
  submitted: "Submitted",
  resubmission_requested: "Resubmission Requested",
  supervisor_approved: "Supervisor Approved",
  rac_approved: "RAC Approved",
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

const getDefaultDecisionForRole = (currentRole) => {
  if (currentRole === "supervisor") return "supervisor_approved";
  return "rac_approved";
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

  // Day 4: Scholar Enrollment & Committee Mapping state
  const [scholars, setScholars] = useState([]);
  const [scholarsLoading, setScholarsLoading] = useState(false);
  const [myScholarProfile, setMyScholarProfile] = useState(null);
  const [myProfileLoading, setMyProfileLoading] = useState(false);
  const [mappingFeedback, setMappingFeedback] = useState(null);
  const [enrollingScholar, setEnrollingScholar] = useState(false);
  const [enrollForm, setEnrollForm] = useState({
    scholarUserId: "",
    enrollmentNo: "",
    researchTitle: "",
    currentSemester: "1",
    supervisorId: "",
    racMemberIds: [],
  });

  const [editingScholar, setEditingScholar] = useState(null);
  const [savingScholarEdit, setSavingScholarEdit] = useState(false);
  const [editScholarForm, setEditScholarForm] = useState({
    enrollmentNo: "",
    researchTitle: "",
    currentSemester: "1",
    status: "active",
    supervisorId: "",
    racMemberIds: [],
  });

  // Day 5: Semester Progress Reports & Document Uploads state
  const [reports, setReports] = useState([]);
  const [reportsLoading, setReportsLoading] = useState(false);
  const [reportFeedback, setReportFeedback] = useState(null);
  const [submittingReport, setSubmittingReport] = useState(false);
  const [reportFiles, setReportFiles] = useState([]);
  const [fileInputKey, setFileInputKey] = useState(0);
  const [selectedReport, setSelectedReport] = useState(null);
  const [reportForm, setReportForm] = useState({
    semester: "1",
    academicSession: "2026-27 (Odd)",
    workDoneSummary: "",
    publicationsAndConferences: "",
    nextSemesterPlan: "",
  });

  // Day 6: Supervisor & RAC Evaluation Workflow state
  const [reviewingReport, setReviewingReport] = useState(null);
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    decision: getDefaultDecisionForRole(role),
    grade: "",
    remarks: "",
  });

  // Day 7: PDF Download & Admin Evaluation Reset state
  const [downloadingPdfId, setDownloadingPdfId] = useState("");
  const [resettingReportId, setResettingReportId] = useState("");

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

  const fetchScholars = useCallback(async () => {
    const token = localStorage.getItem("report_token");
    if (!token) return;

    setScholarsLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/scholars`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (res.ok && data.success) {
        setScholars(data.scholars || []);
      }
    } catch {
      if (role === "admin") {
        setMappingFeedback({
          type: "error",
          text: "Network error while loading scholar enrollments",
        });
      }
    } finally {
      setScholarsLoading(false);
    }
  }, [role, handleUnauthorized]);

  const fetchMyScholarProfile = useCallback(async () => {
    const token = localStorage.getItem("report_token");
    if (!token) return;

    setMyProfileLoading(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/scholars/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (res.ok && data.success) {
        setMyScholarProfile(data.profile || null);
        if (data.profile?.currentSemester) {
          setReportForm((prev) => ({
            ...prev,
            semester: String(data.profile.currentSemester),
          }));
        }
      }
    } catch {
      setMyScholarProfile(null);
    } finally {
      setMyProfileLoading(false);
    }
  }, [handleUnauthorized]);

  const fetchReports = useCallback(async () => {
    const token = localStorage.getItem("report_token");
    if (!token) return;

    setReportsLoading(true);
    try {
      const endpoint =
        role === "scholar"
          ? `${API_BASE_URL}/api/reports/my`
          : `${API_BASE_URL}/api/reports`;

      const res = await fetch(endpoint, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        handleUnauthorized();
        return;
      }

      const data = await res.json();
      if (res.ok && data.success) {
        setReports(data.reports || []);
      }
    } catch {
      // keep silent on initial load
    } finally {
      setReportsLoading(false);
    }
  }, [role, handleUnauthorized]);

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
      fetchScholars();
      fetchReports();
    } else if (role === "supervisor" || role === "rac_member") {
      fetchScholars();
      fetchReports();
    } else if (role === "scholar") {
      fetchMyScholarProfile();
      fetchReports();
    }
  }, [role, fetchUsers, fetchScholars, fetchMyScholarProfile, fetchReports]);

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

  // Day 4 Handlers: Scholar Enrollment & Committee Mapping
  const toggleRacSelection = (setter, memberId) => {
    setter((prev) => {
      const exists = prev.racMemberIds.includes(memberId);
      return {
        ...prev,
        racMemberIds: exists
          ? prev.racMemberIds.filter((id) => id !== memberId)
          : [...prev.racMemberIds, memberId],
      };
    });
  };

  const handleEnrollScholar = async (e) => {
    e.preventDefault();
    setMappingFeedback(null);

    const token = localStorage.getItem("report_token");
    if (!token) return handleUnauthorized();

    setEnrollingScholar(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/scholars`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          scholarUserId: enrollForm.scholarUserId,
          enrollmentNo: enrollForm.enrollmentNo.trim(),
          researchTitle: enrollForm.researchTitle.trim(),
          currentSemester: Number(enrollForm.currentSemester) || 1,
          supervisorId: enrollForm.supervisorId,
          racMemberIds: enrollForm.racMemberIds,
        }),
      });

      if (res.status === 401) return handleUnauthorized();

      const data = await res.json();
      if (!res.ok || !data.success) {
        setMappingFeedback({
          type: "error",
          text: data.message || "Failed to enroll scholar.",
        });
        return;
      }

      setEnrollForm({
        scholarUserId: "",
        enrollmentNo: "",
        researchTitle: "",
        currentSemester: "1",
        supervisorId: "",
        racMemberIds: [],
      });
      setMappingFeedback({
        type: "success",
        text: data.message || "Scholar enrolled and committee mapped successfully.",
      });
      fetchScholars();
    } catch {
      setMappingFeedback({
        type: "error",
        text: "Network error while enrolling scholar.",
      });
    } finally {
      setEnrollingScholar(false);
    }
  };

  const handleStartEditScholar = (record) => {
    setMappingFeedback(null);
    setEditingScholar(record);
    setEditScholarForm({
      enrollmentNo: record.enrollmentNo || "",
      researchTitle: record.researchTitle || "",
      currentSemester: String(record.currentSemester || 1),
      status: record.status || "active",
      supervisorId: record.supervisor?.id || "",
      racMemberIds: (record.racMembers || []).map((m) => m.id),
    });
  };

  const handleSaveScholarEdit = async (e) => {
    e.preventDefault();
    if (!editingScholar) return;
    setMappingFeedback(null);

    const token = localStorage.getItem("report_token");
    if (!token) return handleUnauthorized();

    setSavingScholarEdit(true);
    try {
      const res = await fetch(`${API_BASE_URL}/api/scholars/${editingScholar.id}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          enrollmentNo: editScholarForm.enrollmentNo.trim(),
          researchTitle: editScholarForm.researchTitle.trim(),
          currentSemester: Number(editScholarForm.currentSemester) || 1,
          status: editScholarForm.status,
          supervisorId: editScholarForm.supervisorId,
          racMemberIds: editScholarForm.racMemberIds,
        }),
      });

      if (res.status === 401) return handleUnauthorized();

      const data = await res.json();
      if (!res.ok || !data.success) {
        setMappingFeedback({
          type: "error",
          text: data.message || "Failed to update scholar mapping.",
        });
        return;
      }

      setScholars((prev) =>
        prev.map((item) => (item.id === editingScholar.id ? data.profile : item))
      );
      setEditingScholar(null);
      setMappingFeedback({
        type: "success",
        text: data.message || "Scholar mapping updated successfully.",
      });
    } catch {
      setMappingFeedback({
        type: "error",
        text: "Network error while updating scholar mapping.",
      });
    } finally {
      setSavingScholarEdit(false);
    }
  };

  // Day 5 Handlers: Semester Progress Report Submission & Document Upload
  const handleLoadDraftIntoForm = (rep) => {
    setReportFeedback(null);
    setReportForm({
      semester: String(rep.semester),
      academicSession: rep.academicSession || "",
      workDoneSummary: rep.workDoneSummary || "",
      publicationsAndConferences: rep.publicationsAndConferences || "",
      nextSemesterPlan: rep.nextSemesterPlan || "",
    });
    document
      .querySelector(".scholar-report-section")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleSubmitProgressReport = async (actionType) => {
    setReportFeedback(null);

    if (!reportForm.workDoneSummary.trim()) {
      setReportFeedback({
        type: "error",
        text: "Please enter your research progress summary before saving or submitting.",
      });
      return;
    }

    const token = localStorage.getItem("report_token");
    if (!token) return handleUnauthorized();

    setSubmittingReport(true);
    try {
      const formData = new FormData();
      formData.append("semester", reportForm.semester);
      formData.append("academicSession", reportForm.academicSession.trim());
      formData.append("workDoneSummary", reportForm.workDoneSummary.trim());
      formData.append(
        "publicationsAndConferences",
        reportForm.publicationsAndConferences.trim()
      );
      formData.append("nextSemesterPlan", reportForm.nextSemesterPlan.trim());
      formData.append("action", actionType);

      reportFiles.forEach((file) => {
        formData.append("documents", file);
      });

      const res = await fetch(`${API_BASE_URL}/api/reports`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      if (res.status === 401) return handleUnauthorized();

      const data = await res.json();
      if (!res.ok || !data.success) {
        setReportFeedback({
          type: "error",
          text: data.message || "Failed to save progress report.",
        });
        return;
      }

      setReportFiles([]);
      setFileInputKey((k) => k + 1);
      if (actionType === "submit") {
        setReportForm((prev) => ({
          ...prev,
          workDoneSummary: "",
          publicationsAndConferences: "",
          nextSemesterPlan: "",
        }));
      }
      setReportFeedback({
        type: "success",
        text: data.message || "Semester progress report saved.",
      });
      fetchReports();
    } catch {
      setReportFeedback({
        type: "error",
        text: "Network error while uploading progress report.",
      });
    } finally {
      setSubmittingReport(false);
    }
  };

  // Day 6 Handlers: Supervisor & RAC Evaluation Workflow
  const handleStartReviewReport = (rep) => {
    setReviewFeedback(null);
    setSelectedReport(null);
    setReviewingReport(rep);
    setReviewForm({
      decision: getDefaultDecisionForRole(role),
      grade:
        role === "supervisor"
          ? rep.supervisorGrade || ""
          : rep.racGrade || "",
      remarks:
        role === "supervisor"
          ? rep.supervisorRemarks || ""
          : rep.racRemarks || "",
    });
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewingReport) return;
    setReviewFeedback(null);

    if (!reviewForm.remarks.trim()) {
      setReviewFeedback({
        type: "error",
        text: "Please provide evaluation remarks before submitting.",
      });
      return;
    }

    const token = localStorage.getItem("report_token");
    if (!token) return handleUnauthorized();

    setReviewSaving(true);
    try {
      const res = await fetch(
        `${API_BASE_URL}/api/reports/${reviewingReport.id}/review`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            decision: reviewForm.decision,
            grade: reviewForm.grade.trim(),
            remarks: reviewForm.remarks.trim(),
          }),
        }
      );

      if (res.status === 401) return handleUnauthorized();

      const data = await res.json();
      if (!res.ok || !data.success) {
        setReviewFeedback({
          type: "error",
          text: data.message || "Failed to record evaluation.",
        });
        return;
      }

      setReports((prev) =>
        prev.map((item) => (item.id === reviewingReport.id ? data.report : item))
      );
      setReviewingReport(null);
      setReviewFeedback({
        type: "success",
        text: data.message || "Evaluation recorded successfully.",
      });
    } catch {
      setReviewFeedback({
        type: "error",
        text: "Network error while saving evaluation.",
      });
    } finally {
      setReviewSaving(false);
    }
  };

  // Day 7 Handlers: PDF Download & Admin Reset Evaluation
  const handleDownloadPdf = async (rep) => {
    const token = localStorage.getItem("report_token");
    if (!token) return handleUnauthorized();

    setDownloadingPdfId(rep.id);
    try {
      const res = await fetch(`${API_BASE_URL}/api/reports/${rep.id}/pdf`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) return handleUnauthorized();

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        const msg = errData.message || "Could not download PDF report.";
        if (role === "scholar") {
          setReportFeedback({ type: "error", text: msg });
        } else {
          setReviewFeedback({ type: "error", text: msg });
        }
        return;
      }

      const blob = await res.blob();
      const disposition = res.headers.get("Content-Disposition") || "";
      const match = disposition.match(/filename="?([^"]+)"?/i);
      const fileName =
        match?.[1] || `RAC_Report_Semester_${rep.semester}.pdf`;

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch {
      const msg = "Network error while downloading PDF report.";
      if (role === "scholar") {
        setReportFeedback({ type: "error", text: msg });
      } else {
        setReviewFeedback({ type: "error", text: msg });
      }
    } finally {
      setDownloadingPdfId("");
    }
  };

  const handleResetEvaluation = async (rep) => {
    setReviewFeedback(null);
    const token = localStorage.getItem("report_token");
    if (!token) return handleUnauthorized();

    setResettingReportId(rep.id);
    try {
      const res = await fetch(`${API_BASE_URL}/api/reports/${rep.id}/reset`, {
        method: "PUT",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (res.status === 401) return handleUnauthorized();

      const data = await res.json();
      if (!res.ok || !data.success) {
        setReviewFeedback({
          type: "error",
          text: data.message || "Failed to reset report evaluation.",
        });
        return;
      }

      setReports((prev) =>
        prev.map((item) => (item.id === rep.id ? data.report : item))
      );
      if (selectedReport?.id === rep.id) {
        setSelectedReport(data.report);
      }
      setReviewFeedback({
        type: "success",
        text: data.message || "Evaluation reset to Submitted successfully.",
      });
    } catch {
      setReviewFeedback({
        type: "error",
        text: "Network error while resetting evaluation.",
      });
    } finally {
      setResettingReportId("");
    }
  };

  const config = ROLE_CONFIG[role] || ROLE_CONFIG.scholar;

  const enrolledScholarUserIds = new Set(
    scholars.map((s) => s.scholar?.id).filter(Boolean)
  );
  const availableScholarAccounts = users.filter(
    (u) => u.role === "scholar" && u.isActive && !enrolledScholarUserIds.has(u.id)
  );
  const supervisorAccounts = users.filter(
    (u) => u.role === "supervisor" && u.isActive
  );
  const racMemberAccounts = users.filter(
    (u) => u.role === "rac_member" && u.isActive
  );

  const computedStats = (() => {
    if (role === "admin") {
      return [
        {
          label: "Enrolled Scholars",
          value: String(scholars.length),
          sub: `${
            users.filter((u) => u.role === "scholar" && u.isActive).length
          } scholar accounts`,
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
          sub: "Active faculty panel members",
        },
        {
          label: "Submitted Reports",
          value: String(reports.filter((r) => r.status !== "draft").length),
          sub: `${reports.length} total semester records`,
        },
      ];
    }

    if (role === "supervisor") {
      return [
        {
          label: "Assigned Scholars",
          value: String(scholars.length),
          sub: "Under your supervision",
        },
        {
          label: "Reports to Review",
          value: String(reports.filter((r) => r.status === "submitted").length),
          sub: "Awaiting supervisor review",
        },
        {
          label: "Approved Semesters",
          value: String(
            reports.filter(
              (r) =>
                r.status === "supervisor_approved" || r.status === "rac_approved"
            ).length
          ),
          sub: "Forwarded to RAC",
        },
      ];
    }

    if (role === "rac_member") {
      return [
        {
          label: "Assigned Panels",
          value: String(scholars.length),
          sub: "Active RAC committees",
        },
        {
          label: "Submitted Reports",
          value: String(reports.length),
          sub: "Available for committee view",
        },
        {
          label: "RAC Approved",
          value: String(
            reports.filter((r) => r.status === "rac_approved").length
          ),
          sub: "Completed evaluations",
        },
      ];
    }

    if (role === "scholar") {
      const submittedCount = reports.filter((r) => r.status !== "draft").length;
      const draftCount = reports.filter((r) => r.status === "draft").length;
      return [
        {
          label: "Current Semester",
          value: myScholarProfile
            ? `Sem ${myScholarProfile.currentSemester}`
            : "Unassigned",
          sub: myScholarProfile
            ? myScholarProfile.enrollmentNo
            : "Awaiting enrollment",
        },
        {
          label: "Submitted Reports",
          value: String(submittedCount),
          sub: `${draftCount} saved draft${draftCount === 1 ? "" : "s"}`,
        },
        {
          label: "RAC Status",
          value: myScholarProfile
            ? SCHOLAR_STATUS_LABELS[myScholarProfile.status] || "Active"
            : "Pending",
          sub: myScholarProfile?.supervisor
            ? `Supervisor: ${myScholarProfile.supervisor.name}`
            : "Committee not mapped yet",
        },
      ];
    }

    return config.stats;
  })();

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

        {role === "scholar" && (
          <section className="panel-card scholar-profile-section">
            <div className="panel-header-row">
              <div>
                <h3>My Research & RAC Committee</h3>
                <p className="panel-subtitle">
                  Your official PhD enrollment details, assigned Supervisor, and RAC committee members.
                </p>
              </div>
              <button
                type="button"
                className="btn-secondary-sm"
                onClick={fetchMyScholarProfile}
                disabled={myProfileLoading}
              >
                {myProfileLoading ? "Refreshing..." : "Refresh"}
              </button>
            </div>

            {myProfileLoading ? (
              <p className="panel-subtitle">Loading your academic record...</p>
            ) : !myScholarProfile ? (
              <div className="empty-state-box">
                Your academic enrollment and RAC committee have not been mapped yet. Please contact the RAC / Department Admin.
              </div>
            ) : (
              <div className="scholar-overview-grid">
                <div className="overview-item">
                  <span className="overview-label">Enrollment Number</span>
                  <span className="overview-value">
                    {myScholarProfile.enrollmentNo}
                  </span>
                </div>
                <div className="overview-item">
                  <span className="overview-label">Current Semester</span>
                  <span className="overview-value">
                    Semester {myScholarProfile.currentSemester}
                  </span>
                </div>
                <div className="overview-item">
                  <span className="overview-label">Academic Status</span>
                  <span className="overview-value">
                    {SCHOLAR_STATUS_LABELS[myScholarProfile.status] ||
                      myScholarProfile.status}
                  </span>
                </div>
                <div className="overview-item overview-span-full">
                  <span className="overview-label">Research Topic / Title</span>
                  <span className="overview-value">
                    {myScholarProfile.researchTitle}
                  </span>
                </div>
                <div className="overview-item">
                  <span className="overview-label">Assigned Supervisor</span>
                  <span className="overview-value">
                    {myScholarProfile.supervisor?.name || "—"}
                  </span>
                  <span className="overview-sub">
                    {myScholarProfile.supervisor?.email}
                    {myScholarProfile.supervisor?.department
                      ? ` • ${myScholarProfile.supervisor.department}`
                      : ""}
                  </span>
                </div>
                <div className="overview-item">
                  <span className="overview-label">RAC Committee Members</span>
                  {myScholarProfile.racMembers?.length > 0 ? (
                    <div className="rac-chip-list">
                      {myScholarProfile.racMembers.map((member) => (
                        <span key={member.id} className="rac-chip">
                          {member.name} ({member.email})
                        </span>
                      ))}
                    </div>
                  ) : (
                    <span className="overview-sub">No RAC members assigned yet</span>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {role === "scholar" && (
          <section className="panel-card scholar-report-section">
            <div className="panel-header-row">
              <div>
                <h3>Semester Progress Report & Document Upload</h3>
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
                      Research Progress & Work Done Summary *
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
                    <label htmlFor="report-next-plan">
                      Plan for Next Semester
                    </label>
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
                    {submittingReport
                      ? "Uploading..."
                      : "Submit Semester Report"}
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
                    Evaluation Feedback — Semester {selectedReport.semester} (
                    {REPORT_STATUS_LABELS[selectedReport.status] ||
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
                      {selectedReport.racRemarks ||
                        "No RAC remarks recorded yet."}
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
                                {ROLE_LABELS[item.reviewerRole] ||
                                  item.reviewerRole}
                                )
                              </strong>
                              <span className="role-tag">
                                {REPORT_STATUS_LABELS[item.decision] ||
                                  item.decision}
                                {item.grade ? ` • Grade: ${item.grade}` : ""}
                              </span>
                            </div>
                            {item.remarks && (
                              <p className="overview-sub">{item.remarks}</p>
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
                        <td className="user-name-cell">
                          Semester {rep.semester}
                        </td>
                        <td>{rep.academicSession || "—"}</td>
                        <td className="summary-preview-cell">
                          {rep.workDoneSummary}
                        </td>
                        <td>
                          {rep.attachments?.length > 0 ? (
                            <div className="doc-links-col">
                              {rep.attachments.map((att, idx) => (
                                <a
                                  key={`${att.fileName}-${idx}`}
                                  href={`${API_BASE_URL}${att.fileUrl}`}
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
                            {REPORT_STATUS_LABELS[rep.status] || rep.status}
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
        )}

        {(role === "supervisor" || role === "rac_member") && (
          <section className="panel-card assigned-scholars-section">
            <div className="panel-header-row">
              <div>
                <h3>
                  {role === "supervisor"
                    ? "My Assigned PhD Scholars"
                    : "My RAC Committee Scholars"}
                </h3>
                <p className="panel-subtitle">
                  {role === "supervisor"
                    ? "PhD scholars currently assigned under your research supervision."
                    : "PhD scholars for whom you serve as a Research Advisory Committee (RAC) member."}
                </p>
              </div>
              <button
                type="button"
                className="btn-secondary-sm"
                onClick={fetchScholars}
                disabled={scholarsLoading}
              >
                {scholarsLoading ? "Refreshing..." : "Refresh"}
              </button>
            </div>

            <div className="users-table-wrap">
              <table className="users-table">
                <thead>
                  <tr>
                    <th>Enrollment No</th>
                    <th>Scholar</th>
                    <th>Research Title</th>
                    <th>Semester</th>
                    <th>Supervisor</th>
                    <th>RAC Panel</th>
                  </tr>
                </thead>
                <tbody>
                  {scholarsLoading ? (
                    <tr>
                      <td colSpan="6" className="table-empty-cell">
                        Loading assigned scholars...
                      </td>
                    </tr>
                  ) : scholars.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="table-empty-cell">
                        No PhD scholars assigned to you yet.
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
                          <div className="cell-subtext">
                            {item.scholar?.email}
                          </div>
                        </td>
                        <td>{item.researchTitle}</td>
                        <td>
                          <span className="role-tag">
                            Sem {item.currentSemester}
                          </span>
                        </td>
                        <td>{item.supervisor?.name || "—"}</td>
                        <td>
                          {item.racMembers?.length > 0
                            ? item.racMembers.map((m) => m.name).join(", ")
                            : "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {(role === "admin" || role === "supervisor" || role === "rac_member") && (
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
                          <option value="rac_approved">
                            RAC Approved
                          </option>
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
                    <span className="overview-label">
                      Publications & Conferences
                    </span>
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
                  ) : reports.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="table-empty-cell">
                        No semester progress reports submitted yet.
                      </td>
                    </tr>
                  ) : (
                    reports.map((rep) => (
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
                            <div className="cell-subtext">
                              {rep.academicSession}
                            </div>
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
                                  href={`${API_BASE_URL}${att.fileUrl}`}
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
                            {REPORT_STATUS_LABELS[rep.status] || rep.status}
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
        )}

        {role === "admin" && (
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
                {enrollingScholar
                  ? "Enrolling Scholar..."
                  : "Enroll & Map Committee"}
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
                        const checked = editScholarForm.racMemberIds.includes(
                          rac.id
                        );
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
                          <div className="cell-subtext">
                            {item.scholar?.email}
                          </div>
                        </td>
                        <td>{item.researchTitle}</td>
                        <td>
                          <span className="role-tag">
                            Sem {item.currentSemester}
                          </span>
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
        )}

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