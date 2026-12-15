import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  BookOpen,
  CalendarDays,
  Eye,
  GraduationCap,
  Layers,
  Search,
  X,
  Plus,
  Pencil,
  Trash2,
  Upload,
  RefreshCw,
} from 'lucide-react';
import { CargaRapidaSemestre } from '../components/historial/CargaRapidaSemestre';
import { Modal } from '../components/Modal';
import { useAuth } from '../context/authContextStore';
import {
  asignaturasService,
  carrerasService,
  historialAcademicoService,
  informesService,
  planesEstudioService,
  usuariosService,
  type EstadoHistorial,
  type HistorialAcademico,
  type ImportarHistorialResponse,
} from '../services/endpoints';
import {
  getPermissions,
  normalizeRoleName,
  ROLES,
} from '../utils/permissions';
import {
  buildPeriodoString,
  CICLOS_ACADEMICOS,
  computeEstadoFromNota,
  formatPeriodoDisplay,
  getAnioOptions,
  getDefaultPeriodoParts,
  isValidPeriodo,
  parsePeriodo,
  type CicloAcademico,
} from '../utils/periodo';
import {
  formatStudentOptionLabel,
  matchesSearchTokens,
  studentMatchesPlanOrCarrera,
} from '../utils/studentSearch';

interface HistorialEstudiante {
  id: number;
  nombre: string;
  ci: string;
  email: string;
  asignaturas: HistorialAcademico[];
}

interface FormularioHistorial {
  usuario_id: string;
  asignatura_id: string;
  plan_estudio_id: string;
  periodoAnio: number;
  periodoCiclo: CicloAcademico;
  nota: string;
  estado: EstadoHistorial;
  intento: string;
}

function crearFormularioInicial(): FormularioHistorial {
  const { anio, ciclo } = getDefaultPeriodoParts();
  return {
    usuario_id: '',
    asignatura_id: '',
    plan_estudio_id: '',
    periodoAnio: anio,
    periodoCiclo: ciclo,
    nota: '',
    estado: 'EN_CURSO',
    intento: '1',
  };
}

const estados: EstadoHistorial[] = [
  'APROBADO',
  'REPROBADO',
  'EN_CURSO',
  'CONVALIDADO',
];

const estadoLabels: Record<EstadoHistorial, string> = {
  APROBADO: 'Aprobado',
  REPROBADO: 'Reprobado',
  EN_CURSO: 'En curso',
  CONVALIDADO: 'Convalidado',
};

const estadoStyles: Record<EstadoHistorial, React.CSSProperties> = {
  APROBADO: {
    color: '#166534',
    background: '#dcfce7',
  },
  REPROBADO: {
    color: '#991b1b',
    background: '#fee2e2',
  },
  EN_CURSO: {
    color: '#92400e',
    background: '#fef3c7',
  },
  CONVALIDADO: {
    color: '#1e40af',
    background: '#dbeafe',
  },
};

