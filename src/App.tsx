import { useCallback, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';

import { Layout } from './components/Layout';
import { ManualModal } from './components/ManualModal';
import { ProtectedRoute } from './components/ProtectedRoute';
import { RoleRoute } from './components/RoleRoute';

import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';

import { useManualShortcut } from './hooks/useManualShortcut';

import { AsignaturasPage } from './pages/AsignaturasPage';
import { CarrerasPage } from './pages/CarrerasPage';
import { CorrelativasPage } from './pages/CorrelativasPage';
import { CreditosMinimosPage } from './pages/CreditosMinimosPage';
import { DashboardPage } from './pages/DashboardPage';
import { EstructuraSemestralPage } from './pages/EstructuraSemestralPage';
import { FacultadesPage } from './pages/FacultadesPage';
import { HistorialAcademicoPage } from './pages/HistorialAcademicoPage';
import { InformesPage } from './pages/InformesPage';
import { LoginPage } from './pages/LoginPage';
import { MallaDinamicaPage } from './pages/MallaDinamicaPage';
import { PlanesEstudioPage } from './pages/PlanesEstudioPage';
import { RolesPage } from './pages/RolesPage';
import { UsuariosPage } from './pages/UsuariosPage';

function AppRoutes() {
  const [manualOpen, setManualOpen] = useState(false);

  const openManual = useCallback(() => setManualOpen(true), []);
  const closeManual = useCallback(() => setManualOpen(false), []);

  const toggleManual = useCallback(
    () => setManualOpen((prev) => !prev),
    [],
  );

  useManualShortcut({
    isOpen: manualOpen,
    onToggle: toggleManual,
    onClose: closeManual,
  });

  return (
    <>
      <Routes>
        <Route
          path="/login"
          element={<LoginPage onOpenManual={openManual} />}
        />

        <Route element={<ProtectedRoute />}>
          <Route element={<Layout onOpenManual={openManual} />}>
            <Route path="/" element={<DashboardPage />} />

            {/* Módulo 1: Control de Acceso */}
            <Route element={<RoleRoute requiredPermission="canManageRoles" />}>
              <Route path="/roles" element={<RolesPage />} />
            </Route>

            <Route
              element={<RoleRoute requiredPermission="canAccessUsuarios" />}
            >
              <Route path="/usuarios" element={<UsuariosPage />} />
            </Route>

            {/* Módulo 2: Estructura Académica */}
            <Route
              element={<RoleRoute requiredPermission="canSeeEstructura" />}
            >
              <Route path="/facultades" element={<FacultadesPage />} />
              <Route path="/carreras" element={<CarrerasPage />} />
              <Route path="/planes-estudio" element={<PlanesEstudioPage />} />
            </Route>

            {/* Módulo 3: Asignaturas y Estructura Semestral */}
            <Route
              element={<RoleRoute requiredPermission="canSeeAsignaturas" />}
            >
              <Route path="/asignaturas" element={<AsignaturasPage />} />
              <Route
                path="/estructura-semestral"
                element={<EstructuraSemestralPage />}
              />
            </Route>

            {/* Módulo 4: Prerrequisitos (QA-08: /prerrequisitos redirige a /correlativas) */}
            <Route
              path="/prerrequisitos"
              element={<Navigate to="/correlativas" replace />}
            />
            <Route
              element={<RoleRoute requiredPermission="canSeePrerrequisitos" />}
            >
              <Route path="/correlativas" element={<CorrelativasPage />} />
              <Route
                path="/creditos-minimos"
                element={<CreditosMinimosPage />}
              />
            </Route>

            {/* Módulo 5: Historial Académico */}
            <Route element={<RoleRoute requiredPermission="canSeeHistorial" />}>
              <Route
                path="/historial-academico"
                element={<HistorialAcademicoPage />}
              />
            </Route>

            {/* Módulo 6: Malla Curricular Dinámica */}
            <Route
              element={<RoleRoute requiredPermission="canSeeMallaDinamica" />}
            >
              <Route
                path="/malla-dinamica"
                element={<MallaDinamicaPage />}
              />
            </Route>

            {/* Módulo 7: Informes Académicos */}
            <Route element={<RoleRoute requiredPermission="canSeeInformes" />}>
              <Route path="/informes" element={<InformesPage />} />
            </Route>
          </Route>
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {manualOpen && <ManualModal onClose={closeManual} />}
    </>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <AppRoutes />
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
