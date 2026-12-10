import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { getDashboardPathForRole } from "../components/ProtectedRoute";
import "./LoginPage.css";

const API_BASE_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5000";

const ROLES = [
  { value: "admin", label: "Admin / RAC" },
  { value: "supervisor", label: "Supervisor" },
  { value: "rac_member", label: "RAC Member" },
  { value: "scholar", label: "Scholar" },
];

function LoginPage() {
  const navigate = useNavigate();
  const [role, setRole] = useState("scholar");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [statusMessage, setStatusMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage("");
    setStatusMessage("");

    if (!email.trim() || !password.trim()) {
      setErrorMessage("Please enter both email address and password.");
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch(`${API_BASE_URL}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
          role,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setErrorMessage(data.message || "Login failed. Please check your details.");
        return;
      }

      localStorage.setItem("report_token", data.token);
      localStorage.setItem("report_user", JSON.stringify(data.user));

      setStatusMessage(
        `Welcome, ${data.user.name} (${data.user.role}). Redirecting...`
      );

      const targetPath = getDashboardPathForRole(data.user.role);
      navigate(targetPath, { replace: true });
    } catch {
      setErrorMessage(
        "Unable to reach the server. Please ensure the backend is running on port 5000."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="login-wrapper">
      <section className="login-brand-panel">
        <div>
          <span className="brand-badge">University Research Portal</span>
          <h1 className="brand-title">REPORT</h1>
          <p className="brand-subtitle">
            RAC (Research Advisory Committee) PhD Scholar Management System
          </p>
          <p className="brand-description">
            Centralized academic platform to manage PhD scholars, supervisors,
            RAC evaluations, semester progress reports, academic documents, and
            automated RAC PDF reports.
          </p>

          <ul className="brand-highlights">
            <li>• Semester-wise progress tracking &amp; document records</li>
            <li>• Supervisor review, remarks, approvals &amp; resubmissions</li>
            <li>• Role-based access for Admin/RAC, Supervisors, RAC &amp; Scholars</li>
          </ul>
        </div>

        <div className="brand-footer-note">
          REPORT Academic Management System • Authorized University Access Only
        </div>
      </section>

      <section className="login-form-panel">
        <div className="login-card">
          <div className="login-card-header">
            <h2>Sign In to REPORT</h2>
            <p>Select your role and enter your university credentials</p>
          </div>

          {errorMessage && (
            <div className="alert-box alert-error" role="alert">
              {errorMessage}
            </div>
          )}

          {statusMessage && (
            <div className="alert-box alert-info" role="status">
              {statusMessage}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="form-group">
              <label htmlFor="role">Select Role</label>
              <select
                id="role"
                name="role"
                className="form-control"
                value={role}
                onChange={(e) => setRole(e.target.value)}
              >
                {ROLES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label htmlFor="email">Email Address</label>
              <input
                id="email"
                name="email"
                type="email"
                className="form-control"
                placeholder="name@university.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <div className="form-group">
              <label htmlFor="password">Password</label>
              <div className="password-input-wrapper">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  className="form-control"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="toggle-password-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                >
                  {showPassword ? "Hide" : "Show"}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="btn-primary-blue"
              disabled={submitting}
            >
              {submitting ? "Signing In..." : "Sign In"}
            </button>
          </form>

          <p className="login-helper-text">
            Need an account or password reset? Contact the RAC / Department Admin.
          </p>
        </div>
      </section>
    </div>
  );
}

export default LoginPage;