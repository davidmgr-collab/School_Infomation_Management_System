
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes
} from 'react-router-dom';

import { AuthProvider } from './context/AuthContext';

import {
  PublicLayout,
  PrivateLayout
} from './components/Layout';

import {
  RequireAuth,
  RequireRole
} from './routes/Guards';

import PublicHome from './pages/PublicHome';
import Login from './pages/Login';
import Students from './pages/Students';
import Users from './pages/Users';
import Attendance from './pages/Attendance';
import MaterialsChecking from './pages/MaterialsChecking';
import Tickets from './pages/Tickets';
import AnnouncementManagement from './pages/AnnouncementManagement';
import NextTermMaterials from './pages/NextTermMaterials';

import {
  AdminDashboard,
  AnimationDashboard,
  SecretaryDashboard,
  FinanceDashboard
} from './pages/Dashboards';

import FinanceSectionDashboard from './pages/FinanceSectionDashboard';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>

          {/* ======================================
              PUBLIC ROUTES
          ====================================== */}

          <Route element={<PublicLayout />}>
            <Route path="/" element={<PublicHome />} />
            <Route path="/login" element={<Login />} />
          </Route>

          {/* ======================================
              PROTECTED ROUTES
          ====================================== */}

          <Route element={<RequireAuth />}>
            <Route element={<PrivateLayout />}>

              {/* ==================================
                  ADMIN
              ================================== */}

              <Route element={<RequireRole roles={['admin']} />}>
                <Route
                  path="/admin/dashboard"
                  element={<AdminDashboard />}
                />

                <Route
                  path="/admin/users"
                  element={<Users />}
                />
              </Route>

              {/* ==================================
                  STUDENT MANAGEMENT
                  ADMIN + SECRETARY
              ================================== */}

              <Route
                element={
                  <RequireRole roles={['admin', 'secretary']} />
                }
              >
                <Route
                  path="/admin/students"
                  element={<Students />}
                />

                <Route
                  path="/secretary/students"
                  element={<Students />}
                />

                {/* ANNOUNCEMENT MANAGEMENT */}
                <Route
                  path="/announcements"
                  element={<AnnouncementManagement />}
                />

                {/* NEXT-TERM MATERIALS COLLECTION */}
                <Route
                  path="/next-term-materials"
                  element={<NextTermMaterials />}
                />
              </Route>

              {/* ==================================
                  ANIMATION
              ================================== */}

              <Route element={<RequireRole roles={['animation']} />}>
                <Route
                  path="/animation/dashboard"
                  element={<AnimationDashboard />}
                />

                <Route
                  path="/animation/attendance"
                  element={<Attendance />}
                />

                <Route
                  path="/animation/materials-checking"
                  element={<MaterialsChecking />}
                />

                <Route
                  path="/animation/tickets"
                  element={<Tickets />}
                />
              </Route>

              {/* ==================================
                  SECRETARY
              ================================== */}

              <Route element={<RequireRole roles={['secretary']} />}>
                <Route
                  path="/secretary/dashboard"
                  element={<SecretaryDashboard />}
                />
              </Route>

              {/* ==================================
                  FINANCE
                  ADMIN + FINANCE
              ================================== */}

              <Route
                element={
                  <RequireRole roles={['admin', 'finance']} />
                }
              >
                <Route
                  path="/finance/dashboard"
                  element={<FinanceDashboard />}
                />

                <Route
                  path="/finance/mines"
                  element={
                    <FinanceSectionDashboard section="mines" />
                  }
                />

                <Route
                  path="/finance/tickets"
                  element={
                    <FinanceSectionDashboard section="tickets" />
                  }
                />

                <Route
                  path="/finance/trips"
                  element={
                    <FinanceSectionDashboard section="trips" />
                  }
                />

                <Route
                  path="/finance/agreements"
                  element={
                    <FinanceSectionDashboard section="agreements" />
                  }
                />

                <Route
                  path="/finance/reports"
                  element={
                    <FinanceSectionDashboard section="reports" />
                  }
                />

                <Route
                  path="/finance/records"
                  element={
                    <FinanceSectionDashboard section="records" />
                  }
                />
              </Route>

            </Route>
          </Route>

          {/* ======================================
              FALLBACK
          ====================================== */}

          <Route
            path="*"
            element={<Navigate to="/" replace />}
          />

        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
