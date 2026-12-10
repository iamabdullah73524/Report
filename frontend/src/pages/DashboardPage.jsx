import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./DashboardPage.css";

const API_BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:5000";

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
          localStorage.setItem("report_user", JSON.stringify(data.user));
        }
      })
      .catch(() => {
        localStorage.removeItem("report_token");
        localStorage.removeItem("report_user");
        navigate("/login", { replace: true });
      });
  }, [navigate]);

  const handleLogout = () => {
    localStorage.removeItem("report_token");
    localStorage.removeItem("report_user");
    navigate("/login", { replace: true });
  };

  const config = ROLE_CONFIG[role] || ROLE_CONFIG.scholar;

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
          {config.stats.map((stat) => (
            <div key={stat.label} className="stat-card">
              <p className="stat-label">{stat.label}</p>
              <p className="stat-value">{stat.value}</p>
              <p className="stat-subtext">{stat.sub}</p>
            </div>
          ))}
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
