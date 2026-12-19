import { useMemo } from "react";

const STATUS_META = [
  { key: "draft", label: "Draft", color: "#64748b" },
  { key: "submitted", label: "Submitted", color: "#2563eb" },
  { key: "resubmission_requested", label: "Resubmission", color: "#d97706" },
  { key: "supervisor_approved", label: "Supervisor Approved", color: "#0284c7" },
  { key: "rac_approved", label: "RAC Approved", color: "#16a34a" },
];

const ROLE_TITLES = {
  admin: "Admin Analytics Overview",
  supervisor: "Supervisor Review Analytics",
  rac_member: "RAC Committee Analytics",
  scholar: "My Progress Analytics",
};

function DashboardAnalyticsSection({ reports = [], role = "scholar" }) {
  const stats = useMemo(() => {
    const list = Array.isArray(reports) ? reports : [];
    const counts = {
      draft: 0,
      submitted: 0,
      resubmission_requested: 0,
      supervisor_approved: 0,
      rac_approved: 0,
    };

    for (const r of list) {
      const status = r?.status;
      if (Object.prototype.hasOwnProperty.call(counts, status)) {
        counts[status] += 1;
      }
    }

    const total = list.length;
    const pending =
      role === "supervisor"
        ? counts.submitted
        : role === "rac_member"
        ? counts.submitted + counts.supervisor_approved
        : counts.submitted +
          counts.supervisor_approved +
          counts.resubmission_requested;

    const approved = counts.supervisor_approved + counts.rac_approved;
    const racCompletedPct =
      total > 0 ? Math.round((counts.rac_approved / total) * 100) : 0;

    return {
      total,
      pending,
      approved,
      resubmission: counts.resubmission_requested,
      racCompletedPct,
      counts,
    };
  }, [reports, role]);

  return (
    <section
      className="panel-card analytics-section"
      aria-label="Dashboard Analytics"
    >
      <div className="analytics-header">
        <div>
          <h3>{ROLE_TITLES[role] || "Dashboard Analytics"}</h3>
          <p className="muted-text">
            RAC completion rate: <strong>{stats.racCompletedPct}%</strong>
          </p>
        </div>
      </div>

      <div className="analytics-kpi-grid">
        <div className="analytics-kpi-card">
          <span className="kpi-label">Total Reports</span>
          <strong className="kpi-value">{stats.total}</strong>
        </div>
        <div className="analytics-kpi-card">
          <span className="kpi-label">Pending Action</span>
          <strong className="kpi-value">{stats.pending}</strong>
        </div>
        <div className="analytics-kpi-card">
          <span className="kpi-label">Approved</span>
          <strong className="kpi-value">{stats.approved}</strong>
        </div>
        <div className="analytics-kpi-card">
          <span className="kpi-label">Resubmission</span>
          <strong className="kpi-value">{stats.resubmission}</strong>
        </div>
      </div>

      <div className="analytics-bars">
        {STATUS_META.map((item) => {
          const count = stats.counts[item.key] || 0;
          const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
          return (
            <div className="analytics-bar-row" key={item.key}>
              <div className="analytics-bar-meta">
                <span>{item.label}</span>
                <span>
                  {count} ({pct}%)
                </span>
              </div>
              <div className="analytics-bar-track">
                <div
                  className="analytics-bar-fill"
                  style={{ width: `${pct}%`, backgroundColor: item.color }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default DashboardAnalyticsSection;