function obtenerMensajeError(error: unknown): string {
  const respuesta = error as {
    response?: {
      data?: {
        message?: string | string[];
      };
    };
  };

  const mensaje = respuesta.response?.data?.message;

  if (Array.isArray(mensaje)) {
    return mensaje.join(', ');
  }

  if (mensaje) {
    return mensaje;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return 'Ocurrió un error al procesar la solicitud.';
}

function formatearPeriodo(periodo: string): string {
  return formatPeriodoDisplay(periodo);
}

export function HistorialAcademicoPage() {
  const { usuario } = useAuth();
  const { canAccessUsuarios, canWriteHistorial } = getPermissions(usuario);

  const puedeEditar = canWriteHistorial;
  const [vistaActiva, setVistaActiva] = useState<'registrado' | 'carga-rapida'>(
    'registrado',
  );

  const [registros, setRegistros] = useState<HistorialAcademico[]>([]);
  const [estudiantesCatalogo, setEstudiantesCatalogo] = useState<
    Awaited<ReturnType<typeof informesService.getEstudiantes>>
  >([]);
  const [usuarios, setUsuarios] = useState<
    Awaited<ReturnType<typeof usuariosService.getAll>>
  >([]);
  const [asignaturas, setAsignaturas] = useState<
    Awaited<ReturnType<typeof asignaturasService.getAll>>
  >([]);
  const [carreras, setCarreras] = useState<
    Awaited<ReturnType<typeof carrerasService.getAll>>
  >([]);
  const [planes, setPlanes] = useState<
    Awaited<ReturnType<typeof planesEstudioService.getAll>>
  >([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [resultadoImportacion, setResultadoImportacion] =
    useState<ImportarHistorialResponse | null>(null);

  const [search, setSearch] = useState('');
  const [estadoFilter, setEstadoFilter] = useState('TODOS');

  const [selected, setSelected] = useState<HistorialEstudiante | null>(null);

  const [modalFormulario, setModalFormulario] = useState(false);
  const [registroEditar, setRegistroEditar] =
    useState<HistorialAcademico | null>(null);
  const [formulario, setFormulario] = useState<FormularioHistorial>(
    crearFormularioInicial,
  );
  const [modalStudentSearch, setModalStudentSearch] = useState('');

  const [archivo, setArchivo] = useState<File | null>(null);
  const [importando, setImportando] = useState(false);

  const cargarDatos = async () => {
    setLoading(true);
    try {
      const [
        historialRes,
        informesEstRes,
        usuariosRes,
        asignaturasRes,
        carrerasRes,
        planesRes,
      ] = await Promise.allSettled([
        historialAcademicoService.getAll(),
        informesService.getEstudiantes(),
        canAccessUsuarios ? usuariosService.getAll() : Promise.resolve([]),
        asignaturasService.getAll(),
        carrerasService.getAll(),
        planesEstudioService.getAll(),
      ]);

      if (historialRes.status === 'rejected') {
        setError(obtenerMensajeError(historialRes.reason));
        return;
      }

      setError('');
      setRegistros(historialRes.value);

      if (informesEstRes.status === 'fulfilled') {
        setEstudiantesCatalogo(informesEstRes.value);
      }
      if (usuariosRes.status === 'fulfilled') {
        setUsuarios(usuariosRes.value);
      }
      if (asignaturasRes.status === 'fulfilled') {
        setAsignaturas(asignaturasRes.value);
      }
      if (carrerasRes.status === 'fulfilled') {
        setCarreras(carrerasRes.value);
      }
      if (planesRes.status === 'fulfilled') {
        setPlanes(planesRes.value);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let activo = true;

    Promise.allSettled([
      historialAcademicoService.getAll(),
      informesService.getEstudiantes(),
      canAccessUsuarios ? usuariosService.getAll() : Promise.resolve([]),
      asignaturasService.getAll(),
      carrerasService.getAll(),
      planesEstudioService.getAll(),
    ])
      .then(
        ([
          historialRes,
          informesEstRes,
          usuariosRes,
          asignaturasRes,
          carrerasRes,
          planesRes,
        ]) => {
          if (!activo) return;

          if (historialRes.status === 'rejected') {
            setError(obtenerMensajeError(historialRes.reason));
            return;
          }

          setError('');
          setRegistros(historialRes.value);

          if (informesEstRes.status === 'fulfilled') {
            setEstudiantesCatalogo(informesEstRes.value);
          }
          if (usuariosRes.status === 'fulfilled') {
            setUsuarios(usuariosRes.value);
          }
          if (asignaturasRes.status === 'fulfilled') {
            setAsignaturas(asignaturasRes.value);
          }
          if (carrerasRes.status === 'fulfilled') {
            setCarreras(carrerasRes.value);
          }
          if (planesRes.status === 'fulfilled') {
            setPlanes(planesRes.value);
          }
        },
      )
      .finally(() => {
        if (activo) {
          setLoading(false);
        }
      });

    return () => {
      activo = false;
    };
  }, [canAccessUsuarios]);

  const estudiantes = useMemo<HistorialEstudiante[]>(() => {
    const agrupados = new Map<number, HistorialEstudiante>();

    registros.forEach((registro) => {
      const idUsuario = registro.usuario_id;

      if (!agrupados.has(idUsuario)) {
        agrupados.set(idUsuario, {
          id: idUsuario,
          nombre: registro.usuario.nombre_completo,
          ci: registro.usuario.ci,
          email: registro.usuario.email,
          asignaturas: [],
        });
      }

      agrupados.get(idUsuario)?.asignaturas.push(registro);
    });

    return Array.from(agrupados.values());
  }, [registros]);

  const filtered = useMemo(() => {
    return estudiantes.filter((estudiante) => {
      const coincideBusqueda = matchesSearchTokens(search, [
        estudiante.nombre,
        estudiante.email,
        estudiante.ci,
      ]);

      const coincideEstado =
        estadoFilter === 'TODOS' ||
        estudiante.asignaturas.some(
          (asignatura) => asignatura.estado === estadoFilter,
        );

      return coincideBusqueda && coincideEstado;
    });
  }, [estudiantes, search, estadoFilter]);

  const getTotals = (estudiante: HistorialEstudiante) => {
    const materias = estudiante.asignaturas;

    return {
      aprobadas: materias.filter((item) => item.estado === 'APROBADO').length,
      reprobadas: materias.filter((item) => item.estado === 'REPROBADO').length,
      enCurso: materias.filter((item) => item.estado === 'EN_CURSO').length,
      convalidadas: materias.filter((item) => item.estado === 'CONVALIDADO')
        .length,
      creditos: materias
        .filter(
          (item) =>
            item.estado === 'APROBADO' || item.estado === 'CONVALIDADO',
        )
        .reduce((total, item) => total + item.asignatura.creditos, 0),
    };
  };

  const totales = useMemo(() => {
    return {
      estudiantes: estudiantes.length,
      aprobadas: registros.filter((item) => item.estado === 'APROBADO').length,
      reprobadas: registros.filter((item) => item.estado === 'REPROBADO').length,
      enCurso: registros.filter((item) => item.estado === 'EN_CURSO').length,
    };
  }, [estudiantes, registros]);

  const abrirNuevo = () => {
    setRegistroEditar(null);
    setFormulario(crearFormularioInicial());
    setModalStudentSearch('');
    setError('');
    setModalFormulario(true);
  };

  const abrirEdicion = (registro: HistorialAcademico) => {
    setRegistroEditar(registro);
    const parsedPeriodo = parsePeriodo(registro.periodo);

    setFormulario({
      usuario_id: String(registro.usuario_id),
      asignatura_id: String(registro.asignatura_id),
      plan_estudio_id: String(registro.plan_estudio_id ?? ''),
      periodoAnio: parsedPeriodo.anio,
      periodoCiclo: parsedPeriodo.ciclo,
      nota:
        registro.estado === 'EN_CURSO' || registro.nota === null
          ? ''
          : String(registro.nota),
      estado: registro.estado,
      intento: String(registro.intento),
    });

    setModalStudentSearch('');
    setError('');
    setModalFormulario(true);
  };

  const guardarRegistro = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!puedeEditar) return;

    const periodoStr = buildPeriodoString(
      formulario.periodoAnio,
      formulario.periodoCiclo,
    );
    const nota = formulario.estado === 'EN_CURSO' ? '' : formulario.nota.trim();

    if (!isValidPeriodo(periodoStr)) {
      setError('El período debe tener el formato AAAA/Otoño o AAAA/Primavera.');
      return;
    }

    if (nota && (Number(nota) < 0 || Number(nota) > 5)) {
      setError('La calificación debe estar entre 0 y 5.');
      return;
    }

    const payload = {
      usuario_id: Number(formulario.usuario_id),
      asignatura_id: Number(formulario.asignatura_id),
      plan_estudio_id: Number(formulario.plan_estudio_id),
      periodo: periodoStr,
      ...(nota ? { nota: Number(nota) } : {}),
      estado: formulario.estado,
      intento: Number(formulario.intento),
    };

    setSaving(true);
    setError('');

    try {
      if (registroEditar) {
        await historialAcademicoService.update(registroEditar.id, payload);
        setMensaje('Registro actualizado correctamente.');
      } else {
        await historialAcademicoService.create(payload);
        setMensaje('Registro creado correctamente.');
      }

      setModalFormulario(false);
      setRegistroEditar(null);
      setFormulario(crearFormularioInicial());

      await cargarDatos();
    } catch (err) {
      setError(obtenerMensajeError(err));
    } finally {
      setSaving(false);
    }
  };

  const eliminarRegistro = async (registro: HistorialAcademico) => {
    if (!puedeEditar) return;

    const confirmar = window.confirm(
      `¿Deseás eliminar el historial de ${registro.usuario.nombre_completo} para ${registro.asignatura.nombre}?`,
    );

    if (!confirmar) return;

    setError('');
    setMensaje('');

    try {
      await historialAcademicoService.remove(registro.id);
      setMensaje('Registro eliminado correctamente.');

      setSelected(null);
      await cargarDatos();
    } catch (err) {
      setError(obtenerMensajeError(err));
    }
  };

  const importarArchivo = async () => {
    if (!puedeEditar || !archivo) return;

    setImportando(true);
    setError('');
    setMensaje('');
    setResultadoImportacion(null);

    try {
      const resultado = await historialAcademicoService.importar(archivo);

      setResultadoImportacion(resultado);
      setMensaje(
        `Importación finalizada: ${resultado.importados} de ${resultado.total} registros importados.`,
      );

      setArchivo(null);
      await cargarDatos();
    } catch (err) {
      setError(obtenerMensajeError(err));
    } finally {
      setImportando(false);
    }
  };

  const usuariosDisponibles = useMemo(() => {
    const mapa = new Map<
      number,
      {
        id: number;
        nombre_completo: string;
        ci: string;
        email: string;
        plan_estudio_id?: number | null;
        plan_estudio?: (typeof planes)[number] | null;
      }
    >();

    // 1) Fuente principal: GET /api/informes/estudiantes (incluye email y plan_estudio_id)
    estudiantesCatalogo.forEach((est) => {
      mapa.set(est.id, {
        id: est.id,
        nombre_completo: est.nombre_completo,
        ci: est.ci,
        email: est.email ?? '',
        plan_estudio_id: est.plan_estudio_id ?? null,
        plan_estudio: est.plan_estudio ?? null,
      });
    });

    // 2) Respaldo / enriquecimiento con /api/usuarios (solo rol ESTUDIANTE — QA-11)
    if (usuarios.length > 0) {
      usuarios
        .filter((u) => normalizeRoleName(u.rol?.nombre) === ROLES.ESTUDIANTE)
        .forEach((u) => {
          const existing = mapa.get(u.id);
          if (!existing) {
            mapa.set(u.id, {
              id: u.id,
              nombre_completo: u.nombre_completo,
              ci: u.ci,
              email: u.email ?? '',
              plan_estudio_id: u.plan_estudio_id ?? null,
              plan_estudio: u.plan_estudio ?? null,
            });
          } else {
            mapa.set(u.id, {
              ...existing,
              email: existing.email || u.email || '',
              plan_estudio_id:
                existing.plan_estudio_id ?? u.plan_estudio_id ?? null,
              plan_estudio: existing.plan_estudio ?? u.plan_estudio ?? null,
            });
          }
        });
    }

    // 3) Respaldo con los estudiantes presentes en el historial
    estudiantes.forEach((e) => {
      if (!mapa.has(e.id)) {
        const planFromReg = e.asignaturas.find(
          (a) => a.plan_estudio_id != null,
        )?.plan_estudio_id;
        mapa.set(e.id, {
          id: e.id,
          nombre_completo: e.nombre,
          ci: e.ci,
          email: e.email ?? '',
          plan_estudio_id: planFromReg ?? null,
        });
      }
    });

    return Array.from(mapa.values()).sort((a, b) =>
      a.nombre_completo.localeCompare(b.nombre_completo, 'es'),
    );
  }, [estudiantesCatalogo, usuarios, estudiantes]);

  const planesById = useMemo(() => {
    const map = new Map<number, (typeof planes)[number]>();
    planes.forEach((p) => map.set(p.id, p));
    return map;
  }, [planes]);

  const modalEstudiantesInfo = useMemo(() => {
    const planSelected = formulario.plan_estudio_id;
    const enPlan = planSelected
      ? usuariosDisponibles.filter((est) =>
          studentMatchesPlanOrCarrera(est, planSelected, null, planesById),
        )
      : usuariosDisponibles;

    const q = modalStudentSearch.trim();
    let list = enPlan;
    let isGlobal = false;

    if (q) {
      const scoped = enPlan.filter((est) =>
        matchesSearchTokens(q, [est.nombre_completo, est.email, est.ci]),
      );
      if (scoped.length > 0 || !planSelected) {
        list = scoped;
      } else {
        const globalMatches = usuariosDisponibles.filter((est) =>
          matchesSearchTokens(q, [est.nombre_completo, est.email, est.ci]),
        );
        list = globalMatches;
        isGlobal = globalMatches.length > 0;
      }
    }

    // Asegurar que el estudiante actualmente seleccionado (ej. en edición) siempre esté disponible
    if (
      formulario.usuario_id &&
      !list.some((est) => String(est.id) === formulario.usuario_id)
    ) {
      const current = usuariosDisponibles.find(
        (est) => String(est.id) === formulario.usuario_id,
      );
      if (current) {
        list = [current, ...list];
      }
    }

    return {
      enPlanCount: enPlan.length,
      items: list,
      isGlobal,
    };
  }, [
    formulario.plan_estudio_id,
    formulario.usuario_id,
    modalStudentSearch,
    planesById,
    usuariosDisponibles,
  ]);

  const carrerasMap = useMemo(() => {
    const map = new Map<number, string>();
    carreras.forEach((c) => map.set(c.id, c.nombre));
    return map;
  }, [carreras]);

  const formatearEtiquetaPlan = (plan: (typeof planes)[number]) => {
    const nombreCarrera =
      plan.carrera?.nombre ?? carrerasMap.get(plan.carrera_id);
    return nombreCarrera
      ? `${nombreCarrera} — ${plan.nombre_plan}`
      : plan.nombre_plan;
  };

  const planesDisponibles = planes.filter(
    (plan) => plan.vigente || plan.id === Number(formulario.plan_estudio_id),
  );

  const tabActiva = puedeEditar ? vistaActiva : 'registrado';

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Historial Académico</h1>
          <p className="page-header__subtitle">
            Consulta de la trayectoria académica, registro individual, carga
            rápida por semestre e importación JSON.
          </p>
        </div>

        <button
          type="button"
          className="btn btn--secondary"
          onClick={() => void cargarDatos()}
          disabled={loading}
        >
          <RefreshCw size={16} />
          Actualizar
        </button>
      </div>

      {puedeEditar && (
        <div
          className="report-tabs"
          role="tablist"
          aria-label="Vistas del Historial Académico"
        >
          <button
            type="button"
            role="tab"
            aria-selected={tabActiva === 'registrado'}
            className={`report-tab ${
              tabActiva === 'registrado' ? 'report-tab--active' : ''
            }`}
            onClick={() => setVistaActiva('registrado')}
          >
            <BookOpen size={16} />
            <span>Historial Registrado</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={tabActiva === 'carga-rapida'}
            className={`report-tab ${
              tabActiva === 'carga-rapida' ? 'report-tab--active' : ''
            }`}
            onClick={() => setVistaActiva('carga-rapida')}
          >
            <Layers size={16} />
            <span>Carga Rápida por Semestre</span>
          </button>
        </div>
      )}

      {tabActiva === 'carga-rapida' && puedeEditar ? (
        <CargaRapidaSemestre
          estudiantes={usuariosDisponibles}
          carreras={carreras}
          planes={planes}
          registros={registros}
          onRefreshHistorial={cargarDatos}
        />
      ) : (
        <>
          {error && (
            <div
              role="alert"
              style={{
                padding: 12,
                marginBottom: 16,
                borderRadius: 8,
                background: '#fee2e2',
                color: '#991b1b',
              }}
            >
              {error}
            </div>
          )}

          {mensaje && (
            <div
              role="status"
              style={{
                padding: 12,
                marginBottom: 16,
                borderRadius: 8,
                background: '#dcfce7',
                color: '#166534',
              }}
            >
              {mensaje}
            </div>
          )}

          {resultadoImportacion &&
            resultadoImportacion.rechazados.length > 0 && (
              <div
                style={{
                  padding: 14,
                  marginBottom: 16,
                  borderRadius: 8,
                  background: '#fef3c7',
                  color: '#92400e',
                }}
              >
                <strong>Registros rechazados:</strong>
                <ul>
                  {resultadoImportacion.rechazados.map((item, index) => (
                    <li key={`${item.fila}-${index}`}>
                      Fila {item.fila}: {item.motivo}
                    </li>
                  ))}
                </ul>
              </div>
            )}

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
                {totales.estudiantes}
              </h2>
            </div>

            <div className="card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <BookOpen size={22} />
                <span>Materias aprobadas</span>
              </div>
              <h2 style={{ margin: '12px 0 0', fontSize: 26 }}>
                {totales.aprobadas}
              </h2>
            </div>

            <div className="card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <CalendarDays size={22} />
                <span>Materias en curso</span>
              </div>
              <h2 style={{ margin: '12px 0 0', fontSize: 26 }}>
                {totales.enCurso}
              </h2>
            </div>

            <div className="card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <X size={22} />
                <span>Materias reprobadas</span>
              </div>
              <h2 style={{ margin: '12px 0 0', fontSize: 26 }}>
                {totales.reprobadas}
              </h2>
            </div>
          </div>

      <div className="card">
        <div
          className="toolbar"
          style={{ flexWrap: 'wrap', gap: 12 }}
        >
          <div
            className="toolbar__filters"
            style={{ flexWrap: 'wrap', flex: 1 }}
          >
            <div className="search-input-wrap">
              <Search size={16} className="search-input-wrap__icon" />
              <input
                type="text"
                className="form-control"
                placeholder="Buscar por nombre, CI o correo..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              className="form-control"
              value={estadoFilter}
              onChange={(event) => setEstadoFilter(event.target.value)}
              aria-label="Filtrar por estado académico"
            >
              <option value="TODOS">Todos los estados</option>
              <option value="APROBADO">Con materias aprobadas</option>
              <option value="REPROBADO">Con materias reprobadas</option>
              <option value="EN_CURSO">Con materias en curso</option>
              <option value="CONVALIDADO">Con materias convalidadas</option>
            </select>
          </div>

          <span className="toolbar__meta">
            {filtered.length} de {estudiantes.length} estudiantes
          </span>

          {puedeEditar && (
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button
                type="button"
                className="btn btn--secondary"
                onClick={abrirNuevo}
              >
                <Plus size={16} />
                Nuevo registro
              </button>

              <label
                className="btn btn--secondary"
                style={{ cursor: 'pointer' }}
              >
                <Upload size={16} />
                Seleccionar JSON
                <input
                  type="file"
                  accept=".json,application/json"
                  style={{ display: 'none' }}
                  onChange={(event) =>
                    setArchivo(event.target.files?.[0] ?? null)
                  }
                />
              </label>

              {archivo && (
                <button
                  type="button"
                  className="btn btn--primary"
                  onClick={() => void importarArchivo()}
                  disabled={importando}
                >
                  {importando ? 'Importando...' : 'Importar archivo'}
                </button>
              )}
            </div>
          )}
        </div>

        {loading ? (
          <div className="state-box">
            <div className="state-box__title">
              Cargando historial académico...
            </div>
          </div>
        ) : filtered.length === 0 ? (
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
                  <th>Estudiante</th>
                  <th>Correo electrónico</th>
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
                        <strong>{item.nombre}</strong>
                        <div style={{ fontSize: 12, opacity: 0.7 }}>
                          CI: {item.ci}
                        </div>
                      </td>

                      <td>{item.email}</td>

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
        </>
      )}

      {selected && (
        <Modal
          isOpen={Boolean(selected)}
          title="Detalle del Historial Académico"
          subtitle={`${selected.nombre} · CI ${selected.ci}`}
          onClose={() => setSelected(null)}
          size="lg"
        >
          <div style={{ display: 'grid', gap: 12, marginBottom: 20 }}>
            <div>
              <strong>Estudiante:</strong> {selected.nombre}
            </div>
            <div>
              <strong>Cédula:</strong> {selected.ci}
            </div>
            <div>
              <strong>Correo:</strong> {selected.email}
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
                  <th>Intento</th>
                  <th>Estado</th>
                  {puedeEditar && <th>Acciones</th>}
                </tr>
              </thead>

              <tbody>
                {selected.asignaturas.map((registro) => (
                  <tr key={registro.id}>
                    <td>
                      <span className="code-chip">
                        {registro.asignatura.codigo}
                      </span>
                      <div style={{ marginTop: 4 }}>
                        {registro.asignatura.nombre}
                      </div>
                    </td>

                    <td>{formatearPeriodo(registro.periodo)}</td>
                    <td>{registro.asignatura.creditos}</td>
                    <td>{registro.nota ?? 'Pendiente'}</td>
                    <td>{registro.intento}</td>

                    <td>
                      <span
                        style={{
                          ...estadoStyles[registro.estado],
                          display: 'inline-block',
                          padding: '4px 9px',
                          borderRadius: 20,
                          fontSize: 11,
                          fontWeight: 700,
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {estadoLabels[registro.estado]}
                      </span>
                    </td>

                    {puedeEditar && (
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="btn-icon"
                            title="Editar registro"
                            onClick={() => abrirEdicion(registro)}
                          >
                            <Pencil size={16} />
                          </button>

                          <button
                            type="button"
                            className="btn-icon"
                            title="Eliminar registro"
                            onClick={() => void eliminarRegistro(registro)}
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                      </td>
                    )}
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

      {modalFormulario && (
        <Modal
          isOpen={modalFormulario}
          title={registroEditar ? 'Editar registro académico' : 'Nuevo registro académico'}
          subtitle="Completá los datos del historial académico."
          onClose={() => {
            setModalFormulario(false);
            setRegistroEditar(null);
            setError('');
          }}
          size="lg"
        >
          <form onSubmit={guardarRegistro}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 14,
              }}
            >
              <div>
                <label className="form-label">Plan de estudio</label>
                <select
                  className="form-control"
                  value={formulario.plan_estudio_id}
                  onChange={(event) => {
                    const nextPlanId = event.target.value;
                    setModalStudentSearch('');
                    setFormulario((prev) => {
                      if (registroEditar || !prev.usuario_id || !nextPlanId) {
                        return { ...prev, plan_estudio_id: nextPlanId };
                      }
                      const currentEst = usuariosDisponibles.find(
                        (u) => String(u.id) === prev.usuario_id,
                      );
                      const stillMatches =
                        currentEst &&
                        studentMatchesPlanOrCarrera(
                          currentEst,
                          nextPlanId,
                          null,
                          planesById,
                        );
                      return {
                        ...prev,
                        plan_estudio_id: nextPlanId,
                        usuario_id: stillMatches ? prev.usuario_id : '',
                      };
                    });
                  }}
                  required
                >
                  <option value="">Seleccionar plan</option>
                  {planesDisponibles.map((item) => (
                    <option key={item.id} value={item.id}>
                      {formatearEtiquetaPlan(item)}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="student-field-header" style={{ marginBottom: 6 }}>
                  <label className="form-label">Estudiante</label>
                  <span className="student-count-pill">
                    {modalEstudiantesInfo.isGlobal
                      ? `${modalEstudiantesInfo.items.length} en otros planes`
                      : modalStudentSearch.trim()
                        ? `${modalEstudiantesInfo.items.length} de ${modalEstudiantesInfo.enPlanCount}`
                        : formulario.plan_estudio_id
                          ? `${modalEstudiantesInfo.enPlanCount} en este plan`
                          : `${usuariosDisponibles.length} estudiantes`}
                  </span>
                </div>
                <div className="student-selector-stack">
                  {!registroEditar && (
                    <div className="search-input-wrap search-input-wrap--sm">
                      <Search size={14} className="search-input-wrap__icon" />
                      <input
                        type="text"
                        className="form-control form-control--sm"
                        placeholder="Buscar por nombre, correo (est_...) o CI..."
                        value={modalStudentSearch}
                        onChange={(event) =>
                          setModalStudentSearch(event.target.value)
                        }
                        aria-label="Buscar estudiante por nombre, correo o CI"
                      />
                    </div>
                  )}
                  <select
                    className="form-control"
                    value={formulario.usuario_id}
                    onChange={(event) => {
                      const nextUid = event.target.value;
                      const foundEst = usuariosDisponibles.find(
                        (u) => String(u.id) === nextUid,
                      );
                      setFormulario((prev) => ({
                        ...prev,
                        usuario_id: nextUid,
                        plan_estudio_id:
                          foundEst?.plan_estudio_id != null
                            ? String(foundEst.plan_estudio_id)
                            : prev.plan_estudio_id,
                      }));
                    }}
                    required
                    disabled={Boolean(registroEditar)}
                  >
                    <option value="">Seleccionar estudiante</option>
                    {modalEstudiantesInfo.items.map((item) => (
                      <option key={item.id} value={item.id}>
                        {formatStudentOptionLabel(item)}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="form-label">Asignatura</label>
                <select
                  className="form-control"
                  value={formulario.asignatura_id}
                  onChange={(event) =>
                    setFormulario({
                      ...formulario,
                      asignatura_id: event.target.value,
                    })
                  }
                  required
                >
                  <option value="">Seleccionar asignatura</option>
                  {asignaturas.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.codigo} - {item.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label">Período (Año / Ciclo)</label>
                <div className="periodo-picker">
                  <select
                    className="form-control"
                    value={String(formulario.periodoAnio)}
                    onChange={(event) =>
                      setFormulario({
                        ...formulario,
                        periodoAnio: Number(event.target.value),
                      })
                    }
                    aria-label="Año del período"
                    required
                  >
                    {getAnioOptions(formulario.periodoAnio).map((y) => (
                      <option key={y} value={String(y)}>
                        {y}
                      </option>
                    ))}
                  </select>
                  <select
                    className="form-control"
                    value={formulario.periodoCiclo}
                    onChange={(event) =>
                      setFormulario({
                        ...formulario,
                        periodoCiclo: event.target.value as CicloAcademico,
                      })
                    }
                    aria-label="Ciclo del período"
                    required
                  >
                    {CICLOS_ACADEMICOS.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <span className="form-hint">
                  Valor:{' '}
                  <code>
                    {buildPeriodoString(
                      formulario.periodoAnio,
                      formulario.periodoCiclo,
                    )}
                  </code>
                </span>
              </div>

              <div>
                <label className="form-label">Calificación (0 a 5)</label>
                <input
                  className="form-control"
                  type="number"
                  min="0"
                  max="5"
                  step="0.01"
                  placeholder={
                    formulario.estado === 'EN_CURSO'
                      ? 'Deshabilitada en curso'
                      : 'Ej.: 4'
                  }
                  value={formulario.nota}
                  disabled={formulario.estado === 'EN_CURSO'}
                  onChange={(event) => {
                    const nextNota = event.target.value;
                    setFormulario((prev) => ({
                      ...prev,
                      nota: nextNota,
                      estado: computeEstadoFromNota(nextNota, prev.estado),
                    }));
                  }}
                />
                <span className="form-hint">
                  Nota ≥ 2 cambia a Aprobado; nota 0–1 cambia a Reprobado (excepto
                  Convalidado).
                </span>
              </div>

              <div>
                <label className="form-label">Estado</label>
                <select
                  className="form-control"
                  value={formulario.estado}
                  onChange={(event) => {
                    const nextEstado = event.target.value as EstadoHistorial;
                    setFormulario((prev) => ({
                      ...prev,
                      estado: nextEstado,
                      nota: nextEstado === 'EN_CURSO' ? '' : prev.nota,
                    }));
                  }}
                  required
                >
                  {estados.map((estado) => (
                    <option key={estado} value={estado}>
                      {estadoLabels[estado]}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="form-label">Número de intento</label>
                <input
                  className="form-control"
                  type="number"
                  min="1"
                  step="1"
                  value={formulario.intento}
                  onChange={(event) =>
                    setFormulario({
                      ...formulario,
                      intento: event.target.value,
                    })
                  }
                  required
                />
              </div>
            </div>

            {error && (
              <p style={{ color: '#991b1b', marginTop: 14 }} role="alert">
                {error}
              </p>
            )}

            <div
              style={{
                display: 'flex',
                justifyContent: 'flex-end',
                gap: 8,
                marginTop: 22,
              }}
            >
              <button
                type="button"
                className="btn btn--secondary"
                onClick={() => {
                  setModalFormulario(false);
                  setRegistroEditar(null);
                  setError('');
                }}
                disabled={saving}
              >
                Cancelar
              </button>

              <button
                type="submit"
                className="btn btn--primary"
                disabled={saving}
              >
                {saving
                  ? 'Guardando...'
                  : registroEditar
                    ? 'Guardar cambios'
                    : 'Crear registro'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
