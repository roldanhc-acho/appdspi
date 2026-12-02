import { BrowserRouter as Router, Routes, Route, Navigate } from "react-router-dom"
import { AuthProvider, useAuth } from "@/contexts/AuthContext"
import { ThemeProvider } from "@/contexts/ThemeContext"
import { HolidaysProvider } from "@/contexts/HolidaysContext"
import Login from "@/pages/Login"
import AuthConfirmPage from "@/pages/AuthConfirmPage"
import { MainLayout } from "@/components/layout/MainLayout"
import ClientsPage from "@/pages/admin/ClientsPage"
import ProjectsPage from "@/pages/ProjectsPage"
import ProjectDetailsPage from "@/pages/projects/ProjectDetailsPage"
import EmployeesPage from "@/pages/admin/EmployeesPage"
import TasksPage from "@/pages/TasksPage"
import AbsencePage from "@/pages/hr/AbsencePage"
import TimeLogsPage from "@/pages/TimeLogsPage"
import AgendaPage from "@/pages/AgendaPage"
import ProductiveHoursPage from "@/pages/admin/ProductiveHoursPage"
import RecordsPage from "@/pages/admin/RecordsPage"
import MonthlyReportPage from "@/pages/admin/MonthlyReportPage"
import HourBankReportPage from "@/pages/admin/HourBankReportPage"
import HolidaysPage from "@/pages/admin/HolidaysPage"

import DashboardPage from "@/pages/DashboardPage"

function ProtectedRoute({ children, adminOnly = false }: { children: React.ReactNode; adminOnly?: boolean }) {
  const { session, profile, isLoading, signOut } = useAuth()

  if (isLoading) {
    return <div>Loading...</div>
  }

  if (!session) {
    return <Navigate to="/login" replace />
  }

  if ((profile as { is_active?: boolean | null } | null)?.is_active === false) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 p-6 text-white">
        <div className="max-w-md rounded-xl border border-slate-800 bg-slate-900 p-6 text-center space-y-4">
          <h1 className="text-xl font-bold">Cuenta inactiva o pendiente de alta</h1>
          <p className="text-sm text-slate-400">
            Tu usuario se encuentra pendiente de habilitación o desactivado. Un administrador debe configurar y activar tu cuenta para que puedas ingresar.
          </p>
          <button
            type="button"
            onClick={() => void signOut()}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90"
          >
            Cerrar sesión
          </button>
        </div>
      </div>
    )
  }

  if (adminOnly && profile?.role !== "admin") {
    return <div>Access Denied: Admins only</div>
  }

  return <>{children}</>
}

function App() {
  return (
    <ThemeProvider defaultTheme="dark" storageKey="dspi-ui-theme">
      <Router>
        <AuthProvider>
          <HolidaysProvider>
            <Routes>
              <Route path="/login" element={<Login />} />
              <Route path="/auth/confirm" element={<AuthConfirmPage />} />

              <Route
                path="/"
                element={
                  <ProtectedRoute>
                    <MainLayout />
                  </ProtectedRoute>
                }
              >
                <Route index element={<DashboardPage />} />
                <Route path="projects" element={<ProjectsPage />} />
                <Route path="projects/:id" element={<ProjectDetailsPage />} />
                <Route path="tasks" element={<TasksPage />} />
                <Route path="time-logs" element={<TimeLogsPage />} />
                <Route path="hr" element={<AbsencePage />} />
                <Route path="agenda" element={<AgendaPage />} />

                {/* Admin Routes */}
                <Route
                  path="clients"
                  element={
                    <ProtectedRoute adminOnly>
                      <ClientsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="employees"
                  element={
                    <ProtectedRoute adminOnly>
                      <EmployeesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="admin/records"
                  element={
                    <ProtectedRoute adminOnly>
                      <RecordsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="admin/productive-hours"
                  element={
                    <ProtectedRoute adminOnly>
                      <ProductiveHoursPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="admin/monthly-report"
                  element={
                    <ProtectedRoute adminOnly>
                      <MonthlyReportPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="admin/hour-bank"
                  element={
                    <ProtectedRoute adminOnly>
                      <HourBankReportPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="admin/holidays"
                  element={
                    <ProtectedRoute adminOnly>
                      <HolidaysPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="admin"
                  element={
                    <ProtectedRoute adminOnly>
                      <Navigate to="/admin/records" replace />
                    </ProtectedRoute>
                  }
                />
              </Route>
            </Routes>
          </HolidaysProvider>
        </AuthProvider>
      </Router>
    </ThemeProvider>
  )
}

export default App
