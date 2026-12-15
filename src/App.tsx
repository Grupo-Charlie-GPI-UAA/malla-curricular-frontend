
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
import { PrerrequisitosPage } from './pages/PrerrequisitosPage';
import { RolesPage } from './pages/RolesPage';
import { UsuariosPage } from './pages/UsuariosPage';

import { ROLES } from './utils/permissions';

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

            {/* Administracion */}
            <Route element={<RoleRoute allowedRoles={[ROLES.ADMIN]} />}>
              <Route path="/roles" element={<RolesPage />} />
            </Route>

            <Route
              element={
                <RoleRoute allowedRoles={[ROLES.ADMIN, ROLES.SECRETARIA]} />
              }
            >
              <Route path="/usuarios" element={<UsuariosPage />} />
            </Route>

            {/* Gestion academica */}
            <Route path="/facultades" element={<FacultadesPage />} />
            <Route path="/carreras" element={<CarrerasPage />} />
            <Route path="/planes-estudio" element={<PlanesEstudioPage />} />
            <Route path="/asignaturas" element={<AsignaturasPage />} />

            <Route
              path="/estructura-semestral"
              element={<EstructuraSemestralPage />}
            />

            {/* Modulo 4: Prerrequisitos */}
            <Route
              path="/prerrequisitos"
              element={<PrerrequisitosPage />}
            />

            {/* Modulo 4: Correlativas y creditos minimos */}
            <Route path="/correlativas" element={<CorrelativasPage />} />
            <Route
              path="/creditos-minimos"
              element={<CreditosMinimosPage />}
            />

            {/* Modulo 5: Historial academico */}
            <Route
              path="/historial-academico"
              element={<HistorialAcademicoPage />}
            />

            {/* Modulo 6: Malla curricular dinamica */}
            <Route
              path="/malla-dinamica"
              element={<MallaDinamicaPage />}
            />

            {/* Modulo 7: Informes academicos */}
            <Route path="/informes" element={<InformesPage />} />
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
