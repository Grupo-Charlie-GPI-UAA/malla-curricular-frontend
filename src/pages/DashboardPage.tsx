import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BookMarked,
  Building2,
  FileSpreadsheet,
  GraduationCap,
  LayoutGrid,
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

interface DashboardStats {
  roles: number;
  usuarios: number;
  facultades: number;
  carreras: number;
  planes: number;
  asignaturas: number;
}

export function DashboardPage() {
  const { usuario } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const loadStats = async () => {
      try {
        const [roles, usuarios, facultades, carreras, planes, asignaturas] =
          await Promise.all([
            rolesService.getAll(),
            usuariosService.getAll(),
            facultadesService.getAll(),
            carrerasService.getAll(),
            planesEstudioService.getAll(),
            asignaturasService.getAll(),
          ]);

        if (active) {
          setStats({
            roles: roles.length,
            usuarios: usuarios.length,
            facultades: facultades.length,
            carreras: carreras.length,
            planes: planes.length,
            asignaturas: asignaturas.length,
          });
        }
      } catch {
        if (active) {
          setStats(null);
        }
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
  }, []);

  const statItems = [
    {
      label: 'Roles',
      value: stats?.roles ?? '—',
      icon: ShieldCheck,
      to: '/roles',
    },
    {
      label: 'Usuarios',
      value: stats?.usuarios ?? '—',
      icon: Users,
      to: '/usuarios',
    },
    {
      label: 'Facultades',
      value: stats?.facultades ?? '—',
      icon: Building2,
      to: '/facultades',
    },
    {
      label: 'Carreras',
      value: stats?.carreras ?? '—',
      icon: GraduationCap,
      to: '/carreras',
    },
    {
      label: 'Planes',
      value: stats?.planes ?? '—',
      icon: FileSpreadsheet,
      to: '/planes-estudio',
    },
    {
      label: 'Asignaturas',
      value: stats?.asignaturas ?? '—',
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
              Seleccione un módulo para consultar o administrar registros
              académicos.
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
        <article className="module-card">
          <div className="module-card__header">
            <div className="module-card__tag">Módulo 1</div>
            <h2 className="module-card__title">Control de Acceso</h2>
          </div>
          <p className="module-card__desc">
            Administración de perfiles de acceso y cuentas de usuarios.
          </p>
          <div className="module-card__links">
            <Link to="/roles" className="module-link">
              <span className="module-link__left">
                <ShieldCheck size={16} />
                <span>Gestor de Roles</span>
              </span>
              <ArrowRight size={15} className="module-link__arrow" />
            </Link>
            <Link to="/usuarios" className="module-link">
              <span className="module-link__left">
                <Users size={16} />
                <span>Gestor de Usuarios</span>
              </span>
              <ArrowRight size={15} className="module-link__arrow" />
            </Link>
          </div>
        </article>

        <article className="module-card">
          <div className="module-card__header">
            <div className="module-card__tag">Módulo 2</div>
            <h2 className="module-card__title">Estructura Académica</h2>
          </div>
          <p className="module-card__desc">
            Organización de facultades, carreras y resoluciones de planes.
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
            Catálogo de materias y distribución semestral por plan de estudio.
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
      </section>
    </div>
  );
}
