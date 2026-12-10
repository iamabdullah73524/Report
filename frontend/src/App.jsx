import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import DashboardPage from "./pages/DashboardPage";
import LoginPage from "./pages/LoginPage";

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="/login" element={<LoginPage />} />

        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <DashboardPage role="admin" />
            </ProtectedRoute>
          }
        />

        <Route
          path="/supervisor/dashboard"
          element={
            <ProtectedRoute allowedRoles={["supervisor"]}>
              <DashboardPage role="supervisor" />
            </ProtectedRoute>
          }
        />

        <Route
          path="/rac/dashboard"
          element={
            <ProtectedRoute allowedRoles={["rac_member"]}>
              <DashboardPage role="rac_member" />
            </ProtectedRoute>
          }
        />

        <Route
          path="/scholar/dashboard"
          element={
            <ProtectedRoute allowedRoles={["scholar"]}>
              <DashboardPage role="scholar" />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
