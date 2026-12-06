
import AdminDashboard from "./pages/admin/AdminDashboard";
import EmployeeManagement from "./pages/admin/EmployeeManagement";
import BankBranding from "./pages/admin/BankBranding";
import CustomerManagement from "./pages/admin/CustomerManagement";
import EmployeeDashboard from "./pages/employee/EmployeeDashboard";
import CustomerDashboard from "./pages/customer/CustomerDashboard";
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "./pages/auth/Login";
import ProtectedRoute from "./components/ProtectedRoute";

function Dashboard({ role }) {
  return (
    <div style={{ padding: 40 }}>
      <h1>{role.charAt(0).toUpperCase() + role.slice(1)} Dashboard</h1>
      <p>Welcome to GULLAK!</p>

      <button
        onClick={() => {
          localStorage.clear();
          window.location.href = "/login";
        }}
      >
        Logout
      </button>
    </div>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />

        {/* Admin Dashboard */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <AdminDashboard />
            </ProtectedRoute>
          }
        />

        {/* Employee Management */}
        <Route
          path="/admin/employees"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <EmployeeManagement />
            </ProtectedRoute>
          }
        />
{/* Customer Management */}
<Route
  path="/admin/customers"
  element={
    <ProtectedRoute allowedRoles={["admin"]}>
      <CustomerManagement />
    </ProtectedRoute>
  }
/>
        {/* Employee Dashboard */}
        <Route
  path="/employee"
  element={
    <ProtectedRoute allowedRoles={["employee"]}>
      <EmployeeDashboard />
    </ProtectedRoute>
  }
/>
        {/* Customer Dashboard */}
     <Route
  path="/customer"
  element={
    <ProtectedRoute allowedRoles={["customer"]}>
      <CustomerDashboard />
    </ProtectedRoute>
  }
/>

        <Route path="/" element={<Navigate to="/login" replace />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
        <Route
  path="/admin/branding"
  element={
    <ProtectedRoute allowedRoles={["admin"]}>
      <BankBranding />
    </ProtectedRoute>
  }
/>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
