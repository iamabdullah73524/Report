import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AccountSettingsSection from "../components/dashboard/AccountSettingsSection";
import AdminUserManagement from "../components/dashboard/AdminUserManagement";
import DashboardAnalyticsSection from "../components/dashboard/DashboardAnalyticsSection";
import ScholarMappingSection from "../components/dashboard/ScholarMappingSection";
import ScholarReportsSection from "../components/dashboard/ScholarReportsSection";
import SubmittedReportsSection from "../components/dashboard/SubmittedReportsSection";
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

  // Account Settings state
  const [isProfileFormOpen, setIsProfileFormOpen] = useState(false);
  const [isPasswordFormOpen, setIsPasswordFormOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({ name: "", department: "" });
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState(null);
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
  const [editingUser, setEditingUser] = useState(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editUserForm, setEditUserForm] = useState({
    name: "",
    email: "",
    role: "scholar",
    department: "",
    password: "",
  });

  // Scholar Enrollment & Committee Mapping state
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

  // Semester Progress Reports & Evaluation state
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
  const [reviewingReport, setReviewingReport] = useState(null);
  const [reviewSaving, setReviewSaving] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    decision: getDefaultDecisionForRole(role),
    grade: "",
    remarks: "",
  });

  // PDF Download, Reset & Day 8 Search/Filter state
  const [downloadingPdfId, setDownloadingPdfId] = useState("");
  const [resettingReportId, setResettingReportId] = useState("");
  const [reportSearchQuery, setReportSearchQuery] = useState("");
  const [reportStatusFilter, setReportStatusFilter] = useState("all");
  const [reportSemesterFilter, setReportSemesterFilter] = useState("all");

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
      const url = `${API_BASE_URL}/api/users${
        queryString ? `?${queryString}` : ""
      }`;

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
        if (!res.ok) throw new Error("Session expired");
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
      const res = await fetch(
        `${API_BASE_URL}/api/users/${targetUser.id}/status`,
        {
          method: "PATCH",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ isActive: !targetUser.isActive }),
        }
      );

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
          item.id === targetUser.id
            ? { ...item, isActive: data.user.isActive }
            : item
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
        text:
          data.message || "Scholar enrolled and committee mapped successfully.",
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
      const res = await fetch(
        `${API_BASE_URL}/api/scholars/${editingScholar.id}`,
        {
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
        }
      );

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
        prev.map((item) =>
          item.id === editingScholar.id ? data.profile : item
        )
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
        prev.map((item) =>
          item.id === reviewingReport.id ? data.report : item
        )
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
    (u) =>
      u.role === "scholar" &&
      u.isActive &&
      !enrolledScholarUserIds.has(u.id)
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
                r.status === "supervisor_approved" ||
                r.status === "rac_approved"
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
            <p className="topbar-user-name">{user?.name || "University User"}</p>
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

        <DashboardAnalyticsSection reports={reports} role={role} />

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
                    <span className="overview-sub">
                      No RAC members assigned yet
                    </span>
                  )}
                </div>
              </div>
            )}
          </section>
        )}

        {role === "scholar" && (
          <ScholarReportsSection
            apiBaseUrl={API_BASE_URL}
            myScholarProfile={myScholarProfile}
            reports={reports}
            reportsLoading={reportsLoading}
            fetchReports={fetchReports}
            reportFeedback={reportFeedback}
            reportForm={reportForm}
            setReportForm={setReportForm}
            reportFiles={reportFiles}
            setReportFiles={setReportFiles}
            fileInputKey={fileInputKey}
            submittingReport={submittingReport}
            handleSubmitProgressReport={handleSubmitProgressReport}
            selectedReport={selectedReport}
            setSelectedReport={setSelectedReport}
            handleLoadDraftIntoForm={handleLoadDraftIntoForm}
            downloadingPdfId={downloadingPdfId}
            handleDownloadPdf={handleDownloadPdf}
            roleLabels={ROLE_LABELS}
            reportStatusLabels={REPORT_STATUS_LABELS}
          />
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

        {(role === "admin" ||
          role === "supervisor" ||
          role === "rac_member") && (
          <SubmittedReportsSection
            role={role}
            apiBaseUrl={API_BASE_URL}
            reports={reports}
            reportsLoading={reportsLoading}
            fetchReports={fetchReports}
            reviewFeedback={reviewFeedback}
            reviewingReport={reviewingReport}
            setReviewingReport={setReviewingReport}
            reviewForm={reviewForm}
            setReviewForm={setReviewForm}
            reviewSaving={reviewSaving}
            handleStartReviewReport={handleStartReviewReport}
            handleSubmitReview={handleSubmitReview}
            selectedReport={selectedReport}
            setSelectedReport={setSelectedReport}
            downloadingPdfId={downloadingPdfId}
            handleDownloadPdf={handleDownloadPdf}
            resettingReportId={resettingReportId}
            handleResetEvaluation={handleResetEvaluation}
            reportStatusLabels={REPORT_STATUS_LABELS}
            reportSearchQuery={reportSearchQuery}
            setReportSearchQuery={setReportSearchQuery}
            reportStatusFilter={reportStatusFilter}
            setReportStatusFilter={setReportStatusFilter}
            reportSemesterFilter={reportSemesterFilter}
            setReportSemesterFilter={setReportSemesterFilter}
          />
        )}

        {role === "admin" && (
          <ScholarMappingSection
            scholars={scholars}
            scholarsLoading={scholarsLoading}
            fetchScholars={fetchScholars}
            mappingFeedback={mappingFeedback}
            enrollForm={enrollForm}
            setEnrollForm={setEnrollForm}
            enrollingScholar={enrollingScholar}
            handleEnrollScholar={handleEnrollScholar}
            availableScholarAccounts={availableScholarAccounts}
            supervisorAccounts={supervisorAccounts}
            racMemberAccounts={racMemberAccounts}
            toggleRacSelection={toggleRacSelection}
            editingScholar={editingScholar}
            setEditingScholar={setEditingScholar}
            editScholarForm={editScholarForm}
            setEditScholarForm={setEditScholarForm}
            savingScholarEdit={savingScholarEdit}
            handleStartEditScholar={handleStartEditScholar}
            handleSaveScholarEdit={handleSaveScholarEdit}
          />
        )}

        {role === "admin" && (
          <AdminUserManagement
            user={user}
            users={users}
            usersLoading={usersLoading}
            roleLabels={ROLE_LABELS}
            adminFeedback={adminFeedback}
            creatingUser={creatingUser}
            newUserForm={newUserForm}
            setNewUserForm={setNewUserForm}
            handleCreateUser={handleCreateUser}
            editingUser={editingUser}
            setEditingUser={setEditingUser}
            editSaving={editSaving}
            editUserForm={editUserForm}
            setEditUserForm={setEditUserForm}
            handleStartEditUser={handleStartEditUser}
            handleUpdateUser={handleUpdateUser}
            togglingUserId={togglingUserId}
            handleToggleUserStatus={handleToggleUserStatus}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            roleFilter={roleFilter}
            setRoleFilter={setRoleFilter}
            fetchUsers={fetchUsers}
          />
        )}

        <AccountSettingsSection
          user={user}
          isProfileFormOpen={isProfileFormOpen}
          setIsProfileFormOpen={setIsProfileFormOpen}
          profileForm={profileForm}
          setProfileForm={setProfileForm}
          profileSaving={profileSaving}
          profileFeedback={profileFeedback}
          handleOpenProfileForm={handleOpenProfileForm}
          handleProfileSubmit={handleProfileSubmit}
          isPasswordFormOpen={isPasswordFormOpen}
          setIsPasswordFormOpen={setIsPasswordFormOpen}
          passwordForm={passwordForm}
          setPasswordForm={setPasswordForm}
          passwordSaving={passwordSaving}
          passwordFeedback={passwordFeedback}
          handleOpenPasswordForm={handleOpenPasswordForm}
          handlePasswordSubmit={handlePasswordSubmit}
        />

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