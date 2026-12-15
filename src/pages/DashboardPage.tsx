import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookMarked,
  Building2,
  FileBarChart2,
  FileSpreadsheet,
  Gauge,
  GitMerge,
  GraduationCap,
  History,
  LayoutGrid,
  Network,
  ShieldCheck,
  Users,
} from 'lucide-react';
import uaaLogo from '../assets/logo-uaa-institucional.png.png';
import { useAuth } from '../context/authContextStore';
import {
  asignaturasService,
  carrerasService,
  facultadesService,
  planesEstudioService,
  rolesService,
  usuariosService,
} from '../services/endpoints';
import { getUserPermissions } from '../utils/permissions';

interface DashboardStats {
  roles?: number;
  usuarios?: number;
  facultades?: number;
  carreras?: number;
  planes?: number;
  asignaturas?: number;
}

export function DashboardPage() {
  const { usuario } = useAuth();
  const permissions = getUserPermissions(usuario);
  const { canAccessRoles, canAccessUsuarios } = permissions;

  const [stats, setStats] = useState<DashboardStats>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      try {
        const [rolesRes, usuariosRes, facRes, carRes, planesRes, asigRes] =
          await Promise.allSettled([
            canAccessRoles ? rolesService.getAll() : Promise.resolve(null),
            canAccessUsuarios
              ? usuariosService.getAll()
              : Promise.resolve(null),
            facultadesService.getAll(),
            carrerasService.getAll(),
            planesEstudioService.getAll(),
            asignaturasService.getAll(),
          ]);

        if (!active) return;

        setStats({
          roles:
            rolesRes.status === 'fulfilled' && rolesRes.value
              ? rolesRes.value.length
              : undefined,
          usuarios:
            usuariosRes.status === 'fulfilled' && usuariosRes.value
              ? usuariosRes.value.length
              : undefined,
          facultades:
            facRes.status === 'fulfilled' ? facRes.value.length : undefined,
          carreras:
            carRes.status === 'fulfilled' ? carRes.value.length : undefined,
          planes:
            planesRes.status === 'fulfilled'
              ? planesRes.value.length
              : undefined,
          asignaturas:
            asigRes.status === 'fulfilled' ? asigRes.value.length : undefined,
        });
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    void loadStats();
    return () => {
      active = false;
    };
  }, [canAccessRoles, canAccessUsuarios]);

  const statItems = [
    ...(permissions.canAccessRoles
      ? [
          {
            label: 'Roles',
            value: stats.roles ?? '—',
            icon: ShieldCheck,
            to: '/roles',
          },
        ]
      : []),
    ...(permissions.canAccessUsuarios
      ? [
          {
            label: 'Usuarios',
            value: stats.usuarios ?? '—',
            icon: Users,
            to: '/usuarios',
          },
        ]
      : []),
    {
      label: 'Facultades',
      value: stats.facultades ?? '—',
      icon: Building2,
      to: '/facultades',
    },
    {
      label: 'Carreras',
      value: stats.carreras ?? '—',
      icon: GraduationCap,
      to: '/carreras',
    },
    {
      label: 'Planes',
      value: stats.planes ?? '—',
      icon: FileSpreadsheet,
      to: '/planes-estudio',
    },
    {
      label: 'Asignaturas',
      value: stats.asignaturas ?? '—',
      icon: BookMarked,
      to: '/asignaturas',
    },
  ];

  return (
    <div>
      <section className="dashboard-header">
        <div className="dashboard-header__left">
          <img
            src={uaaLogo}
            alt="Escudo de la Universidad Autónoma de Asunción"
            className="dashboard-header__crest"
          />
          <div>
            <div className="dashboard-header__institution">
              Universidad Autónoma de Asunción — Gestión de Malla Curricular
            </div>
            <h1 className="dashboard-header__title">
              Panel Principal · {usuario?.nombre_completo ?? 'Usuario'}
            </h1>
            <p className="dashboard-header__subtitle">
              {permissions.canWriteAcademic || permissions.canSeeControlAcceso
                ? 'Seleccione un módulo para consultar o administrar registros académicos.'
                : 'Seleccione un módulo para consultar facultades, carreras, planes y mallas curriculares.'}
            </p>
          </div>
        </div>

        <span className="badge badge--primary">
          Rol: {usuario?.rol?.nombre ?? 'SIN ROL'}
        </span>
      </section>

      <section className="stats-strip" aria-label="Resumen de registros">
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.label} to={item.to} className="stat-cell">
              <div className="stat-cell__top">
                <span>{item.label}</span>
                <Icon size={15} />
              </div>
              <div className="stat-cell__value">
                {loading ? '—' : item.value}
              </div>
            </Link>
          );
        })}
      </section>

      <section className="modules-grid" aria-label="Módulos del sistema">
        {permissions.canSeeControlAcceso && (
          <article className="module-card">
            <div className="module-card__header">
              <div className="module-card__tag">Módulo 1</div>
              <h2 className="module-card__title">Control de Acceso</h2>
            </div>
            <p className="module-card__desc">
              {permissions.canAccessRoles
                ? 'Administración de perfiles de acceso y cuentas de usuarios.'
                : 'Gestión y registro de cuentas de usuarios institucionales.'}
            </p>
            <div className="module-card__links">
              {permissions.canAccessRoles && (
                <Link to="/roles" className="module-link">
                  <span className="module-link__left">
                    <ShieldCheck size={16} />
                    <span>Gestor de Roles</span>
                  </span>
                  <ArrowRight size={15} className="module-link__arrow" />
                </Link>
              )}
              {permissions.canAccessUsuarios && (
                <Link to="/usuarios" className="module-link">
                  <span className="module-link__left">
                    <Users size={16} />
                    <span>Gestor de Usuarios</span>
                  </span>
                  <ArrowRight size={15} className="module-link__arrow" />
                </Link>
              )}
            </div>
          </article>
        )}

        <article className="module-card">
          <div className="module-card__header">
            <div className="module-card__tag">Módulo 2</div>
            <h2 className="module-card__title">Estructura Académica</h2>
          </div>
          <p className="module-card__desc">
            {permissions.canWriteAcademic
              ? 'Organización de facultades, carreras y resoluciones de planes.'
              : 'Consulta de facultades, carreras y planes de estudio vigentes.'}
          </p>
          <div className="module-card__links">
            <Link to="/facultades" className="module-link">
              <span className="module-link__left">
                <Building2 size={16} />
                <span>Facultades</span>
              </span>
              <ArrowRight size={15} className="module-link__arrow" />
            </Link>
            <Link to="/carreras" className="module-link">
              <span className="module-link__left">
                <GraduationCap size={16} />
                <span>Directorio de Carreras</span>
              </span>
              <ArrowRight size={15} className="module-link__arrow" />
            </Link>
            <Link to="/planes-estudio" className="module-link">
              <span className="module-link__left">
                <FileSpreadsheet size={16} />
                <span>Planes de Estudio</span>
              </span>
              <ArrowRight size={15} className="module-link__arrow" />
            </Link>
          </div>
        </article>

        <article className="module-card">
          <div className="module-card__header">
            <div className="module-card__tag">Módulo 3</div>
            <h2 className="module-card__title">Asignatura y Malla</h2>
          </div>
          <p className="module-card__desc">
            {permissions.canWriteAcademic
              ? 'Catálogo de materias y distribución semestral por plan de estudio.'
              : 'Consulta de asignaturas y estructura semestral por plan de estudio.'}
          </p>
          <div className="module-card__links">
            <Link to="/asignaturas" className="module-link">
              <span className="module-link__left">
                <BookMarked size={16} />
                <span>Ficha de Materias</span>
              </span>
              <ArrowRight size={15} className="module-link__arrow" />
            </Link>
            <Link to="/estructura-semestral" className="module-link">
              <span className="module-link__left">
                <LayoutGrid size={16} />
                <span>Estructura Semestral</span>
              </span>
              <ArrowRight size={15} className="module-link__arrow" />
            </Link>
          </div>
        </article>

        <article className="module-card">
          <div className="module-card__header">
            <div className="module-card__tag">Módulo 4</div>
            <h2 className="module-card__title">Matriz de Prerrequisitos</h2>
          </div>
          <p className="module-card__desc">
            {permissions.canWriteAcademic
              ? 'Definición de correlativas y créditos mínimos por plan de estudio.'
              : 'Consulta de correlativas y créditos mínimos por plan de estudio.'}
          </p>
          <div className="module-card__links">
            <Link to="/correlativas" className="module-link">
              <span className="module-link__left">
                <GitMerge size={16} />
                <span>Correlativas Directas</span>
              </span>
              <ArrowRight size={15} className="module-link__arrow" />
            </Link>
            <Link to="/creditos-minimos" className="module-link">
              <span className="module-link__left">
                <Gauge size={16} />
                <span>Créditos Mínimos</span>
              </span>
              <ArrowRight size={15} className="module-link__arrow" />
            </Link>
          </div>
        </article>

        <article className="module-card">
          <div className="module-card__header">
            <div className="module-card__tag">Módulo 5</div>
            <h2 className="module-card__title">Historial Académico</h2>
          </div>
          <p className="module-card__desc">
            {permissions.canWriteAcademic
              ? 'Registro, importación y consulta del historial académico de estudiantes.'
              : 'Consulta del historial académico y materias cursadas.'}
          </p>
          <div className="module-card__links">
            <Link to="/historial-academico" className="module-link">
              <span className="module-link__left">
                <History size={16} />
                <span>Historial Académico</span>
              </span>
              <ArrowRight size={15} className="module-link__arrow" />
            </Link>
          </div>
        </article>

        <article className="module-card">
          <div className="module-card__header">
            <div className="module-card__tag">Módulo 6</div>
            <h2 className="module-card__title">Malla Dinámica</h2>
          </div>
          <p className="module-card__desc">
            Visualización interactiva por semestre, cadena de prerrequisitos y
            simulador de materias habilitadas.
          </p>
          <div className="module-card__links">
            <Link to="/malla-dinamica" className="module-link">
              <span className="module-link__left">
                <Network size={16} />
                <span>Malla Curricular Dinámica</span>
              </span>
              <ArrowRight size={15} className="module-link__arrow" />
            </Link>
          </div>
        </article>

        <article className="module-card">
          <div className="module-card__header">
            <div className="module-card__tag">Módulo 7</div>
            <h2 className="module-card__title">Informes Académicos</h2>
          </div>
          <p className="module-card__desc">
            {permissions.canSeeResumenOferta
              ? 'Reportes oficiales de malla, avance estudiantil y oferta académica UAA en PDF y CSV.'
              : 'Reportes oficiales de malla curricular y avance académico en PDF y CSV.'}
          </p>
          <div className="module-card__links">
            <Link to="/informes" className="module-link">
              <span className="module-link__left">
                <FileBarChart2 size={16} />
                <span>Generador de Informes</span>
              </span>
              <ArrowRight size={15} className="module-link__arrow" />
            </Link>
          </div>
        </article>
      </section>
    </div>
  );
}
