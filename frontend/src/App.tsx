import { Routes, Route, Navigate } from 'react-router-dom';
import PublicLayout from './Layouts/PublicLayouts';
import Login from './Pages/PublicPages/Login';
import Register from './Pages/PublicPages/Register';
import ProtectedRoute from './Components/ProtectedRoute';
import DashboardRedirect from './Components/DashboardRedirect';

import AdminDashboardLayout from './Layouts/AdminDashboardLayout';
import AdminDashboard from './Pages/Admin/AdminDashboard';

import MerchantDashboardLayout from './Layouts/MerchantDashboardLayout';
import MerchantDashboard from './Pages/Merchant/MerchantDashboard';

import IndividualDashboardLayout from './Layouts/IndividualDashboardLayout';
import IndividualDashboard from './Pages/Individual/IndividualDashboard';

const App = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route element={<PublicLayout />}>
        <Route path="/" element={<DashboardRedirect />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Route>

      {/* Dynamic Dashboard Redirect */}
      <Route path="/dashboard" element={<DashboardRedirect />} />

      {/* Admin Routes - Strictly protected for ADMIN role */}
      <Route element={<ProtectedRoute allowedRoles={['ADMIN']} />}>
        <Route path="/admin" element={<AdminDashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<AdminDashboard />} />
          <Route path="payments" element={<AdminDashboard />} />
          <Route path="transactions" element={<AdminDashboard />} />
          <Route path="ledger" element={<AdminDashboard />} />
          <Route path="reconciliation" element={<AdminDashboard />} />
          <Route path="profile" element={<AdminDashboard />} />
        </Route>
      </Route>

      {/* Merchant Routes - Strictly protected for MERCHANT role */}
      <Route element={<ProtectedRoute allowedRoles={['MERCHANT']} />}>
        <Route path="/merchant" element={<MerchantDashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<MerchantDashboard />} />
          <Route path="payments" element={<MerchantDashboard />} />
          <Route path="transactions" element={<MerchantDashboard />} />
          <Route path="invoices" element={<MerchantDashboard />} />
          <Route path="profile" element={<MerchantDashboard />} />
        </Route>
      </Route>

      {/* Individual Routes - Strictly protected for INDIVIDUAL role */}
      <Route element={<ProtectedRoute allowedRoles={['INDIVIDUAL']} />}>
        <Route path="/individual" element={<IndividualDashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<IndividualDashboard />} />
          <Route path="payments" element={<IndividualDashboard />} />
          <Route path="transactions" element={<IndividualDashboard />} />
          <Route path="profile" element={<IndividualDashboard />} />
        </Route>
      </Route>

      {/* catchall to send unknown routes to dynamic redirect */}
      <Route path="*" element={<DashboardRedirect />} />
    </Routes>
  )
}

export default App