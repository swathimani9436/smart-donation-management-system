import { Routes, Route } from 'react-router-dom';

import ProtectedRoute from '../components/layout/ProtectedRoute';
import DashboardLayout from '../layouts/DashboardLayout';

import Landing from '../pages/Landing';
import Login from '../pages/auth/Login';
import Register from '../pages/auth/Register';

import DonorOverview from '../pages/donor/DonorOverview';
import MyDonations from '../pages/donor/MyDonations';
import TrackDonation from '../pages/donor/TrackDonation';
import DonorSettings from '../pages/donor/DonorSettings';

import NgoOverview from '../pages/ngo/NgoOverview';
import NgoNeeds from '../pages/ngo/NgoNeeds';
import NgoMatches from '../pages/ngo/NgoMatches';
import NgoBeneficiaries from '../pages/ngo/NgoBeneficiaries';
import NgoAllocations from '../pages/ngo/NgoAllocations';
import NgoSettings from '../pages/ngo/NgoSettings';

import AdminOverview from '../pages/admin/AdminOverview';
import AdminNgoVerification from '../pages/admin/AdminNgoVerification';
import AdminUsers from '../pages/admin/AdminUsers';
import AdminBeneficiaryAudit from '../pages/admin/AdminBeneficiaryAudit';
import AdminFraudDashboard from '../pages/admin/AdminFraudDashboard';
import AdminSettings from '../pages/admin/AdminSettings';

import NotificationCenter from '../pages/shared/NotificationCenter';
import PublicTrackDonation from '../pages/public/PublicTrackDonation';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />

      <Route path="/track/:trackingId" element={<PublicTrackDonation />} />

      <Route element={<ProtectedRoute allowedRoles={['donor']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/donor" element={<DonorOverview />} />
          <Route path="/donor/donations" element={<MyDonations />} />
          <Route path="/donor/track" element={<TrackDonation />} />
          <Route path="/donor/settings" element={<DonorSettings />} />
          <Route path="/donor/notifications" element={<NotificationCenter />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['ngo']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/ngo" element={<NgoOverview />} />
          <Route path="/ngo/needs" element={<NgoNeeds />} />
          <Route path="/ngo/matches" element={<NgoMatches />} />
          <Route path="/ngo/beneficiaries" element={<NgoBeneficiaries />} />
          <Route path="/ngo/allocations" element={<NgoAllocations />} />
          <Route path="/ngo/settings" element={<NgoSettings />} />
          <Route path="/ngo/notifications" element={<NotificationCenter />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
        <Route element={<DashboardLayout />}>
          <Route path="/admin" element={<AdminOverview />} />
          <Route path="/admin/ngos" element={<AdminNgoVerification />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/beneficiaries" element={<AdminBeneficiaryAudit />} />
          <Route path="/admin/fraud" element={<AdminFraudDashboard />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
          <Route path="/admin/notifications" element={<NotificationCenter />} />
        </Route>
      </Route>
    </Routes>
  );
}