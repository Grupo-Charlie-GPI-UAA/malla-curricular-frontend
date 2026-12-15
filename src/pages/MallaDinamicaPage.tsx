import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  BookCheck,
  BookOpen,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  Filter,
  FlaskConical,
  GitBranch,
  GraduationCap,
  Info,
  Lock,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Unlock,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import { Modal } from '../components/Modal';
import { useAuth } from '../context/authContextStore';
import { useToast } from '../context/toastContextStore';
import { useEstudiantesCatalog } from '../hooks/useEstudiantesCatalog';
import { getErrorMessage } from '../services/api';
import {
  carrerasService,
  mallaDinamicaService,
  planesEstudioService,
} from '../services/endpoints';
import type {
  Carrera,
  EstadoMateriaMalla,
  MallaDinamicaResponse,
  MallaMateriaNodo,
  PlanEstudio,
} from '../types/models';
import { getPermissions } from '../utils/permissions';
import {
  ESTUDIANTE_SIN_PLAN_MSG,
  extractCarrerasFromPlanes,
} from '../utils/studentPlans';
import {
  formatStudentOptionLabel,
  matchesSearchTokens,
  studentMatchesPlanOrCarrera,
} from '../utils/studentSearch';

type EstadoFiltroRapido =
  | 'TODOS'
  | 'HABILITADA'
  | 'APROBADO'
  | 'EN_CURSO'
  | 'REPROBADO'
  | 'BLOQUEADA';

const ESTADO_META: Record<
  EstadoMateriaMalla,
  {
    label: string;
    shortLabel: string;
    cardClass: string;
    badgeClass: string;
  }
> = {
  APROBADO: {
    label: 'Aprobada',
    shortLabel: 'Aprobada',
    cardClass: 'malla-node--aprobado',
    badgeClass: 'malla-badge--aprobado',
  },
  CONVALIDADO: {
    label: 'Convalidada',
    shortLabel: 'Convalidada',
    cardClass: 'malla-node--aprobado',
    badgeClass: 'malla-badge--aprobado',
  },
  EN_CURSO: {
    label: 'En curso',
    shortLabel: 'En curso',
    cardClass: 'malla-node--en-curso',
    badgeClass: 'malla-badge--en-curso',
  },
  HABILITADA: {
    label: 'Habilitada para cursar',
    shortLabel: 'Habilitada',
    cardClass: 'malla-node--habilitada',
    badgeClass: 'malla-badge--habilitada',
  },
  REPROBADO: {
    label: 'Reprobada',
    shortLabel: 'Reprobada',
    cardClass: 'malla-node--reprobado',
    badgeClass: 'malla-badge--reprobado',
  },
  BLOQUEADA: {
    label: 'Bloqueada',
    shortLabel: 'Bloqueada',
    cardClass: 'malla-node--bloqueada',
    badgeClass: 'malla-badge--bloqueada',
  },
};

function getApprovedSubjectIds(malla: MallaDinamicaResponse | null): number[] {
  if (!malla) return [];
  const ids = new Set<number>();
  for (const sem of malla.semestres) {
    for (const mat of sem.materias) {
      if (
        mat.asignatura_id !== null &&
        (mat.estado === 'APROBADO' || mat.estado === 'CONVALIDADO')
      ) {
        ids.add(mat.asignatura_id);
      }
    }
  }
  return Array.from(ids);
}

function getEstadoIcon(estado: EstadoMateriaMalla) {
  switch (estado) {
    case 'APROBADO':
    case 'CONVALIDADO':
      return <CheckCircle2 size={14} />;
    case 'EN_CURSO':
      return <Clock size={14} />;
    case 'HABILITADA':
      return <Unlock size={14} />;
    case 'REPROBADO':
      return <XCircle size={14} />;
    case 'BLOQUEADA':
    default:
      return <Lock size={14} />;
  }
}

interface PlanesLoadedState {
  carreraId: string;
  data: PlanEstudio[];
}

interface MallaLoadedState {
  key: string;
  data: MallaDinamicaResponse | null;
  error: string;
}

