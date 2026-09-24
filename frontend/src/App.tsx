import { Routes, Route, Navigate } from 'react-router-dom';
import PublicLayout from './Layouts/PublicLayouts';
import Login from './Pages/PublicPages/Login';
import Register from './Pages/PublicPages/Register';
import ProtectedRoute from './Components/ProtectedRoute';
import DashboardRedirect from './Components/DashboardRedirect';

import AdminDashboardLayout from './Layouts/AdminDashboardLayout';
import AdminDashboard from './Pages/Admin/AdminDashboard';
import AdminPayments from './Pages/Admin/Payments';
import AdminTransactions from './Pages/Admin/Transactions';
import AdminLedger from './Pages/Admin/Ledger';
import AdminReconciliation from './Pages/Admin/Reconciliation';
import AdminProfile from './Pages/Admin/Profile';

import MerchantDashboardLayout from './Layouts/MerchantDashboardLayout';
import MerchantDashboard from './Pages/Merchant/MerchantDashboard';
import MerchantPayments from './Pages/Merchant/Payments';
import MerchantTransactions from './Pages/Merchant/Transactions';
import MerchantInvoices from './Pages/Merchant/Invoices';
import MerchantProfile from './Pages/Merchant/Profile';

import IndividualDashboardLayout from './Layouts/IndividualDashboardLayout';
import IndividualDashboard from './Pages/Individual/IndividualDashboard';
import IndividualPayments from './Pages/Individual/Payments';
import IndividualTransactions from './Pages/Individual/Transactions';
import IndividualProfile from './Pages/Individual/Profile';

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
          <Route path="payments" element={<AdminPayments />} />
          <Route path="transactions" element={<AdminTransactions />} />
          <Route path="ledger" element={<AdminLedger />} />
          <Route path="reconciliation" element={<AdminReconciliation />} />
          <Route path="profile" element={<AdminProfile />} />
        </Route>
      </Route>

      {/* Merchant Routes - Strictly protected for MERCHANT role */}
      <Route element={<ProtectedRoute allowedRoles={['MERCHANT']} />}>
        <Route path="/merchant" element={<MerchantDashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<MerchantDashboard />} />
          <Route path="payments" element={<MerchantPayments />} />
          <Route path="transactions" element={<MerchantTransactions />} />
          <Route path="invoices" element={<MerchantInvoices />} />
          <Route path="profile" element={<MerchantProfile />} />
        </Route>
      </Route>

      {/* Individual Routes - Strictly protected for INDIVIDUAL role */}
      <Route element={<ProtectedRoute allowedRoles={['INDIVIDUAL']} />}>
        <Route path="/individual" element={<IndividualDashboardLayout />}>
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<IndividualDashboard />} />
          <Route path="payments" element={<IndividualPayments />} />
          <Route path="transactions" element={<IndividualTransactions />} />
          <Route path="profile" element={<IndividualProfile />} />
        </Route>
      </Route>

      {/* catchall to send unknown routes to dynamic redirect */}
      <Route path="*" element={<DashboardRedirect />} />
    </Routes>
  )
}

export default App
