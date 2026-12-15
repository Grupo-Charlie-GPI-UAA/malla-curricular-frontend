import { useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BookMarked,
  BookOpen,
  Building2,
  FileBarChart2,
  FileSpreadsheet,
  Gauge,
  GitMerge,
  GraduationCap,
  HelpCircle,
  History,
  LayoutDashboard,
  LayoutGrid,
  LogOut,
  Menu,
  Network,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';

import uaaLogo from '../assets/logo-uaa-institucional.png.png';
import { useAuth } from '../context/authContextStore';
import { useToast } from '../context/toastContextStore';
import { getManualForPath } from '../data/manualUsuario';
import { getPermissions } from '../utils/permissions';

interface LayoutProps {
  onOpenManual: () => void;
}

function getInitials(name?: string): string {
  if (!name) return 'U';

  const parts = name.trim().split(/\s+/).filter(Boolean);

  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }

  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function Layout({ onOpenManual }: LayoutProps) {
  const { usuario, logout } = useAuth();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);

  const permissions = getPermissions(usuario);
  const currentManual = getManualForPath(location.pathname);

  const handleLogout = () => {
    logout();
    toast.info('Sesión cerrada correctamente.', 'Sesión finalizada');
    navigate('/login', { replace: true });
  };

  const closeSidebar = () => setSidebarOpen(false);

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `sidebar__link ${isActive ? 'sidebar__link--active' : ''}`;

  return (
    <div className="app-shell">
      <div
        className={`sidebar-overlay ${
          sidebarOpen ? 'sidebar-overlay--open' : ''
        }`}
        onClick={closeSidebar}
      />

      <aside className={`sidebar ${sidebarOpen ? 'sidebar--open' : ''}`}>
        <div className="sidebar__brand">
          <img
            src={uaaLogo}
            alt="Escudo UAA"
            className="sidebar__crest"
          />

          <div className="sidebar__brand-text">
            <div className="sidebar__brand-title">
              Universidad Autónoma de Asunción
            </div>
            <div className="sidebar__brand-sub">
              Gestión de Malla Curricular
            </div>
          </div>

          <button
            type="button"
            className="sidebar__close-mobile"
            onClick={closeSidebar}
            aria-label="Cerrar menú lateral"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar__nav" aria-label="Menú principal">
          {/* General */}
          <div>
            <div className="sidebar__group-label">General</div>

            <ul className="sidebar__list">
              <li>
                <NavLink
                  to="/"
                  end
                  className={navLinkClass}
                  onClick={closeSidebar}
                >
                  <LayoutDashboard size={17} />
                  <span>Menú Principal</span>
                </NavLink>
              </li>
            </ul>
          </div>

          {/* Módulo 1: Control de Acceso */}
          {permissions.canSeeControlAcceso && (
            <div>
              <div className="sidebar__group-label">
                Módulo 1 · Control de Acceso
              </div>

              <ul className="sidebar__list">
                {permissions.canManageRoles && (
                  <li>
                    <NavLink
                      to="/roles"
                      className={navLinkClass}
                      onClick={closeSidebar}
                    >
                      <ShieldCheck size={17} />
                      <span>Gestor de Roles</span>
                    </NavLink>
                  </li>
                )}

                {permissions.canAccessUsuarios && (
                  <li>
                    <NavLink
                      to="/usuarios"
                      className={navLinkClass}
                      onClick={closeSidebar}
                    >
                      <Users size={17} />
                      <span>Gestor de Usuarios</span>
                    </NavLink>
                  </li>
                )}
              </ul>
            </div>
          )}

          {/* Módulo 2: Estructura Académica */}
          {permissions.canSeeEstructura && (
            <div>
              <div className="sidebar__group-label">
                Módulo 2 · Estructura Académica
              </div>

              <ul className="sidebar__list">
                <li>
                  <NavLink
                    to="/facultades"
                    className={navLinkClass}
                    onClick={closeSidebar}
                  >
                    <Building2 size={17} />
                    <span>Facultades</span>
                  </NavLink>
                </li>

                <li>
                  <NavLink
                    to="/carreras"
                    className={navLinkClass}
                    onClick={closeSidebar}
                  >
                    <GraduationCap size={17} />
                    <span>Directorio de Carreras</span>
                  </NavLink>
                </li>

                <li>
                  <NavLink
                    to="/planes-estudio"
                    className={navLinkClass}
                    onClick={closeSidebar}
                  >
                    <FileSpreadsheet size={17} />
                    <span>Planes de Estudio</span>
                  </NavLink>
                </li>
              </ul>
            </div>
          )}

          {/* Módulo 3: Asignaturas */}
          {permissions.canSeeAsignaturas && (
            <div>
              <div className="sidebar__group-label">
                Módulo 3 · Asignaturas
              </div>

              <ul className="sidebar__list">
                <li>
                  <NavLink
                    to="/asignaturas"
                    className={navLinkClass}
                    onClick={closeSidebar}
                  >
                    <BookMarked size={17} />
                    <span>Ficha de Materias</span>
                  </NavLink>
                </li>

                <li>
                  <NavLink
                    to="/estructura-semestral"
                    className={navLinkClass}
                    onClick={closeSidebar}
                  >
                    <LayoutGrid size={17} />
                    <span>Estructura Semestral</span>
                  </NavLink>
                </li>
              </ul>
            </div>
          )}

          {/* Módulo 4: Prerrequisitos (QA-08: solo Correlativas Directas y Créditos Mínimos) */}
          {permissions.canSeePrerrequisitos && (
            <div>
              <div className="sidebar__group-label">
                Módulo 4 · Prerrequisitos
              </div>

              <ul className="sidebar__list">
                <li>
                  <NavLink
                    to="/correlativas"
                    className={navLinkClass}
                    onClick={closeSidebar}
                  >
                    <GitMerge size={17} />
                    <span>Correlativas Directas</span>
                  </NavLink>
                </li>

                <li>
                  <NavLink
                    to="/creditos-minimos"
                    className={navLinkClass}
                    onClick={closeSidebar}
                  >
                    <Gauge size={17} />
                    <span>Créditos Mínimos</span>
                  </NavLink>
                </li>
              </ul>
            </div>
          )}

          {/* Módulo 5: Historial Académico */}
          {permissions.canSeeHistorial && (
            <div>
              <div className="sidebar__group-label">
                Módulo 5 · Historial Académico
              </div>

              <ul className="sidebar__list">
                <li>
                  <NavLink
                    to="/historial-academico"
                    className={navLinkClass}
                    onClick={closeSidebar}
                  >
                    <History size={17} />
                    <span>Historial Académico</span>
                  </NavLink>
                </li>
              </ul>
            </div>
          )}

          {/* Módulo 6: Malla Dinámica */}
          {permissions.canSeeMallaDinamica && (
            <div>
              <div className="sidebar__group-label">
                Módulo 6 · Malla Dinámica
              </div>

              <ul className="sidebar__list">
                <li>
                  <NavLink
                    to="/malla-dinamica"
                    className={navLinkClass}
                    onClick={closeSidebar}
                  >
                    <Network size={17} />
                    <span>Malla Dinámica</span>
                  </NavLink>
                </li>
              </ul>
            </div>
          )}

          {/* Módulo 7: Informes */}
          {permissions.canSeeInformes && (
            <div>
              <div className="sidebar__group-label">
                Módulo 7 · Informes
              </div>

              <ul className="sidebar__list">
                <li>
                  <NavLink
                    to="/informes"
                    className={navLinkClass}
                    onClick={closeSidebar}
                  >
                    <FileBarChart2 size={17} />
                    <span>Informes Académicos</span>
                  </NavLink>
                </li>
              </ul>
            </div>
          )}
        </nav>

        {/* Usuario y cierre de sesión */}
        <div className="sidebar__footer">
          <div className="sidebar__user">
            <div className="sidebar__avatar">
              {getInitials(usuario?.nombre_completo)}
            </div>

            <div className="sidebar__user-info">
              <div
                className="sidebar__user-name"
                title={usuario?.nombre_completo}
              >
                {usuario?.nombre_completo ?? 'Usuario UAA'}
              </div>

              <span className="sidebar__user-role">
                {usuario?.rol?.nombre ?? 'SIN ROL'}
              </span>
            </div>
          </div>

          <button
            type="button"
            className="sidebar__logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={15} />
            <span>Cerrar Sesión</span>
          </button>
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar__left">
            <button
              type="button"
              className="topbar__menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menú lateral"
            >
              <Menu size={20} />
            </button>

            <img
              src={uaaLogo}
              alt="Escudo UAA"
              className="topbar__mobile-crest"
            />

            <div className="topbar__breadcrumb">
              <span className="topbar__module">
                {currentManual.modulo}
              </span>
              <span className="topbar__title">
                {currentManual.titulo}
              </span>
            </div>
          </div>

          <div className="topbar__right">
            <button
              type="button"
              className="f1-button"
              onClick={onOpenManual}
              title="Abrir Manual de Usuario Contextual (F1)"
            >
              <HelpCircle size={16} />
              <span className="f1-button__kbd">F1</span>
              <span className="f1-button__label-full">
                Manual de Usuario
              </span>
              <span className="f1-button__label-short">Manual</span>
            </button>

            <div className="topbar__user-pill">
              <BookOpen size={14} />
              <span>
                <strong>{usuario?.nombre_completo}</strong> ·{' '}
                {usuario?.rol?.nombre ?? 'Usuario'}
              </span>
            </div>
          </div>
        </header>

        <main className="app-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