export function MallaDinamicaPage() {
  const { usuario } = useAuth();
  const toast = useToast();
  const permissions = getPermissions(usuario);
  const [searchParams] = useSearchParams();
  const initialPlanIdParam = searchParams.get('planId');
  const preferredPlanId =
    initialPlanIdParam && /^\d+$/.test(initialPlanIdParam)
      ? initialPlanIdParam
      : permissions.isEstudiante && usuario?.plan_estudio_id
        ? String(usuario.plan_estudio_id)
        : null;
  const pendingPlanIdRef = useRef<string | null>(preferredPlanId);

  const { estudiantes, loading: loadingEstudiantes } = useEstudiantesCatalog({
    enabled: permissions.canSelectStudentInMalla || permissions.isEstudiante,
    isEstudiante: permissions.isEstudiante,
    canAccessUsuarios: permissions.canAccessUsuarios,
    canSeeHistorial: permissions.canSeeHistorial,
    currentUser: usuario,
  });

  // Selectores en cascada
  const [carreras, setCarreras] = useState<Carrera[]>([]);
  const [allPlanes, setAllPlanes] = useState<PlanEstudio[]>([]);
  const [misPlanes, setMisPlanes] = useState<PlanEstudio[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [selectedCarreraId, setSelectedCarreraId] = useState('');
  const [planesLoaded, setPlanesLoaded] = useState<PlanesLoadedState | null>(
    null,
  );
  const [selectedPlanId, setSelectedPlanId] = useState('');
  // null = auto-seleccionar primer estudiante; '' = sin estudiante explícito
  const [selectedUsuarioId, setSelectedUsuarioId] = useState<string | null>(
    null,
  );
  const [studentSearch, setStudentSearch] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  // Datos de la malla real y simulada
  const [mallaLoaded, setMallaLoaded] = useState<MallaLoadedState | null>(null);
  const [simMalla, setSimMalla] = useState<MallaDinamicaResponse | null>(null);

  // Interactividad: selección, filtros y modal
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const [modalNode, setModalNode] = useState<MallaMateriaNodo | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [estadoFiltro, setEstadoFiltro] = useState<EstadoFiltroRapido>('TODOS');

  // Modo Simulador
  const [simulationMode, setSimulationMode] = useState(false);
  const [simulatedApprovedIds, setSimulatedApprovedIds] = useState<number[]>([]);
  const [simulating, setSimulating] = useState(false);
  const simReqCounterRef = useRef(0);

  const effectiveSimulationMode =
    permissions.canSimulateMalla && simulationMode;

  // 1) Cargar carreras y planes inicialmente:
  // - Para ESTUDIANTE: consulta exclusivamente /malla-dinamica/mis-planes (nunca el catálogo completo).
  // - Para otros roles: carga carreras y planes, autoseleccionando ?planId= o la primera carrera con planes.
  useEffect(() => {
    let mounted = true;

    if (permissions.isEstudiante) {
      mallaDinamicaService
        .getMisPlanes(usuario?.plan_estudio ?? null)
        .then((studentPlanes) => {
          if (!mounted) return;
          setMisPlanes(studentPlanes);
          const studentCarreras = extractCarrerasFromPlanes(studentPlanes);
          setCarreras(studentCarreras);

          if (studentPlanes.length > 0) {
            const preferredFromUrl = pendingPlanIdRef.current
              ? studentPlanes.find(
                  (p) => String(p.id) === pendingPlanIdRef.current,
                )
              : undefined;
            const preferredFromProfile = usuario?.plan_estudio_id
              ? studentPlanes.find((p) => p.id === usuario.plan_estudio_id)
              : undefined;
            const chosen =
              preferredFromUrl ?? preferredFromProfile ?? studentPlanes[0];
            const chosenCarreraId = String(
              chosen.carrera?.id ?? chosen.carrera_id,
            );
            setSelectedCarreraId(chosenCarreraId);
            setSelectedPlanId(String(chosen.id));
          } else {
            setSelectedCarreraId('');
            setSelectedPlanId('');
          }
          pendingPlanIdRef.current = null;
        })
        .finally(() => {
          if (mounted) setLoadingInit(false);
        });

      return () => {
        mounted = false;
      };
    }

    Promise.allSettled([
      carrerasService.getAll(),
      planesEstudioService.getAll(),
    ])
      .then(([carrerasRes, allPlanesRes]) => {
        if (!mounted) return;

        const carrerasData =
          carrerasRes.status === 'fulfilled' ? carrerasRes.value : [];
        const allPlanesData =
          allPlanesRes.status === 'fulfilled' ? allPlanesRes.value : [];

        setAllPlanes(allPlanesData);

        if (carrerasRes.status === 'rejected' && carrerasData.length === 0) {
          toast.error(
            getErrorMessage(
              carrerasRes.reason,
              'No se pudieron cargar las carreras.',
            ),
          );
          return;
        }

        setCarreras(carrerasData);

        if (pendingPlanIdRef.current) {
          const targetPlan = allPlanesData.find(
            (p) => String(p.id) === pendingPlanIdRef.current,
          );
          if (targetPlan) {
            const planesCarrera = allPlanesData.filter(
              (p) => p.carrera_id === targetPlan.carrera_id,
            );
            setSelectedCarreraId(String(targetPlan.carrera_id));
            if (planesCarrera.length > 0) {
              setPlanesLoaded({
                carreraId: String(targetPlan.carrera_id),
                data: planesCarrera,
              });
              setSelectedPlanId(String(targetPlan.id));
              pendingPlanIdRef.current = null;
            }
            return;
          }
          pendingPlanIdRef.current = null;
        }

        if (carrerasData.length > 0) {
          const firstWithPlan =
            carrerasData.find((c) =>
              allPlanesData.some((p) => p.carrera_id === c.id),
            ) ?? carrerasData[0];
          const planesFirst = allPlanesData.filter(
            (p) => p.carrera_id === firstWithPlan.id,
          );
          setSelectedCarreraId(String(firstWithPlan.id));
          if (planesFirst.length > 0) {
            setPlanesLoaded({
              carreraId: String(firstWithPlan.id),
              data: planesFirst,
            });
            const vigente =
              planesFirst.find((p) => p.vigente) ?? planesFirst[0];
            setSelectedPlanId(String(vigente.id));
          }
        }
      })
      .finally(() => {
        if (mounted) setLoadingInit(false);
      });

    return () => {
      mounted = false;
    };
  }, [
    permissions.isEstudiante,
    toast,
    usuario?.plan_estudio,
    usuario?.plan_estudio_id,
  ]);

  // 2) Cargar planes al cambiar carrera manualmente (solo para roles no-ESTUDIANTE)
  useEffect(() => {
    if (permissions.isEstudiante) return;
    if (!selectedCarreraId) return;
    if (planesLoaded?.carreraId === selectedCarreraId) return;

    let mounted = true;
    planesEstudioService
      .getAll(Number(selectedCarreraId))
      .then((data) => {
        if (!mounted) return;
        setPlanesLoaded({ carreraId: selectedCarreraId, data });
        const targetFromUrl = pendingPlanIdRef.current
          ? data.find((p) => String(p.id) === pendingPlanIdRef.current)
          : undefined;
        pendingPlanIdRef.current = null;
        const chosen = targetFromUrl ?? data.find((p) => p.vigente) ?? data[0];
        setSelectedPlanId(chosen ? String(chosen.id) : '');
      })
      .catch((err: unknown) => {
        if (mounted) {
          toast.error(
            getErrorMessage(
              err,
              'No se pudieron cargar los planes de la carrera.',
            ),
          );
          setPlanesLoaded({ carreraId: selectedCarreraId, data: [] });
          setSelectedPlanId('');
        }
      });

    return () => {
      mounted = false;
    };
  }, [permissions.isEstudiante, planesLoaded?.carreraId, selectedCarreraId, toast]);

  const planes = useMemo(() => {
    if (permissions.isEstudiante) {
      if (!selectedCarreraId) return misPlanes;
      return misPlanes.filter(
        (p) => String(p.carrera?.id ?? p.carrera_id) === selectedCarreraId,
      );
    }
    return planesLoaded?.carreraId === selectedCarreraId ? planesLoaded.data : [];
  }, [misPlanes, permissions.isEstudiante, planesLoaded, selectedCarreraId]);

  const loadingPlanes = permissions.isEstudiante
    ? loadingInit
    : Boolean(selectedCarreraId) && planesLoaded?.carreraId !== selectedCarreraId;

  const studentHasNoPlan =
    permissions.isEstudiante && !loadingInit && misPlanes.length === 0;
  const studentHasSinglePlan =
    permissions.isEstudiante && !loadingInit && misPlanes.length === 1;

  const planesById = useMemo(() => {
    const map = new Map<number, PlanEstudio>();
    allPlanes.forEach((p) => map.set(p.id, p));
    planes.forEach((p) => map.set(p.id, p));
    return map;
  }, [allPlanes, planes]);

  // Filtrar estudiantes estrictamente por la Carrera / Plan seleccionados
  const estudiantesDelPlan = useMemo(() => {
    if (!permissions.canSelectStudentInMalla) return [];
    if (!selectedPlanId && !selectedCarreraId) return estudiantes;
    return estudiantes.filter((est) =>
      studentMatchesPlanOrCarrera(
        est,
        selectedPlanId,
        selectedCarreraId,
        planesById,
      ),
    );
  }, [
    estudiantes,
    permissions.canSelectStudentInMalla,
    planesById,
    selectedCarreraId,
    selectedPlanId,
  ]);

  const estudiantesFiltrados = useMemo(() => {
    if (!studentSearch.trim()) return estudiantesDelPlan;
    return estudiantesDelPlan.filter((est) =>
      matchesSearchTokens(studentSearch, [
        est.nombre_completo,
        est.email,
        est.ci,
      ]),
    );
  }, [estudiantesDelPlan, studentSearch]);

  const effectiveUsuarioId = useMemo(() => {
    if (!permissions.canSelectStudentInMalla) return '';
    if (selectedUsuarioId === '') return '';
    if (
      selectedUsuarioId !== null &&
      estudiantesFiltrados.some((e) => String(e.id) === selectedUsuarioId)
    ) {
      return selectedUsuarioId;
    }
    return estudiantesFiltrados[0] ? String(estudiantesFiltrados[0].id) : '';
  }, [
    estudiantesFiltrados,
    permissions.canSelectStudentInMalla,
    selectedUsuarioId,
  ]);

  const mallaRequestKey = selectedPlanId
    ? `${selectedPlanId}|${
        permissions.isEstudiante
          ? 'self'
          : permissions.canSelectStudentInMalla
            ? effectiveUsuarioId
            : 'plan-only'
      }|${reloadToken}`
    : '';

  // 3) Cargar malla dinámica oficial
  useEffect(() => {
    if (!mallaRequestKey || !selectedPlanId) return;

    let mounted = true;
    const usuarioIdParam = permissions.canSelectStudentInMalla
      ? effectiveUsuarioId
        ? Number(effectiveUsuarioId)
        : undefined
      : undefined;

    mallaDinamicaService
      .getByPlan(Number(selectedPlanId), usuarioIdParam)
      .then((data) => {
        if (!mounted) return;
        setMallaLoaded({ key: mallaRequestKey, data, error: '' });
        setSimMalla(null);
        setSimulationMode(false);
        setSimulatedApprovedIds(getApprovedSubjectIds(data));
        setSelectedNodeId(null);
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        const msg = getErrorMessage(
          err,
          'No se pudo cargar la malla curricular dinámica.',
        );
        setMallaLoaded({ key: mallaRequestKey, data: null, error: msg });
        toast.error(msg);
      });

    return () => {
      mounted = false;
    };
  }, [
    effectiveUsuarioId,
    mallaRequestKey,
    permissions.canSelectStudentInMalla,
    selectedPlanId,
    toast,
  ]);

  const loadingMalla =
    Boolean(mallaRequestKey) && mallaLoaded?.key !== mallaRequestKey;
  const baseMalla =
    mallaLoaded?.key === mallaRequestKey ? mallaLoaded.data : null;
  const errorMsg =
    mallaLoaded?.key === mallaRequestKey ? mallaLoaded.error : '';

  // Malla visible actual (simulada o real)
  const activeMalla =
    effectiveSimulationMode && simMalla ? simMalla : baseMalla;

  const baseApprovedSet = useMemo(
    () => new Set(getApprovedSubjectIds(baseMalla)),
    [baseMalla],
  );
  const simulatedApprovedSet = useMemo(
    () => new Set(simulatedApprovedIds),
    [simulatedApprovedIds],
  );

  // Mapa rápido de todos los nodos visibles
  const allNodes = useMemo(
    () => (activeMalla ? activeMalla.semestres.flatMap((s) => s.materias) : []),
    [activeMalla],
  );

  const materiasHabilitadasList = useMemo(
    () =>
      allNodes
        .filter((n) => n.estado === 'HABILITADA')
        .sort(
          (a, b) =>
            a.numero_semestre - b.numero_semestre ||
            a.orden - b.orden ||
            a.codigo.localeCompare(b.codigo),
        ),
    [allNodes],
  );

  const creditosHabilitadas = useMemo(
    () => materiasHabilitadasList.reduce((acc, m) => acc + m.creditos, 0),
    [materiasHabilitadasList],
  );

  const selectedNode = useMemo(
    () =>
      selectedNodeId !== null
        ? allNodes.find((n) => n.plan_asignatura_id === selectedNodeId) ?? null
        : null,
    [allNodes, selectedNodeId],
  );

  // Sets de resaltado de relaciones (prerrequisitos directos y materias que desbloquea)
  const prereqHighlightIds = useMemo(() => {
    const ids = new Set<number>();
    if (!selectedNode) return ids;
    for (const p of selectedNode.prerrequisitos) {
      if (p.plan_asignatura_id) ids.add(p.plan_asignatura_id);
    }
    return ids;
  }, [selectedNode]);

  const unlocksHighlightIds = useMemo(() => {
    const ids = new Set<number>();
    if (!selectedNode) return ids;
    for (const d of selectedNode.desbloquea) {
      if (d.plan_asignatura_id) ids.add(d.plan_asignatura_id);
    }
    return ids;
  }, [selectedNode]);

  // Ejecutar llamada al simulador en backend
  const runSimulation = useCallback(
    async (nextApprovedIds: number[]) => {
      if (!selectedPlanId) return;
      const reqId = ++simReqCounterRef.current;
      setSimulating(true);
      try {
        const result = await mallaDinamicaService.simular({
          plan_estudio_id: Number(selectedPlanId),
          asignaturas_aprobadas_ids: nextApprovedIds,
        });
        if (reqId !== simReqCounterRef.current) return;
        setSimMalla(result);
      } catch (err: unknown) {
        if (reqId !== simReqCounterRef.current) return;
        toast.error(
          getErrorMessage(err, 'No se pudo calcular la simulación de malla.'),
        );
      } finally {
        if (reqId === simReqCounterRef.current) {
          setSimulating(false);
        }
      }
    },
    [selectedPlanId, toast],
  );

  const handleToggleSimulationMode = () => {
    if (!baseMalla || !permissions.canSimulateMalla) return;
    if (!effectiveSimulationMode) {
      const initialIds = getApprovedSubjectIds(baseMalla);
      setSimulatedApprovedIds(initialIds);
      setSimMalla(baseMalla);
      setSimulationMode(true);
      setSelectedNodeId(null);
      toast.info(
        'Haga clic en las materias para simular su aprobación y proyectar nuevas materias habilitadas.',
        'Modo Simulación activado',
      );
    } else {
      setSimulationMode(false);
      setSimMalla(null);
      setSimulatedApprovedIds(getApprovedSubjectIds(baseMalla));
    }
  };

  const handleResetSimulation = () => {
    if (!baseMalla) return;
    const initialIds = getApprovedSubjectIds(baseMalla);
    setSimulatedApprovedIds(initialIds);
    setSimMalla(baseMalla);
    toast.info('Se restableció la simulación al historial oficial.');
  };

  const handleCardClick = (node: MallaMateriaNodo) => {
    if (effectiveSimulationMode) {
      if (node.asignatura_id === null || node.es_slot_optativa) {
        toast.warning(
          'Los espacios reservados de optativa sin asignatura fija no se pueden simular.',
        );
        return;
      }
      const next = new Set(simulatedApprovedIds);
      if (next.has(node.asignatura_id)) {
        next.delete(node.asignatura_id);
      } else {
        next.add(node.asignatura_id);
      }
      const nextArray = Array.from(next);
      setSimulatedApprovedIds(nextArray);
      void runSimulation(nextArray);
      return;
    }

    setSelectedNodeId((prev) =>
      prev === node.plan_asignatura_id ? null : node.plan_asignatura_id,
    );
  };

  const selectedCarrera = useMemo(
    () => carreras.find((c) => String(c.id) === selectedCarreraId) ?? null,
    [carreras, selectedCarreraId],
  );
  const selectedPlan = useMemo(
    () => planes.find((p) => String(p.id) === selectedPlanId) ?? null,
    [planes, selectedPlanId],
  );

  // Delta de simulación frente al estado real
  const simulationDelta = useMemo(() => {
    if (!effectiveSimulationMode || !baseMalla || !simMalla) return null;
    return {
      creditosDiff:
        simMalla.resumen.creditos_aprobados -
        baseMalla.resumen.creditos_aprobados,
      habilitadasDiff:
        simMalla.resumen.materias_habilitadas -
        baseMalla.resumen.materias_habilitadas,
      cambiosCount:
        simulatedApprovedIds.filter((id) => !baseApprovedSet.has(id)).length +
        Array.from(baseApprovedSet).filter(
          (id) => !simulatedApprovedSet.has(id),
        ).length,
    };
  }, [
    effectiveSimulationMode,
    baseMalla,
    simMalla,
    simulatedApprovedIds,
    baseApprovedSet,
    simulatedApprovedSet,
  ]);

  // Filtro visual de tarjetas
  const matchesFilter = (node: MallaMateriaNodo): boolean => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      node.codigo.toLowerCase().includes(q) ||
      node.nombre.toLowerCase().includes(q);
    if (!matchesSearch) return false;
    if (estadoFiltro === 'TODOS') return true;
    if (estadoFiltro === 'APROBADO') {
      return node.estado === 'APROBADO' || node.estado === 'CONVALIDADO';
    }
    return node.estado === estadoFiltro;
  };

  const resumen = activeMalla?.resumen;
  const studentDisplay = permissions.canSelectStudentInMalla
    ? activeMalla?.estudiante ??
      estudiantes.find((e) => String(e.id) === effectiveUsuarioId) ??
      null
    : permissions.isEstudiante && usuario
      ? {
          id: usuario.id,
          nombre_completo: usuario.nombre_completo,
          ci: usuario.ci,
          email: usuario.email,
        }
      : null;

  const quickFilters: ReadonlyArray<{
    key: EstadoFiltroRapido;
    label: string;
    count?: number;
  }> = [
    { key: 'TODOS', label: 'Todas', count: resumen?.materias_totales },
    {
      key: 'HABILITADA',
      label: 'Solo Habilitadas para inscribir',
      count: resumen?.materias_habilitadas,
    },
    {
      key: 'APROBADO',
      label: 'Aprobadas',
      count: resumen?.materias_aprobadas,
    },
    {
      key: 'EN_CURSO',
      label: 'En curso',
      count: resumen?.materias_en_curso,
    },
    {
      key: 'BLOQUEADA',
      label: 'Bloqueadas',
      count: resumen?.materias_bloqueadas,
    },
  ];

  return (
    <div className="malla-page">
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Malla Curricular Dinámica</h1>
          <p className="page-header__subtitle">
            {permissions.isDocente
              ? 'Visualización interactiva del plan de estudio por semestre, cadena de prerrequisitos y simulador de escenarios.'
              : permissions.canSimulateMalla
                ? 'Visualización interactiva por semestre del avance curricular, cadena de prerrequisitos y simulador de materias habilitadas.'
                : 'Consulta interactiva por semestre del avance curricular, prerrequisitos y materias habilitadas.'}
          </p>
        </div>

        <div className="page-header__actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => setReloadToken((n) => n + 1)}
            disabled={loadingMalla || !selectedPlanId}
          >
            <RefreshCw size={16} />
            <span>Actualizar</span>
          </button>

          {permissions.canSimulateMalla && (
            <button
              type="button"
              className={`btn ${
                effectiveSimulationMode ? 'btn--primary' : 'btn--secondary'
              }`}
              onClick={handleToggleSimulationMode}
              disabled={!baseMalla || loadingMalla}
            >
              <FlaskConical size={16} />
              <span>
                {effectiveSimulationMode
                  ? 'Salir de Simulación'
                  : 'Modo Simulación'}
              </span>
            </button>
          )}
        </div>
      </div>

      {/* Selectores en cascada */}
      {!studentHasNoPlan && (
        <section className="card selector-panel" aria-label="Filtros de malla">
          {studentHasSinglePlan ||
          (permissions.isEstudiante && !loadingInit && carreras.length === 1) ? (
            <div className="form-group">
              <span className="form-label">Carrera asignada</span>
              <div className="malla-student-readonly">
                <GraduationCap size={16} />
                <span>
                  {selectedCarrera ? (
                    <>
                      <strong>{selectedCarrera.codigo}</strong> —{' '}
                      {selectedCarrera.nombre}
                    </>
                  ) : (
                    'Carrera asignada'
                  )}
                </span>
              </div>
            </div>
          ) : (
            <div className="form-group">
              <label htmlFor="malla-carrera" className="form-label">
                Carrera
              </label>
              <select
                id="malla-carrera"
                className="form-control"
                value={selectedCarreraId}
                onChange={(e) => {
                  const nextCarreraId = e.target.value;
                  setSelectedCarreraId(nextCarreraId);
                  setStudentSearch('');
                  if (permissions.isEstudiante) {
                    const nextPlans = misPlanes.filter(
                      (p) =>
                        String(p.carrera?.id ?? p.carrera_id) === nextCarreraId,
                    );
                    setSelectedPlanId(nextPlans[0] ? String(nextPlans[0].id) : '');
                  } else {
                    setSelectedPlanId('');
                    setSelectedUsuarioId(null);
                  }
                }}
                disabled={loadingInit || carreras.length === 0}
              >
                {carreras.length === 0 ? (
                  <option value="">Sin carreras disponibles</option>
                ) : (
                  carreras.map((c) => (
                    <option key={c.id} value={String(c.id)}>
                      {c.codigo} — {c.nombre}
                    </option>
                  ))
                )}
              </select>
            </div>
          )}

          {studentHasSinglePlan ? (
            <div className="form-group">
              <span className="form-label">Plan de Estudio asignado</span>
              <div className="malla-student-readonly">
                <FileSpreadsheet size={16} />
                <span>
                  {selectedPlan ? (
                    <>
                      <strong>{selectedPlan.nombre_plan}</strong> (
                      {selectedPlan.codigo_resolucion})
                    </>
                  ) : (
                    'Plan de estudio asignado'
                  )}
                </span>
              </div>
            </div>
          ) : (
            <div className="form-group">
              <label htmlFor="malla-plan" className="form-label">
                Plan de Estudio
              </label>
              <select
                id="malla-plan"
                className="form-control"
                value={selectedPlanId}
                onChange={(e) => {
                  setSelectedPlanId(e.target.value);
                  setStudentSearch('');
                  if (!permissions.isEstudiante) {
                    setSelectedUsuarioId(null);
                  }
                }}
                disabled={loadingPlanes || planes.length === 0}
              >
                {planes.length === 0 ? (
                  <option value="">
                    {loadingPlanes
                      ? 'Cargando planes...'
                      : 'Sin planes para esta carrera'}
                  </option>
                ) : (
                  planes.map((p) => (
                    <option key={p.id} value={String(p.id)}>
                      {p.nombre_plan} ({p.codigo_resolucion})
                      {p.vigente ? ' · Vigente' : ''}
                    </option>
                  ))
                )}
              </select>
            </div>
          )}

          {permissions.canSelectStudentInMalla ? (
            <div className="form-group">
              <div className="student-field-header">
                <label htmlFor="malla-estudiante" className="form-label">
                  Estudiante
                </label>
                <span className="student-count-pill">
                  {loadingEstudiantes
                    ? '...'
                    : studentSearch.trim()
                      ? `${estudiantesFiltrados.length} de ${estudiantesDelPlan.length} en este plan`
                      : `${estudiantesDelPlan.length} alumno${estudiantesDelPlan.length === 1 ? '' : 's'} en este plan`}
                </span>
              </div>
              <div className="student-selector-stack">
                <div className="search-input-wrap search-input-wrap--sm">
                  <Search size={14} className="search-input-wrap__icon" />
                  <input
                    type="text"
                    className="form-control form-control--sm"
                    placeholder="Buscar por nombre, correo (est_...) o CI..."
                    value={studentSearch}
                    onChange={(e) => {
                      setStudentSearch(e.target.value);
                      if (selectedUsuarioId === '') {
                        setSelectedUsuarioId(null);
                      }
                    }}
                    aria-label="Buscar estudiante del plan"
                  />
                </div>
                <select
                  id="malla-estudiante"
                  className="form-control"
                  value={effectiveUsuarioId}
                  onChange={(e) => setSelectedUsuarioId(e.target.value)}
                  disabled={loadingEstudiantes}
                >
                  <option value="">
                    {loadingEstudiantes
                      ? 'Cargando estudiantes...'
                      : 'Sin estudiante (estructura base del plan)'}
                  </option>
                  {estudiantesFiltrados.map((est) => (
                    <option key={est.id} value={String(est.id)}>
                      {formatStudentOptionLabel(est)}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : permissions.isEstudiante ? (
            <div className="form-group">
              <span className="form-label">Estudiante consultado</span>
              <div className="malla-student-readonly">
                <UserCheck size={16} />
                <span>
                  <strong>{usuario?.nombre_completo}</strong> · CI{' '}
                  {usuario?.ci ?? '—'}
                </span>
              </div>
            </div>
          ) : null}
        </section>
      )}

      {/* Banner de Modo Simulación */}
      {effectiveSimulationMode && (
        <div className="malla-sim-banner" role="status">
          <div className="malla-sim-banner__content">
            <div className="malla-sim-banner__icon">
              <FlaskConical size={20} />
            </div>
            <div>
              <div className="malla-sim-banner__title">
                Modo Simulación Activo — Simulación temporal (no altera el
                historial oficial)
              </div>
              <p className="malla-sim-banner__desc">
                Haga clic sobre cualquier materia para marcarla o desmarcarla
                como aprobada hipotéticamente y ver qué asignaturas se habilitan
                en tiempo real.
                {simulationDelta && simulationDelta.cambiosCount > 0 && (
                  <>
                    {' '}
                    <strong>
                      ({simulationDelta.cambiosCount} cambio
                      {simulationDelta.cambiosCount === 1 ? '' : 's'} ·{' '}
                      {simulationDelta.creditosDiff >= 0 ? '+' : ''}
                      {simulationDelta.creditosDiff} créditos proyectados)
                    </strong>
                  </>
                )}
              </p>
            </div>
          </div>

          <div className="malla-sim-banner__actions">
            {simulating && (
              <span className="malla-sim-banner__loading">Calculando...</span>
            )}
            <button
              type="button"
              className="btn btn--secondary btn--sm"
              onClick={handleResetSimulation}
              disabled={simulating}
            >
              <RotateCcw size={14} />
              <span>Restablecer simulación</span>
            </button>
          </div>
        </div>
      )}

      {errorMsg && (
        <div className="alert alert--error" style={{ marginBottom: 18 }}>
          <AlertTriangle size={18} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* KPIs superiores */}
      {activeMalla && resumen && (
        <section className="malla-kpis-section" aria-label="Indicadores de avance">
          <div className="malla-plan-banner">
            <div>
              <div className="plan-summary-bar__title">
                {selectedCarrera?.nombre ??
                  activeMalla.plan_estudio.carrera?.nombre ??
                  'Carrera'}{' '}
                — {selectedPlan?.nombre_plan ?? activeMalla.plan_estudio.nombre_plan}
              </div>
              <div className="plan-summary-bar__sub">
                Resolución:{' '}
                <strong>
                  {selectedPlan?.codigo_resolucion ??
                    activeMalla.plan_estudio.codigo_resolucion}
                </strong>
                {studentDisplay && (
                  <>
                    {' · '}Estudiante:{' '}
                    <strong>{studentDisplay.nombre_completo}</strong> (CI:{' '}
                    {studentDisplay.ci})
                  </>
                )}
                {permissions.isDocente && !studentDisplay && (
                  <> · Vista de plan de estudio (escenario genérico)</>
                )}
                {effectiveSimulationMode && (
                  <span className="badge badge--warning" style={{ marginLeft: 8 }}>
                    Proyección simulada
                  </span>
                )}
              </div>
            </div>

            <div className="malla-progress-box">
              <div className="malla-progress-box__top">
                <span>
                  {effectiveSimulationMode
                    ? 'Avance proyectado'
                    : 'Avance curricular'}
                </span>
                <strong>{resumen.porcentaje_avance.toFixed(1)}%</strong>
              </div>
              <div
                className="malla-progress-bar"
                role="progressbar"
                aria-valuenow={resumen.porcentaje_avance}
                aria-valuemin={0}
                aria-valuemax={100}
              >
                <div
                  className={`malla-progress-bar__fill ${
                    effectiveSimulationMode
                      ? 'malla-progress-bar__fill--sim'
                      : ''
                  }`}
                  style={{
                    width: `${Math.min(100, Math.max(0, resumen.porcentaje_avance))}%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="malla-kpi-grid">
            <div className="malla-kpi-card">
              <div className="malla-kpi-card__top">
                <span>
                  {effectiveSimulationMode
                    ? 'Créditos proyectados'
                    : 'Créditos aprobados'}
                </span>
                <Award size={16} />
              </div>
              <div className="malla-kpi-card__value">
                {resumen.creditos_aprobados}{' '}
                <small>/ {resumen.creditos_totales}</small>
              </div>
            </div>

            <div className="malla-kpi-card malla-kpi-card--success">
              <div className="malla-kpi-card__top">
                <span>Materias aprobadas</span>
                <BookCheck size={16} />
              </div>
              <div className="malla-kpi-card__value">
                {resumen.materias_aprobadas}{' '}
                <small>/ {resumen.materias_totales}</small>
              </div>
            </div>

            <div className="malla-kpi-card malla-kpi-card--warning">
              <div className="malla-kpi-card__top">
                <span>Habilitadas para cursar</span>
                <Unlock size={16} />
              </div>
              <div className="malla-kpi-card__value">
                {resumen.materias_habilitadas}
              </div>
            </div>

            <div className="malla-kpi-card malla-kpi-card--info">
              <div className="malla-kpi-card__top">
                <span>En curso</span>
                <Clock size={16} />
              </div>
              <div className="malla-kpi-card__value">
                {resumen.materias_en_curso}
              </div>
            </div>

            <div className="malla-kpi-card malla-kpi-card--neutral">
              <div className="malla-kpi-card__top">
                <span>Bloqueadas</span>
                <Lock size={16} />
              </div>
              <div className="malla-kpi-card__value">
                {resumen.materias_bloqueadas}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Barra de filtros rápidos por estado + resumen de Habilitadas para el próximo semestre */}
      {activeMalla && (
        <section
          className="card malla-quick-filters-card"
          aria-label="Filtros rápidos y materias habilitadas"
        >
          <div className="malla-quick-filters-row">
            <div className="malla-quick-filters__pills" role="group" aria-label="Filtrar malla por estado">
              <span className="malla-quick-filters__label">
                <Filter size={14} />
                <span>Filtro rápido:</span>
              </span>
              {quickFilters.map((f) => {
                const active = estadoFiltro === f.key;
                return (
                  <button
                    key={f.key}
                    type="button"
                    className={`malla-filter-pill ${
                      active ? 'malla-filter-pill--active' : ''
                    } ${
                      f.key === 'HABILITADA' ? 'malla-filter-pill--highlight' : ''
                    }`}
                    onClick={() => setEstadoFiltro(f.key)}
                    aria-pressed={active}
                  >
                    <span>{f.label}</span>
                    {f.count !== undefined && (
                      <span className="malla-filter-pill__count">{f.count}</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="search-input-wrap" style={{ minWidth: 210 }}>
              <Search size={15} className="search-input-wrap__icon" />
              <input
                type="text"
                className="form-control"
                placeholder="Buscar código o materia..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {/* Resumen compacto de materias habilitadas para el próximo semestre */}
          <div className="malla-habilitadas-summary">
            <div className="malla-habilitadas-summary__header">
              <div className="malla-habilitadas-summary__title">
                <Unlock size={15} />
                <span>
                  Materias Habilitadas para el próximo semestre (
                  {materiasHabilitadasList.length} · {creditosHabilitadas} créd.)
                </span>
              </div>
              {estadoFiltro !== 'HABILITADA' &&
                materiasHabilitadasList.length > 0 && (
                  <button
                    type="button"
                    className="btn btn--secondary btn--sm"
                    onClick={() => setEstadoFiltro('HABILITADA')}
                  >
                    Enfocar solo habilitadas
                  </button>
                )}
            </div>

            {materiasHabilitadasList.length === 0 ? (
              <p className="malla-habilitadas-summary__empty">
                No hay materias habilitadas pendientes con la configuración
                actual.
              </p>
            ) : (
              <div className="malla-habilitadas-chips">
                {materiasHabilitadasList.map((mat) => (
                  <button
                    key={mat.plan_asignatura_id}
                    type="button"
                    className={`malla-hab-chip ${
                      !effectiveSimulationMode &&
                      selectedNodeId === mat.plan_asignatura_id
                        ? 'malla-hab-chip--active'
                        : ''
                    }`}
                    onClick={() => handleCardClick(mat)}
                    title={
                      effectiveSimulationMode
                        ? `Simular aprobación de ${mat.nombre}`
                        : `Ver detalle de ${mat.nombre}`
                    }
                  >
                    <span className="malla-hab-chip__sem">
                      S{mat.numero_semestre}
                    </span>
                    <span className="malla-hab-chip__code">{mat.codigo}</span>
                    <span>{mat.nombre}</span>
                    <span className="malla-hab-chip__cr">{mat.creditos} cr.</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="malla-legend malla-legend--compact" aria-label="Leyenda de estados">
            <span className="malla-legend__item">
              <span className="malla-legend__dot malla-legend__dot--aprobado" />
              Aprobada / Convalidada
            </span>
            <span className="malla-legend__item">
              <span className="malla-legend__dot malla-legend__dot--en-curso" />
              En curso
            </span>
            <span className="malla-legend__item">
              <span className="malla-legend__dot malla-legend__dot--habilitada" />
              Habilitada
            </span>
            <span className="malla-legend__item">
              <span className="malla-legend__dot malla-legend__dot--reprobado" />
              Reprobada
            </span>
            <span className="malla-legend__item">
              <span className="malla-legend__dot malla-legend__dot--bloqueada" />
              Bloqueada
            </span>
            {!effectiveSimulationMode && (
              <>
                <span className="malla-legend__divider" />
                <span className="malla-legend__item">
                  <span className="malla-legend__dot malla-legend__dot--prereq" />
                  Prerrequisito directo
                </span>
                <span className="malla-legend__item">
                  <span className="malla-legend__dot malla-legend__dot--unlocks" />
                  Desbloquea
                </span>
              </>
            )}
          </div>
        </section>
      )}

      {/* Panel contextual de materia seleccionada (modo consulta) */}
      {!effectiveSimulationMode && selectedNode && (
        <section
          className="card malla-detail-panel"
          aria-label="Detalle de asignatura seleccionada"
        >
          <div className="malla-detail-panel__header">
            <div className="malla-detail-panel__title-wrap">
              <span className="code-chip">{selectedNode.codigo}</span>
              <h2 className="malla-detail-panel__title">{selectedNode.nombre}</h2>
              <span
                className={`malla-badge ${ESTADO_META[selectedNode.estado].badgeClass}`}
              >
                {getEstadoIcon(selectedNode.estado)}
                <span>{ESTADO_META[selectedNode.estado].label}</span>
              </span>
            </div>

            <div className="malla-detail-panel__actions">
              <button
                type="button"
                className="btn btn--secondary btn--sm"
                onClick={() => setModalNode(selectedNode)}
              >
                <Info size={14} />
                <span>Ver ficha completa</span>
              </button>
              <button
                type="button"
                className="btn-icon"
                onClick={() => setSelectedNodeId(null)}
                aria-label="Cerrar panel de detalle"
              >
                <X size={16} />
              </button>
            </div>
          </div>

          <div className="malla-detail-panel__body">
            <div className="malla-detail-meta">
              <div>
                <span className="malla-detail-meta__label">Semestre</span>
                <strong>Semestre {selectedNode.numero_semestre}</strong>
              </div>
              <div>
                <span className="malla-detail-meta__label">Créditos</span>
                <strong>{selectedNode.creditos} créd.</strong>
              </div>
              <div>
                <span className="malla-detail-meta__label">Tipo</span>
                <strong>{selectedNode.tipo}</strong>
              </div>
              {selectedNode.creditos_minimos_requeridos !== null && (
                <div>
                  <span className="malla-detail-meta__label">
                    Créditos mínimos exigidos
                  </span>
                  <strong>{selectedNode.creditos_minimos_requeridos} créd.</strong>
                </div>
              )}
              {selectedNode.historial && (
                <>
                  <div>
                    <span className="malla-detail-meta__label">Período</span>
                    <strong>{selectedNode.historial.periodo ?? '—'}</strong>
                  </div>
                  <div>
                    <span className="malla-detail-meta__label">Nota</span>
                    <strong>
                      {selectedNode.historial.nota !== null
                        ? selectedNode.historial.nota
                        : 'Pendiente'}
                    </strong>
                  </div>
                </>
              )}
            </div>

            <div className="malla-detail-relations">
              <div className="malla-detail-rel-box">
                <div className="malla-detail-rel-box__title">
                  <GitBranch size={14} />
                  <span>
                    Prerrequisitos directos ({selectedNode.prerrequisitos.length})
                  </span>
                </div>
                {selectedNode.prerrequisitos.length === 0 ? (
                  <p className="malla-detail-rel-box__empty">
                    Sin correlativas directas exigidas.
                  </p>
                ) : (
                  <div className="malla-rel-chips">
                    {selectedNode.prerrequisitos.map((req) => (
                      <button
                        key={`${req.plan_asignatura_id}-${req.codigo}`}
                        type="button"
                        className={`malla-rel-chip malla-rel-chip--prereq ${
                          req.cumplido ? 'malla-rel-chip--ok' : ''
                        }`}
                        onClick={() => {
                          if (req.plan_asignatura_id) {
                            setSelectedNodeId(req.plan_asignatura_id);
                          }
                        }}
                      >
                        <span className="malla-rel-chip__code">{req.codigo}</span>
                        <span>{req.nombre}</span>
                        {req.cumplido !== undefined && (
                          <span className="malla-rel-chip__state">
                            {req.cumplido ? '✓' : 'Pend.'}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="malla-detail-rel-box">
                <div className="malla-detail-rel-box__title">
                  <ArrowRight size={14} />
                  <span>
                    Materias que desbloquea ({selectedNode.desbloquea.length})
                  </span>
                </div>
                {selectedNode.desbloquea.length === 0 ? (
                  <p className="malla-detail-rel-box__empty">
                    Ninguna otra materia depende directamente de esta.
                  </p>
                ) : (
                  <div className="malla-rel-chips">
                    {selectedNode.desbloquea.map((dep) => (
                      <button
                        key={`${dep.plan_asignatura_id}-${dep.codigo}`}
                        type="button"
                        className="malla-rel-chip malla-rel-chip--unlocks"
                        onClick={() => {
                          if (dep.plan_asignatura_id) {
                            setSelectedNodeId(dep.plan_asignatura_id);
                          }
                        }}
                      >
                        <span className="malla-rel-chip__code">{dep.codigo}</span>
                        <span>{dep.nombre}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {selectedNode.motivos_bloqueo.length > 0 && (
              <div className="alert alert--warning">
                <AlertTriangle size={17} />
                <div>
                  <strong>Motivos de bloqueo:</strong>
                  <ul className="malla-block-reasons">
                    {selectedNode.motivos_bloqueo.map((motivo, idx) => (
                      <li key={idx}>{motivo}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Malla gráfica horizontal por semestres */}
      {loadingInit || loadingMalla ? (
        <div className="card">
          <div className="state-box">
            <div className="spinner" />
            <div className="state-box__title">
              Cargando malla curricular dinámica...
            </div>
            <p className="state-box__desc">
              Evaluando estructura semestral, correlativas, créditos mínimos e
              historial académico.
            </p>
          </div>
        </div>
      ) : studentHasNoPlan ? (
        <div className="card">
          <div className="state-box">
            <div className="state-box__icon">
              <AlertTriangle size={24} />
            </div>
            <div className="state-box__title">
              Sin carrera o plan de estudio asignado
            </div>
            <p className="state-box__desc">{ESTUDIANTE_SIN_PLAN_MSG}</p>
          </div>
        </div>
      ) : !activeMalla || activeMalla.semestres.length === 0 ? (
        <div className="card">
          <div className="state-box">
            <div className="state-box__icon">
              <BookOpen size={24} />
            </div>
            <div className="state-box__title">
              Sin materias para mostrar en este plan
            </div>
            <p className="state-box__desc">
              Seleccione una carrera y un plan de estudio con estructura
              semestral cargada para visualizar la malla dinámica.
            </p>
          </div>
        </div>
      ) : (
        <section
          className="malla-board-wrap"
          aria-label="Malla curricular por semestres"
        >
          <div className="malla-board">
            {activeMalla.semestres.map((sem) => (
              <div key={sem.numero_semestre} className="malla-column">
                <header className="malla-column__header">
                  <div>
                    <h3 className="malla-column__title">
                      Semestre {sem.numero_semestre}
                    </h3>
                    <div className="malla-column__meta">
                      {sem.materias.length} materia
                      {sem.materias.length === 1 ? '' : 's'} ·{' '}
                      {sem.total_creditos} créd.
                    </div>
                  </div>
                </header>

                <div className="malla-column__cards">
                  {sem.materias.map((node) => {
                    const meta = ESTADO_META[node.estado];
                    const isSelected =
                      !effectiveSimulationMode &&
                      selectedNodeId === node.plan_asignatura_id;
                    const isPrereq =
                      !effectiveSimulationMode &&
                      prereqHighlightIds.has(node.plan_asignatura_id);
                    const isUnlockedBySelected =
                      !effectiveSimulationMode &&
                      unlocksHighlightIds.has(node.plan_asignatura_id);
                    const hasSelection =
                      !effectiveSimulationMode && selectedNode !== null;
                    const isDimmedBySelection =
                      hasSelection &&
                      !isSelected &&
                      !isPrereq &&
                      !isUnlockedBySelected;
                    const isDimmedByFilter = !matchesFilter(node);

                    const isToggledInSim =
                      effectiveSimulationMode &&
                      node.asignatura_id !== null &&
                      simulatedApprovedSet.has(node.asignatura_id) !==
                        baseApprovedSet.has(node.asignatura_id);

                    const cardClasses = [
                      'malla-node',
                      meta.cardClass,
                      node.es_slot_optativa ? 'malla-node--slot' : '',
                      isSelected ? 'malla-node--selected' : '',
                      isPrereq ? 'malla-node--prereq' : '',
                      isUnlockedBySelected ? 'malla-node--unlocks' : '',
                      isDimmedBySelection || isDimmedByFilter
                        ? 'malla-node--dimmed'
                        : '',
                      effectiveSimulationMode && !node.es_slot_optativa
                        ? 'malla-node--sim-clickable'
                        : '',
                    ]
                      .filter(Boolean)
                      .join(' ');

                    return (
                      <article
                        key={node.plan_asignatura_id}
                        className={cardClasses}
                        onClick={() => handleCardClick(node)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleCardClick(node);
                          }
                        }}
                        aria-pressed={isSelected}
                      >
                        <div className="malla-node__top">
                          <span className="code-chip">{node.codigo}</span>
                          <div className="malla-node__top-right">
                            <span className="malla-node__credits">
                              {node.creditos} cr.
                            </span>
                            {effectiveSimulationMode && (
                              <button
                                type="button"
                                className="malla-node__info-btn"
                                title="Ver detalle de la materia"
                                aria-label={`Ver detalle de ${node.nombre}`}
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setModalNode(node);
                                }}
                              >
                                <Info size={13} />
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="malla-node__name">{node.nombre}</div>

                        <div className="malla-node__footer">
                          <span className={`malla-badge ${meta.badgeClass}`}>
                            {getEstadoIcon(node.estado)}
                            <span>{meta.shortLabel}</span>
                          </span>

                          {node.historial?.nota !== null &&
                            node.historial?.nota !== undefined &&
                            !effectiveSimulationMode && (
                              <span className="malla-node__grade">
                                Nota: {node.historial.nota}
                              </span>
                            )}
                        </div>

                        {(isPrereq ||
                          isUnlockedBySelected ||
                          isToggledInSim ||
                          node.creditos_minimos_requeridos !== null) && (
                          <div className="malla-node__tags">
                            {isPrereq && (
                              <span className="malla-tag malla-tag--prereq">
                                Prerrequisito
                              </span>
                            )}
                            {isUnlockedBySelected && (
                              <span className="malla-tag malla-tag--unlocks">
                                Desbloquea
                              </span>
                            )}
                            {isToggledInSim && (
                              <span className="malla-tag malla-tag--sim">
                                <Sparkles size={11} />
                                {node.asignatura_id !== null &&
                                simulatedApprovedSet.has(node.asignatura_id)
                                  ? 'Aprobada (sim.)'
                                  : 'Desmarcada (sim.)'}
                              </span>
                            )}
                            {node.creditos_minimos_requeridos !== null && (
                              <span className="malla-tag malla-tag--cred">
                                Mín. {node.creditos_minimos_requeridos} cr.
                              </span>
                            )}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Modal de detalle completo */}
      <Modal
        isOpen={Boolean(modalNode)}
        title={modalNode ? `${modalNode.codigo} — ${modalNode.nombre}` : ''}
        subtitle={
          modalNode
            ? `Semestre ${modalNode.numero_semestre} · ${modalNode.tipo} · ${modalNode.creditos} créditos`
            : undefined
        }
        onClose={() => setModalNode(null)}
        size="md"
        footer={
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setModalNode(null)}
          >
            Cerrar
          </button>
        }
      >
        {modalNode && (
          <div className="malla-modal-detail">
            <div className="malla-modal-detail__row">
              <span>Estado actual:</span>
              <span
                className={`malla-badge ${ESTADO_META[modalNode.estado].badgeClass}`}
              >
                {getEstadoIcon(modalNode.estado)}
                <span>{ESTADO_META[modalNode.estado].label}</span>
              </span>
            </div>

            <div className="malla-modal-detail__grid">
              <div className="malla-modal-stat">
                <span>Créditos</span>
                <strong>{modalNode.creditos}</strong>
              </div>
              <div className="malla-modal-stat">
                <span>Semestre</span>
                <strong>{modalNode.numero_semestre}°</strong>
              </div>
              <div className="malla-modal-stat">
                <span>Período</span>
                <strong>{modalNode.historial?.periodo ?? '—'}</strong>
              </div>
              <div className="malla-modal-stat">
                <span>Calificación</span>
                <strong>
                  {modalNode.historial?.nota !== null &&
                  modalNode.historial?.nota !== undefined
                    ? modalNode.historial.nota
                    : '—'}
                </strong>
              </div>
            </div>

            {modalNode.creditos_minimos_requeridos !== null && (
              <div className="alert alert--info">
                <Info size={16} />
                <span>
                  Exige un mínimo de{' '}
                  <strong>{modalNode.creditos_minimos_requeridos} créditos</strong>{' '}
                  aprobados para habilitarse.
                </span>
              </div>
            )}

            <div>
              <h4 className="malla-modal-detail__heading">
                Prerrequisitos directos ({modalNode.prerrequisitos.length})
              </h4>
              {modalNode.prerrequisitos.length === 0 ? (
                <p className="form-hint">
                  Esta materia no requiere correlativas previas.
                </p>
              ) : (
                <ul className="malla-modal-list">
                  {modalNode.prerrequisitos.map((p) => (
                    <li key={`${p.plan_asignatura_id}-${p.codigo}`}>
                      <span className="code-chip">{p.codigo}</span>
                      <span>{p.nombre}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h4 className="malla-modal-detail__heading">
                Materias que desbloquea ({modalNode.desbloquea.length})
              </h4>
              {modalNode.desbloquea.length === 0 ? (
                <p className="form-hint">
                  Ninguna asignatura depende directamente de esta materia.
                </p>
              ) : (
                <ul className="malla-modal-list">
                  {modalNode.desbloquea.map((d) => (
                    <li key={`${d.plan_asignatura_id}-${d.codigo}`}>
                      <span className="code-chip">{d.codigo}</span>
                      <span>{d.nombre}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {modalNode.motivos_bloqueo.length > 0 && (
              <div className="alert alert--warning">
                <AlertTriangle size={17} />
                <div>
                  <strong>Motivos de bloqueo:</strong>
                  <ul className="malla-block-reasons">
                    {modalNode.motivos_bloqueo.map((m, idx) => (
                      <li key={idx}>{m}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
