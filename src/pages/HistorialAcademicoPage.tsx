
import { useMemo, useState } from 'react';
import {
  BookOpen,
  CalendarDays,
  Eye,
  GraduationCap,
  Search,
  X,
} from 'lucide-react';
import { Modal } from '../components/Modal';

type EstadoAsignatura = 'APROBADA' | 'REPROBADA' | 'EN CURSO';

interface AsignaturaHistorial {
  codigo: string;
  nombre: string;
  periodo: string;
  creditos: number;
  calificacion: number | null;
  estado: EstadoAsignatura;
}

interface HistorialEstudiante {
  id: number;
  matricula: string;
  ci: string;
  nombre: string;
  carrera: string;
  plan: string;
  asignaturas: AsignaturaHistorial[];
}

const initialData: HistorialEstudiante[] = [
  {
    id: 1,
    matricula: '2024-001',
    ci: '5.123.456',
    nombre: 'María González',
    carrera: 'Ingeniería en Informática',
    plan: 'Plan 2024',
    asignaturas: [
      {
        codigo: 'INF101',
        nombre: 'Introducción a la Informática',
        periodo: '2024 - 1.er semestre',
        creditos: 4,
        calificacion: 5,
        estado: 'APROBADA',
      },
      {
        codigo: 'MAT101',
        nombre: 'Matemática Básica',
        periodo: '2024 - 1.er semestre',
        creditos: 5,
        calificacion: 4,
        estado: 'APROBADA',
      },
      {
        codigo: 'INF202',
        nombre: 'Programación II',
        periodo: '2024 - 2.º semestre',
        creditos: 5,
        calificacion: 3,
        estado: 'APROBADA',
      },
      {
        codigo: 'INF203',
        nombre: 'Estructuras de Datos',
        periodo: '2025 - 1.er semestre',
        creditos: 5,
        calificacion: null,
        estado: 'EN CURSO',
      },
      {
        codigo: 'MAT202',
        nombre: 'Matemática Discreta',
        periodo: '2025 - 1.er semestre',
        creditos: 4,
        calificacion: 2,
        estado: 'REPROBADA',
      },
    ],
  },
  {
    id: 2,
    matricula: '2023-015',
    ci: '4.987.321',
    nombre: 'Carlos Ramírez',
    carrera: 'Ingeniería en Informática',
    plan: 'Plan 2024',
    asignaturas: [
      {
        codigo: 'INF101',
        nombre: 'Introducción a la Informática',
        periodo: '2023 - 1.er semestre',
        creditos: 4,
        calificacion: 4,
        estado: 'APROBADA',
      },
      {
        codigo: 'MAT101',
        nombre: 'Matemática Básica',
        periodo: '2023 - 1.er semestre',
        creditos: 5,
        calificacion: 3,
        estado: 'APROBADA',
      },
      {
        codigo: 'INF202',
        nombre: 'Programación II',
        periodo: '2024 - 1.er semestre',
        creditos: 5,
        calificacion: 2,
        estado: 'REPROBADA',
      },
    ],
  },
  {
    id: 3,
    matricula: '2025-008',
    ci: '6.234.567',
    nombre: 'Lucía Fernández',
    carrera: 'Ingeniería Comercial',
    plan: 'Plan 2025',
    asignaturas: [
      {
        codigo: 'ADM101',
        nombre: 'Introducción a la Administración',
        periodo: '2025 - 1.er semestre',
        creditos: 4,
        calificacion: 5,
        estado: 'APROBADA',
      },
      {
        codigo: 'ECO101',
        nombre: 'Economía General',
        periodo: '2025 - 1.er semestre',
        creditos: 4,
        calificacion: null,
        estado: 'EN CURSO',
      },
    ],
  },
];

const estadoStyles: Record<EstadoAsignatura, React.CSSProperties> = {
  APROBADA: {
    color: '#166534',
    background: '#dcfce7',
  },
  REPROBADA: {
    color: '#991b1b',
    background: '#fee2e2',
  },
  'EN CURSO': {
    color: '#92400e',
    background: '#fef3c7',
  },
};

