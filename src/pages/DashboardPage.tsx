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
      label: 'Planes de Estudio',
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
      <section className="dashboard-banner">
        <div>
          <div className="dashboard-banner__eyebrow">
            Universidad Autónoma de Asunción · Sistema Académico
          </div>
          <h1 className="dashboard-banner__title">
            Bienvenido, {usuario?.nombre_completo ?? 'Usuario'}
          </h1>
          <p className="dashboard-banner__desc">
            Desde este panel puede acceder a los tres módulos del Incremento 1
            para administrar el control de acceso, la estructura académica y la
            organización semestral de las mallas curriculares.
          </p>
        </div>
        <div>
          <span
            className="badge"
            style={{
              backgroundColor: 'rgba(255,255,255,0.16)',
              color: '#ffffff',
              border: '1px solid rgba(255,255,255,0.28)',
              padding: '7px 14px',
              fontSize: 13,
            }}
          >
            Rol actual: {usuario?.rol?.nombre ?? 'SIN ROL'}
          </span>
        </div>
      </section>

      <section className="stats-grid" aria-label="Resumen general del sistema">
        {statItems.map((item) => {
          const Icon = item.icon;
          return (
            <Link key={item.label} to={item.to} className="stat-card">
              <div className="stat-card__icon">
                <Icon size={22} />
              </div>
              <div>
                <div className="stat-card__value">
                  {loading ? '...' : item.value}
                </div>
                <div className="stat-card__label">{item.label}</div>
              </div>
            </Link>
          );
        })}
      </section>

      <section className="modules-grid" aria-label="Módulos del Incremento 1">
        <article className="module-card">
          <div className="module-card__header">
            <div className="module-card__icon">
              <ShieldCheck size={22} />
            </div>
            <div>
              <div className="module-card__tag">Módulo 1</div>
              <h2 className="module-card__title">Control de Acceso</h2>
            </div>
          </div>
          <p className="module-card__desc">
            Administre los perfiles de permisos y las cuentas de usuarios
            autorizadas a operar la plataforma académica.
          </p>
          <div className="module-card__links">
            <Link to="/roles" className="module-link">
              <span className="module-link__left">
                <ShieldCheck size={17} />
                <span>Gestor de Roles</span>
              </span>
              <ArrowRight size={16} className="module-link__arrow" />
            </Link>
            <Link to="/usuarios" className="module-link">
              <span className="module-link__left">
                <Users size={17} />
                <span>Gestor de Usuarios</span>
              </span>
              <ArrowRight size={16} className="module-link__arrow" />
            </Link>
          </div>
        </article>

        <article className="module-card">
          <div className="module-card__header">
            <div className="module-card__icon">
              <Building2 size={22} />
            </div>
            <div>
              <div className="module-card__tag">Módulo 2</div>
              <h2 className="module-card__title">Estructura Académica</h2>
            </div>
          </div>
          <p className="module-card__desc">
            Gestione la jerarquía institucional de la universidad: facultades,
            carreras vigentes y resoluciones de planes de estudio.
          </p>
          <div className="module-card__links">
            <Link to="/facultades" className="module-link">
              <span className="module-link__left">
                <Building2 size={17} />
                <span>Facultades</span>
              </span>
              <ArrowRight size={16} className="module-link__arrow" />
            </Link>
            <Link to="/carreras" className="module-link">
              <span className="module-link__left">
                <GraduationCap size={17} />
                <span>Directorio de Carreras</span>
              </span>
              <ArrowRight size={16} className="module-link__arrow" />
            </Link>
            <Link to="/planes-estudio" className="module-link">
              <span className="module-link__left">
                <FileSpreadsheet size={17} />
                <span>Planes de Estudio</span>
              </span>
              <ArrowRight size={16} className="module-link__arrow" />
            </Link>
          </div>
        </article>

        <article className="module-card">
          <div className="module-card__header">
            <div className="module-card__icon">
              <LayoutGrid size={22} />
            </div>
            <div>
              <div className="module-card__tag">Módulo 3</div>
              <h2 className="module-card__title">Asignatura y Malla</h2>
            </div>
          </div>
          <p className="module-card__desc">
            Mantenga el catálogo de materias con créditos y carga horaria, y
            organice visualmente su distribución por semestre en cada plan.
          </p>
          <div className="module-card__links">
            <Link to="/asignaturas" className="module-link">
              <span className="module-link__left">
                <BookMarked size={17} />
                <span>Ficha de Materias</span>
              </span>
              <ArrowRight size={16} className="module-link__arrow" />
            </Link>
            <Link to="/estructura-semestral" className="module-link">
              <span className="module-link__left">
                <LayoutGrid size={17} />
                <span>Estructura Semestral</span>
              </span>
              <ArrowRight size={16} className="module-link__arrow" />
            </Link>
          </div>
        </article>
      </section>
    </div>
  );
}
