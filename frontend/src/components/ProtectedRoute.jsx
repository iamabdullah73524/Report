import { Navigate } from "react-router-dom";

const ROLE_DASHBOARD_MAP = {
  admin: "/admin/dashboard",
  supervisor: "/supervisor/dashboard",
  rac_member: "/rac/dashboard",
  scholar: "/scholar/dashboard",
};

export function getDashboardPathForRole(role) {
  return ROLE_DASHBOARD_MAP[role] || "/login";
}

function ProtectedRoute({ allowedRoles, children }) {
  const token = localStorage.getItem("report_token");
  const rawUser = localStorage.getItem("report_user");

  if (!token || !rawUser) {
    return <Navigate to="/login" replace />;
  }

  let user = null;
  try {
    user = JSON.parse(rawUser);
  } catch {
    localStorage.removeItem("report_token");
    localStorage.removeItem("report_user");
    return <Navigate to="/login" replace />;
  }

  if (!user || !user.role) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getDashboardPathForRole(user.role)} replace />;
  }

  return children;
}

export default ProtectedRoute;