export function HistorialAcademicoPage() {
  const [items] = useState<HistorialEstudiante[]>(initialData);
  const [search, setSearch] = useState('');
  const [carreraFilter, setCarreraFilter] = useState('TODAS');
  const [estadoFilter, setEstadoFilter] = useState('TODOS');
  const [selected, setSelected] = useState<HistorialEstudiante | null>(null);

  const carreras = useMemo(
    () => [...new Set(items.map((item) => item.carrera))],
    [items],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return items.filter((item) => {
      const matchesSearch = [
        item.nombre,
        item.matricula,
        item.ci,
      ].some((value) => value.toLowerCase().includes(query));

      const matchesCarrera =
        carreraFilter === 'TODAS' || item.carrera === carreraFilter;

      const estados = item.asignaturas.map((asignatura) => asignatura.estado);
      const matchesEstado =
        estadoFilter === 'TODOS' || estados.includes(estadoFilter as EstadoAsignatura);

      return matchesSearch && matchesCarrera && matchesEstado;
    });
  }, [items, search, carreraFilter, estadoFilter]);

  const getTotals = (estudiante: HistorialEstudiante) => {
    const asignaturas = estudiante.asignaturas;

    return {
      aprobadas: asignaturas.filter((item) => item.estado === 'APROBADA').length,
      reprobadas: asignaturas.filter((item) => item.estado === 'REPROBADA').length,
      enCurso: asignaturas.filter((item) => item.estado === 'EN CURSO').length,
      creditos: asignaturas
        .filter((item) => item.estado === 'APROBADA')
        .reduce((total, item) => total + item.creditos, 0),
    };
  };

  const getGlobalTotals = () => {
    const asignaturas = items.flatMap((item) => item.asignaturas);

    return {
      estudiantes: items.length,
      aprobadas: asignaturas.filter((item) => item.estado === 'APROBADA').length,
      reprobadas: asignaturas.filter((item) => item.estado === 'REPROBADA').length,
      enCurso: asignaturas.filter((item) => item.estado === 'EN CURSO').length,
    };
  };

  const totals = getGlobalTotals();

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Historial Académico</h1>
          <p className="page-header__subtitle">
            Consulta de la trayectoria académica y el rendimiento de los estudiantes.
          </p>
        </div>
      </div>

      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: 16,
          marginBottom: 20,
        }}
      >
        <div className="card" style={{ padding: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <GraduationCap size={22} />
            <span>Estudiantes</span>
          </div>
          <h2 style={{ margin: '12px 0 0', fontSize: 26 }}>
            {totals.estudiantes}
          </h2>
        </div>

        <div className="card" style={{ padding: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <BookOpen size={22} />
            <span>Materias aprobadas</span>
          </div>
          <h2 style={{ margin: '12px 0 0', fontSize: 26 }}>
            {totals.aprobadas}
          </h2>
        </div>

        <div className="card" style={{ padding: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <CalendarDays size={22} />
            <span>Materias en curso</span>
          </div>
          <h2 style={{ margin: '12px 0 0', fontSize: 26 }}>
            {totals.enCurso}
          </h2>
        </div>

        <div className="card" style={{ padding: 18 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <X size={22} />
            <span>Materias reprobadas</span>
          </div>
          <h2 style={{ margin: '12px 0 0', fontSize: 26 }}>
            {totals.reprobadas}
          </h2>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div
            className="toolbar__filters"
            style={{ flexWrap: 'wrap', flex: 1 }}
          >
            <div className="search-input-wrap">
              <Search size={16} className="search-input-wrap__icon" />
              <input
                type="text"
                className="form-control"
                placeholder="Buscar por nombre, matrícula o CI..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              className="form-control"
              value={carreraFilter}
              onChange={(event) => setCarreraFilter(event.target.value)}
              aria-label="Filtrar por carrera"
            >
              <option value="TODAS">Todas las carreras</option>
              {carreras.map((carrera) => (
                <option key={carrera} value={carrera}>
                  {carrera}
                </option>
              ))}
            </select>

            <select
              className="form-control"
              value={estadoFilter}
              onChange={(event) => setEstadoFilter(event.target.value)}
              aria-label="Filtrar por estado académico"
            >
              <option value="TODOS">Todos los estados</option>
              <option value="APROBADA">Con materias aprobadas</option>
              <option value="REPROBADA">Con materias reprobadas</option>
              <option value="EN CURSO">Con materias en curso</option>
            </select>
          </div>

          <span className="toolbar__meta">
            {filtered.length} de {items.length} estudiantes
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="state-box">
            <div className="state-box__icon">
              <Search size={24} />
            </div>
            <div className="state-box__title">
              No se encontraron estudiantes
            </div>
            <p className="state-box__desc">
              Probá modificando los criterios de búsqueda o los filtros.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Matrícula</th>
                  <th>Estudiante</th>
                  <th>Carrera</th>
                  <th>Materias</th>
                  <th>Créditos aprobados</th>
                  <th style={{ textAlign: 'right' }}>Detalle</th>
                </tr>
              </thead>

              <tbody>
                {filtered.map((item) => {
                  const studentTotals = getTotals(item);

                  return (
                    <tr key={item.id}>
                      <td>
                        <span className="code-chip">{item.matricula}</span>
                      </td>
                      <td>
                        <strong>{item.nombre}</strong>
                        <div style={{ fontSize: 12, opacity: 0.7 }}>
                          CI: {item.ci}
                        </div>
                      </td>
                      <td>
                        <strong>{item.carrera}</strong>
                        <div style={{ fontSize: 12, opacity: 0.7 }}>
                          {item.plan}
                        </div>
                      </td>
                      <td>
                        <div style={{ fontSize: 13 }}>
                          <span style={{ color: '#166534' }}>
                            {studentTotals.aprobadas} aprobadas
                          </span>
                          {' · '}
                          <span style={{ color: '#991b1b' }}>
                            {studentTotals.reprobadas} reprobadas
                          </span>
                          {' · '}
                          <span style={{ color: '#92400e' }}>
                            {studentTotals.enCurso} en curso
                          </span>
                        </div>
                      </td>
                      <td>{studentTotals.creditos}</td>
                      <td style={{ textAlign: 'right' }}>
                        <button
                          type="button"
                          className="btn-icon"
                          title="Consultar historial"
                          aria-label={`Consultar historial de ${item.nombre}`}
                          onClick={() => setSelected(item)}
                        >
                          <Eye size={17} />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selected && (
        <Modal
          isOpen={Boolean(selected)}
          title="Detalle del Historial Académico"
          subtitle={`${selected.nombre} · Matrícula ${selected.matricula}`}
          onClose={() => setSelected(null)}
          size="lg"
        >
          <div style={{ display: 'grid', gap: 12, marginBottom: 20 }}>
            <div>
              <strong>Cédula:</strong> {selected.ci}
            </div>
            <div>
              <strong>Carrera:</strong> {selected.carrera}
            </div>
            <div>
              <strong>Plan de estudio:</strong> {selected.plan}
            </div>
          </div>

          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Asignatura</th>
                  <th>Período</th>
                  <th>Créditos</th>
                  <th>Calificación</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {selected.asignaturas.map((asignatura) => (
                  <tr key={`${asignatura.codigo}-${asignatura.periodo}`}>
                    <td>
                      <span className="code-chip">{asignatura.codigo}</span>
                      <div style={{ marginTop: 4 }}>
                        {asignatura.nombre}
                      </div>
                    </td>
                    <td>{asignatura.periodo}</td>
                    <td>{asignatura.creditos}</td>
                    <td>{asignatura.calificacion ?? 'Pendiente'}</td>
                    <td>
                      <span
                        style={{
                          ...estadoStyles[asignatura.estado],
                          display: 'inline-block',
                          padding: '4px 9px',
                          borderRadius: 20,
                          fontSize: 11,
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {asignatura.estado}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: 16, textAlign: 'right' }}>
            <button
              type="button"
              className="btn btn--secondary"
              onClick={() => setSelected(null)}
            >
              Cerrar
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
