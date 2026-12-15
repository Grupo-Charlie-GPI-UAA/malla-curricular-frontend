import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Save,
  Search,
  Sparkles,
} from 'lucide-react';
import { useToast } from '../../context/toastContextStore';
import { getErrorMessage } from '../../services/api';
import {
  historialAcademicoService,
  planAsignaturasService,
  type EstadoHistorial,
  type HistorialAcademico,
} from '../../services/endpoints';
import type { Carrera, PlanAsignatura, PlanEstudio } from '../../types/models';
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
} from '../../utils/periodo';
import {
  formatStudentOptionLabel,
  matchesSearchTokens,
  studentMatchesPlanOrCarrera,
} from '../../utils/studentSearch';

export interface EstudianteBasico {
  id: number;
  nombre_completo: string;
  ci: string;
  email?: string | null;
  plan_estudio_id?: number | null;
  plan_estudio?: PlanEstudio | null;
}

interface CargaRapidaSemestreProps {
  estudiantes: EstudianteBasico[];
  carreras: Carrera[];
  planes: PlanEstudio[];
  registros: HistorialAcademico[];
  onRefreshHistorial: () => Promise<void>;
}

interface RowDraft {
  estado: EstadoHistorial;
  nota: string;
  anio: number;
  ciclo: CicloAcademico;
  dirty: boolean;
}

interface BatchSummary {
  semestre: number;
  guardadas: number;
  rechazadas: { materia: string; motivo: string }[];
}

const ESTADOS_HISTORIAL: EstadoHistorial[] = [
  'APROBADO',
  'EN_CURSO',
  'REPROBADO',
  'CONVALIDADO',
];

const ESTADO_LABELS: Record<EstadoHistorial, string> = {
  APROBADO: 'Aprobado',
  EN_CURSO: 'En curso',
  REPROBADO: 'Reprobado',
  CONVALIDADO: 'Convalidado',
};

const ESTADO_BADGE_CLASS: Record<EstadoHistorial, string> = {
  APROBADO: 'malla-badge--aprobado',
  CONVALIDADO: 'malla-badge--aprobado',
  EN_CURSO: 'malla-badge--en-curso',
  REPROBADO: 'malla-badge--reprobado',
};

function formatPlanLabel(
  plan: PlanEstudio,
  carrerasMap: Map<number, Carrera>,
): string {
  const carreraNombre =
    plan.carrera?.nombre ?? carrerasMap.get(plan.carrera_id)?.nombre;
  return carreraNombre
    ? `${carreraNombre} — ${plan.nombre_plan}`
    : plan.nombre_plan;
}

interface PlanItemsLoaded {
  planId: string;
  items: PlanAsignatura[];
}

export function CargaRapidaSemestre({
  estudiantes,
  carreras,
  planes,
  registros,
  onRefreshHistorial,
}: CargaRapidaSemestreProps) {
  const toast = useToast();
  const initialDefaultPeriodo = useMemo(() => getDefaultPeriodoParts(), []);

  // null = auto-derivar; 'ALL' en carrera permite buscar entre los ~484 alumnos
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(
    null,
  );
  const [selectedCarreraId, setSelectedCarreraId] = useState<string | null>(
    null,
  );
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [studentSearch, setStudentSearch] = useState('');
  const [defaultAnio, setDefaultAnio] = useState<number>(
    initialDefaultPeriodo.anio,
  );
  const [defaultCiclo, setDefaultCiclo] = useState<CicloAcademico>(
    initialDefaultPeriodo.ciclo,
  );

  const [planItemsLoaded, setPlanItemsLoaded] =
    useState<PlanItemsLoaded | null>(null);
  const [drafts, setDrafts] = useState<Record<string, RowDraft>>({});
  const [rowStatus, setRowStatus] = useState<
    Record<string, { type: 'ok' | 'err'; message: string }>
  >({});
  const [savingRowKey, setSavingRowKey] = useState<string | null>(null);
  const [savingSemestre, setSavingSemestre] = useState<number | null>(null);
  const [collapsedSemestres, setCollapsedSemestres] = useState<
    Record<number, boolean>
  >({});
  const [batchSummary, setBatchSummary] = useState<BatchSummary | null>(null);

  const carrerasMap = useMemo(() => {
    const map = new Map<number, Carrera>();
    carreras.forEach((c) => map.set(c.id, c));
    return map;
  }, [carreras]);

  const planesById = useMemo(() => {
    const map = new Map<number, PlanEstudio>();
    planes.forEach((p) => map.set(p.id, p));
    return map;
  }, [planes]);

  // 1) Carrera y Plan seleccionados (o primera carrera con plan por defecto)
  const effectiveCarreraId = useMemo(() => {
    if (selectedCarreraId !== null) return selectedCarreraId;
    if (selectedStudentId) {
      const st = estudiantes.find((e) => String(e.id) === selectedStudentId);
      const stPlan = st?.plan_estudio_id
        ? planesById.get(st.plan_estudio_id)
        : null;
      if (stPlan) return String(stPlan.carrera_id);
    }
    const firstWithPlan =
      carreras.find((c) => planes.some((p) => p.carrera_id === c.id)) ??
      carreras[0];
    return firstWithPlan ? String(firstWithPlan.id) : '';
  }, [carreras, estudiantes, planes, planesById, selectedCarreraId, selectedStudentId]);

  const planesDeCarrera = useMemo(() => {
    if (!effectiveCarreraId || effectiveCarreraId === 'ALL') return planes;
    return planes.filter((p) => String(p.carrera_id) === effectiveCarreraId);
  }, [planes, effectiveCarreraId]);

  const effectivePlanId = useMemo(() => {
    if (effectiveCarreraId === 'ALL') {
      if (selectedPlanId && planesById.has(Number(selectedPlanId))) {
        return selectedPlanId;
      }
      if (selectedStudentId) {
        const st = estudiantes.find((e) => String(e.id) === selectedStudentId);
        if (st?.plan_estudio_id) return String(st.plan_estudio_id);
      }
      const firstEstPlan = estudiantes.find((e) => e.plan_estudio_id != null)
        ?.plan_estudio_id;
      return firstEstPlan
        ? String(firstEstPlan)
        : planes[0]
          ? String(planes[0].id)
          : '';
    }
    if (
      selectedPlanId !== null &&
      planesDeCarrera.some((p) => String(p.id) === selectedPlanId)
    ) {
      return selectedPlanId;
    }
    const vigente =
      planesDeCarrera.find((p) => p.vigente) ?? planesDeCarrera[0];
    return vigente ? String(vigente.id) : '';
  }, [
    effectiveCarreraId,
    estudiantes,
    planes,
    planesById,
    planesDeCarrera,
    selectedPlanId,
    selectedStudentId,
  ]);

  // 2) Estudiantes filtrados por la Carrera/Plan elegidos + buscador rápido
  const estudiantesDelPlan = useMemo(() => {
    if (!effectiveCarreraId || effectiveCarreraId === 'ALL') {
      return estudiantes;
    }
    return estudiantes.filter((est) =>
      studentMatchesPlanOrCarrera(
        est,
        effectivePlanId,
        effectiveCarreraId,
        planesById,
      ),
    );
  }, [effectiveCarreraId, effectivePlanId, estudiantes, planesById]);

  const { estudiantesFiltrados, isGlobalSearchFallback } = useMemo(() => {
    const q = studentSearch.trim();
    if (!q) {
      return {
        estudiantesFiltrados: estudiantesDelPlan,
        isGlobalSearchFallback: false,
      };
    }

    const scopedMatches = estudiantesDelPlan.filter((est) =>
      matchesSearchTokens(q, [est.nombre_completo, est.email, est.ci]),
    );
    if (scopedMatches.length > 0 || effectiveCarreraId === 'ALL') {
      return {
        estudiantesFiltrados: scopedMatches,
        isGlobalSearchFallback: false,
      };
    }

    const globalMatches = estudiantes.filter((est) =>
      matchesSearchTokens(q, [est.nombre_completo, est.email, est.ci]),
    );
    return {
      estudiantesFiltrados: globalMatches,
      isGlobalSearchFallback: globalMatches.length > 0,
    };
  }, [effectiveCarreraId, estudiantes, estudiantesDelPlan, studentSearch]);

  const effectiveStudentId = useMemo(() => {
    if (
      selectedStudentId !== null &&
      estudiantesFiltrados.some((e) => String(e.id) === selectedStudentId)
    ) {
      return selectedStudentId;
    }
    return estudiantesFiltrados[0] ? String(estudiantesFiltrados[0].id) : '';
  }, [estudiantesFiltrados, selectedStudentId]);

  const currentStudent = useMemo(
    () => estudiantes.find((e) => String(e.id) === effectiveStudentId) ?? null,
    [estudiantes, effectiveStudentId],
  );

  // Plan asignado del estudiante seleccionado (para mostrar aviso y sincronizar)
  const studentAssignedPlan = useMemo(() => {
    if (!currentStudent?.plan_estudio_id) return null;
    return planesById.get(currentStudent.plan_estudio_id) ?? null;
  }, [currentStudent, planesById]);

  const activePlanIdForLoad = useMemo(() => {
    if (
      (effectiveCarreraId === 'ALL' || isGlobalSearchFallback) &&
      studentAssignedPlan
    ) {
      return String(studentAssignedPlan.id);
    }
    return effectivePlanId;
  }, [effectiveCarreraId, effectivePlanId, isGlobalSearchFallback, studentAssignedPlan]);

  // Cargar materias del plan con planAsignaturasService.getByPlan
  useEffect(() => {
    if (!activePlanIdForLoad) return;
    let mounted = true;
    planAsignaturasService
      .getByPlan(Number(activePlanIdForLoad))
      .then((items) => {
        if (!mounted) return;
        setPlanItemsLoaded({ planId: activePlanIdForLoad, items });
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        toast.error(
          getErrorMessage(err, 'No se pudieron cargar las materias del plan.'),
        );
        setPlanItemsLoaded({ planId: activePlanIdForLoad, items: [] });
      });

    return () => {
      mounted = false;
    };
  }, [activePlanIdForLoad, toast]);

  const planItems = useMemo(
    () =>
      planItemsLoaded?.planId === activePlanIdForLoad
        ? planItemsLoaded.items
        : [],
    [planItemsLoaded, activePlanIdForLoad],
  );
  const loadingPlanItems =
    Boolean(activePlanIdForLoad) &&
    planItemsLoaded?.planId !== activePlanIdForLoad;

  // Historial existente del estudiante seleccionado
  const studentRegistros = useMemo(() => {
    if (!effectiveStudentId) return [];
    const uid = Number(effectiveStudentId);
    return registros.filter((r) => r.usuario_id === uid);
  }, [registros, effectiveStudentId]);

  // Índice rápido por asignatura_id -> último registro (priorizando aprobado/convalidado)
  const latestByAsignatura = useMemo(() => {
    const map = new Map<number, HistorialAcademico>();
    for (const reg of studentRegistros) {
      const current = map.get(reg.asignatura_id);
      if (!current) {
        map.set(reg.asignatura_id, reg);
        continue;
      }
      const isNewApproved =
        reg.estado === 'APROBADO' || reg.estado === 'CONVALIDADO';
      const isCurApproved =
        current.estado === 'APROBADO' || current.estado === 'CONVALIDADO';
      if (isNewApproved && !isCurApproved) {
        map.set(reg.asignatura_id, reg);
      } else if (isNewApproved === isCurApproved) {
        if (
          reg.periodo > current.periodo ||
          (reg.periodo === current.periodo && reg.id > current.id)
        ) {
          map.set(reg.asignatura_id, reg);
        }
      }
    }
    return map;
  }, [studentRegistros]);

  const semestresAgrupados = useMemo(() => {
    const grouped = new Map<number, PlanAsignatura[]>();
    for (const item of planItems) {
      const list = grouped.get(item.numero_semestre) ?? [];
      list.push(item);
      grouped.set(item.numero_semestre, list);
    }
    return Array.from(grouped.entries())
      .sort(([a], [b]) => a - b)
      .map(([semestre, materias]) => ({
        semestre,
        materias: [...materias].sort(
          (a, b) => a.orden - b.orden || a.id - b.id,
        ),
      }));
  }, [planItems]);

  const getRowKey = (planAsigId: number) =>
    `${effectiveStudentId}|${activePlanIdForLoad}|${planAsigId}`;

  const getRowDraft = (item: PlanAsignatura): RowDraft => {
    const key = getRowKey(item.id);
    if (drafts[key]) return drafts[key];
    const existing = item.asignatura_id
      ? latestByAsignatura.get(item.asignatura_id)
      : undefined;
    const parsed = existing
      ? parsePeriodo(existing.periodo)
      : { anio: defaultAnio, ciclo: defaultCiclo };
    return {
      estado: existing?.estado ?? 'APROBADO',
      nota:
        existing?.estado === 'EN_CURSO'
          ? ''
          : existing?.nota !== null && existing?.nota !== undefined
            ? String(existing.nota)
            : '',
      anio: parsed.anio,
      ciclo: parsed.ciclo,
      dirty: false,
    };
  };

  const updateRowDraft = (
    item: PlanAsignatura,
    patch: Partial<Omit<RowDraft, 'dirty'>>,
  ) => {
    const key = getRowKey(item.id);
    const current = getRowDraft(item);
    let nextEstado = patch.estado ?? current.estado;
    let nextNota = patch.nota !== undefined ? patch.nota : current.nota;

    // Regla automática Nota <-> Estado
    if (patch.estado !== undefined) {
      if (patch.estado === 'EN_CURSO') {
        nextNota = '';
      }
    } else if (patch.nota !== undefined) {
      nextEstado = computeEstadoFromNota(patch.nota, current.estado);
    }

    setDrafts((prev) => ({
      ...prev,
      [key]: {
        ...current,
        ...patch,
        estado: nextEstado,
        nota: nextNota,
        dirty: true,
      },
    }));
    setRowStatus((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const findExistingForPeriod = (
    asignaturaId: number,
    periodo: string,
  ): HistorialAcademico | undefined => {
    return studentRegistros.find(
      (r) => r.asignatura_id === asignaturaId && r.periodo === periodo,
    );
  };

  const saveSingleRow = async (
    item: PlanAsignatura,
    skipRefresh = false,
  ): Promise<{ ok: boolean; error?: string }> => {
    if (!effectiveStudentId || !activePlanIdForLoad || !item.asignatura_id) {
      return {
        ok: false,
        error: 'Falta estudiante, plan o asignatura válida.',
      };
    }

    const draft = getRowDraft(item);
    const periodo = buildPeriodoString(draft.anio, draft.ciclo);
    const notaStr = draft.estado === 'EN_CURSO' ? '' : draft.nota.trim();

    if (!isValidPeriodo(periodo)) {
      return {
        ok: false,
        error: 'El período seleccionado no es válido (ej. 2026/Otoño).',
      };
    }

    if (notaStr !== '') {
      const notaNum = Number(notaStr);
      if (!Number.isFinite(notaNum) || notaNum < 0 || notaNum > 5) {
        return { ok: false, error: 'La nota debe estar entre 0 y 5.' };
      }
    }

    const existingSamePeriod = findExistingForPeriod(
      item.asignatura_id,
      periodo,
    );

    const payload = {
      usuario_id: Number(effectiveStudentId),
      asignatura_id: item.asignatura_id,
      plan_estudio_id: Number(activePlanIdForLoad),
      periodo,
      ...(notaStr !== '' ? { nota: Number(notaStr) } : {}),
      estado: draft.estado,
      intento: existingSamePeriod ? existingSamePeriod.intento : 1,
    };

    const key = getRowKey(item.id);

    try {
      if (existingSamePeriod) {
        await historialAcademicoService.update(existingSamePeriod.id, payload);
      } else {
        await historialAcademicoService.create(payload);
      }

      setDrafts((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
      setRowStatus((prev) => ({
        ...prev,
        [key]: {
          type: 'ok',
          message: existingSamePeriod ? 'Actualizado' : 'Registrado',
        },
      }));

      if (!skipRefresh) {
        await onRefreshHistorial();
      }
      return { ok: true };
    } catch (err: unknown) {
      const msg = getErrorMessage(err, 'No se pudo guardar el registro.');
      setRowStatus((prev) => ({
        ...prev,
        [key]: { type: 'err', message: msg },
      }));
      return { ok: false, error: msg };
    }
  };

  const handleSaveRowClick = async (item: PlanAsignatura) => {
    const key = getRowKey(item.id);
    setSavingRowKey(key);
    try {
      const res = await saveSingleRow(item, false);
      if (res.ok) {
        toast.success(
          `Guardado: ${item.asignatura?.codigo ?? ''} — ${item.asignatura?.nombre ?? ''}`,
        );
      } else if (res.error) {
        toast.error(res.error);
      }
    } finally {
      setSavingRowKey(null);
    }
  };

  const handleSaveSemestre = async (
    semestre: number,
    materias: PlanAsignatura[],
  ) => {
    const dirtyRows = materias.filter((m) => {
      if (!m.asignatura_id) return false;
      const key = getRowKey(m.id);
      return Boolean(drafts[key]?.dirty);
    });

    if (dirtyRows.length === 0) {
      toast.info(
        `No hay filas modificadas en el Semestre ${semestre}. Modifique estado, nota o período antes de guardar en lote.`,
      );
      return;
    }

    setSavingSemestre(semestre);
    setBatchSummary(null);

    let guardadas = 0;
    const rechazadas: { materia: string; motivo: string }[] = [];

    try {
      for (const item of dirtyRows) {
        const res = await saveSingleRow(item, true);
        if (res.ok) {
          guardadas += 1;
        } else {
          rechazadas.push({
            materia:
              `${item.asignatura?.codigo ?? ''} ${item.asignatura?.nombre ?? ''}`.trim(),
            motivo: res.error ?? 'Error al guardar.',
          });
        }
      }

      await onRefreshHistorial();
      setBatchSummary({ semestre, guardadas, rechazadas });

      if (rechazadas.length === 0) {
        toast.success(
          `Semestre ${semestre}: ${guardadas} registro(s) guardado(s) correctamente.`,
        );
      } else {
        toast.warning(
          `Semestre ${semestre}: ${guardadas} guardado(s) y ${rechazadas.length} rechazado(s). Revise el detalle.`,
        );
      }
    } finally {
      setSavingSemestre(null);
    }
  };

  const toggleSemestre = (sem: number) => {
    setCollapsedSemestres((prev) => ({ ...prev, [sem]: !prev[sem] }));
  };

  const anioOptions = useMemo(() => getAnioOptions(defaultAnio), [defaultAnio]);

  return (
    <div className="quick-load-wrap">
      {/* Panel superior de selección */}
      <section
        className="card selector-panel"
        aria-label="Filtros de carga rápida"
      >
        <div className="form-group">
          <label htmlFor="qr-carrera" className="form-label">
            Carrera
          </label>
          <select
            id="qr-carrera"
            className="form-control"
            value={effectiveCarreraId}
            onChange={(e) => {
              const nextCarreraId = e.target.value;
              setSelectedCarreraId(nextCarreraId);
              setSelectedPlanId(null);
              setSelectedStudentId(null);
              setStudentSearch('');
              setDrafts({});
              setRowStatus({});
              setBatchSummary(null);
            }}
            disabled={carreras.length === 0}
          >
            <option value="ALL">
              Todas las carreras ({estudiantes.length} estudiantes)
            </option>
            {carreras.map((c) => (
              <option key={c.id} value={String(c.id)}>
                {c.codigo} — {c.nombre}
              </option>
            ))}
          </select>
        </div>

        <div className="form-group">
          <label htmlFor="qr-plan" className="form-label">
            Plan de Estudio
          </label>
          <select
            id="qr-plan"
            className="form-control"
            value={activePlanIdForLoad}
            onChange={(e) => {
              const nextPlanId = e.target.value;
              const nextPlan = planesById.get(Number(nextPlanId));
              setSelectedPlanId(nextPlanId);
              if (nextPlan && effectiveCarreraId === 'ALL') {
                setSelectedCarreraId(String(nextPlan.carrera_id));
              }
              setSelectedStudentId(null);
              setStudentSearch('');
              setDrafts({});
              setRowStatus({});
              setBatchSummary(null);
            }}
            disabled={planesDeCarrera.length === 0}
          >
            {planesDeCarrera.length === 0 ? (
              <option value="">Sin planes para esta carrera</option>
            ) : (
              planesDeCarrera.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {formatPlanLabel(p, carrerasMap)} ({p.codigo_resolucion})
                  {p.vigente ? ' · Vigente' : ''}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="form-group">
          <div className="student-field-header">
            <label htmlFor="qr-estudiante" className="form-label">
              Estudiante <span className="form-label__req">*</span>
            </label>
            <span className="student-count-pill">
              {isGlobalSearchFallback
                ? `${estudiantesFiltrados.length} en otras carreras`
                : studentSearch.trim()
                  ? `${estudiantesFiltrados.length} de ${estudiantesDelPlan.length}`
                  : effectiveCarreraId === 'ALL'
                    ? `${estudiantesDelPlan.length} estudiantes`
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
                onChange={(e) => setStudentSearch(e.target.value)}
                aria-label="Buscar estudiante por nombre, correo o CI"
              />
            </div>
            <select
              id="qr-estudiante"
              className="form-control"
              value={effectiveStudentId}
              onChange={(e) => {
                const nextEstId = e.target.value;
                setSelectedStudentId(nextEstId);
                const chosenEst = estudiantes.find(
                  (st) => String(st.id) === nextEstId,
                );
                if (chosenEst?.plan_estudio_id != null) {
                  const assignedPlan = planesById.get(chosenEst.plan_estudio_id);
                  if (assignedPlan) {
                    setSelectedCarreraId(String(assignedPlan.carrera_id));
                    setSelectedPlanId(String(assignedPlan.id));
                  }
                }
                setDrafts({});
                setRowStatus({});
                setBatchSummary(null);
              }}
              disabled={estudiantesFiltrados.length === 0}
            >
              {estudiantesFiltrados.length === 0 ? (
                <option value="">
                  {studentSearch.trim()
                    ? 'Sin coincidencias para esa búsqueda'
                    : 'Sin estudiantes en este plan'}
                </option>
              ) : (
                estudiantesFiltrados.map((est) => (
                  <option key={est.id} value={String(est.id)}>
                    {formatStudentOptionLabel(est)}
                  </option>
                ))
              )}
            </select>
          </div>
          {studentAssignedPlan && (
            <span className="form-hint">
              Plan asignado:{' '}
              <strong>{formatPlanLabel(studentAssignedPlan, carrerasMap)}</strong>
            </span>
          )}
        </div>

        <div className="form-group">
          <span className="form-label">Período por defecto</span>
          <div className="periodo-picker">
            <select
              id="qr-periodo-anio"
              className="form-control"
              value={String(defaultAnio)}
              onChange={(e) => setDefaultAnio(Number(e.target.value))}
              aria-label="Año por defecto"
            >
              {anioOptions.map((y) => (
                <option key={y} value={String(y)}>
                  {y}
                </option>
              ))}
            </select>
            <select
              id="qr-periodo-ciclo"
              className="form-control"
              value={defaultCiclo}
              onChange={(e) =>
                setDefaultCiclo(e.target.value as CicloAcademico)
              }
              aria-label="Ciclo por defecto"
            >
              {CICLOS_ACADEMICOS.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <span className="form-hint">
            Genera: <code>{buildPeriodoString(defaultAnio, defaultCiclo)}</code>
          </span>
        </div>
      </section>

      {batchSummary && (
        <div
          className={`alert ${
            batchSummary.rechazadas.length > 0 ? 'alert--warning' : 'alert--info'
          }`}
          style={{ marginBottom: 16 }}
        >
          {batchSummary.rechazadas.length > 0 ? (
            <AlertTriangle size={18} />
          ) : (
            <CheckCircle2 size={18} />
          )}
          <div>
            <strong>
              Resumen Semestre {batchSummary.semestre}: {batchSummary.guardadas}{' '}
              guardada(s), {batchSummary.rechazadas.length} rechazada(s).
            </strong>
            {batchSummary.rechazadas.length > 0 && (
              <ul className="malla-block-reasons">
                {batchSummary.rechazadas.map((r, idx) => (
                  <li key={idx}>
                    <strong>{r.materia}:</strong> {r.motivo}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {!effectiveStudentId || !effectivePlanId ? (
        <div className="card">
          <div className="state-box">
            <div className="state-box__icon">
              <Sparkles size={22} />
            </div>
            <div className="state-box__title">
              Seleccione un estudiante y un plan de estudio
            </div>
            <p className="state-box__desc">
              Elija un estudiante (rol ESTUDIANTE), su carrera y plan para
              cargar notas y estados por semestre de forma ágil.
            </p>
          </div>
        </div>
      ) : loadingPlanItems ? (
        <div className="card">
          <div className="state-box">
            <div className="spinner" />
            <span>Cargando materias del plan por semestre...</span>
          </div>
        </div>
      ) : semestresAgrupados.length === 0 ? (
        <div className="card">
          <div className="state-box">
            <div className="state-box__title">
              El plan seleccionado no tiene materias asignadas
            </div>
            <p className="state-box__desc">
              Configure primero las materias en Estructura Semestral antes de
              realizar la carga rápida.
            </p>
          </div>
        </div>
      ) : (
        <div className="quick-semesters-list">
          {semestresAgrupados.map(({ semestre, materias }) => {
            const isCollapsed = Boolean(collapsedSemestres[semestre]);
            const dirtyCount = materias.filter((m) => {
              if (!m.asignatura_id) return false;
              return Boolean(drafts[getRowKey(m.id)]?.dirty);
            }).length;

            const aprobadasSem = materias.filter((m) => {
              if (!m.asignatura_id) return false;
              const reg = latestByAsignatura.get(m.asignatura_id);
              return (
                reg?.estado === 'APROBADO' || reg?.estado === 'CONVALIDADO'
              );
            }).length;

            return (
              <section key={semestre} className="card quick-semester-card">
                <div className="quick-semester-card__header">
                  <button
                    type="button"
                    className="quick-semester-card__toggle"
                    onClick={() => toggleSemestre(semestre)}
                    aria-expanded={!isCollapsed}
                  >
                    {isCollapsed ? (
                      <ChevronRight size={18} />
                    ) : (
                      <ChevronDown size={18} />
                    )}
                    <div>
                      <div className="quick-semester-card__title">
                        Semestre {semestre}
                      </div>
                      <div className="quick-semester-card__meta">
                        {materias.length} materia
                        {materias.length === 1 ? '' : 's'} · {aprobadasSem}{' '}
                        aprobada{aprobadasSem === 1 ? '' : 's'}
                        {dirtyCount > 0 && (
                          <>
                            {' · '}
                            <strong style={{ color: 'var(--uaa-red)' }}>
                              {dirtyCount} cambio{dirtyCount === 1 ? '' : 's'}{' '}
                              sin guardar
                            </strong>
                          </>
                        )}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    className="btn btn--primary btn--sm"
                    onClick={() => void handleSaveSemestre(semestre, materias)}
                    disabled={
                      savingSemestre !== null ||
                      savingRowKey !== null ||
                      dirtyCount === 0
                    }
                  >
                    <Save size={14} />
                    <span>
                      {savingSemestre === semestre
                        ? 'Guardando semestre...'
                        : `Guardar cambios del semestre${
                            dirtyCount > 0 ? ` (${dirtyCount})` : ''
                          }`}
                    </span>
                  </button>
                </div>

                {!isCollapsed && (
                  <div className="table-wrap">
                    <table className="data-table quick-load-table">
                      <thead>
                        <tr>
                          <th>Código</th>
                          <th>Asignatura</th>
                          <th>Créd.</th>
                          <th>Registrado</th>
                          <th style={{ minWidth: 140 }}>Estado</th>
                          <th style={{ width: 92 }}>Nota (0-5)</th>
                          <th style={{ minWidth: 185 }}>Período (Año / Ciclo)</th>
                          <th style={{ width: 105, textAlign: 'right' }}>
                            Acción
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {materias.map((item) => {
                          const key = getRowKey(item.id);
                          const isSlot =
                            item.asignatura_id === null || !item.asignatura;

                          if (isSlot) {
                            return (
                              <tr key={item.id}>
                                <td>
                                  <span className="code-chip">OPTATIVA</span>
                                </td>
                                <td colSpan={7}>
                                  <span className="report-muted">
                                    Espacio reservado de asignatura optativa
                                    (sin materia fija para historial).
                                  </span>
                                </td>
                              </tr>
                            );
                          }

                          const asig = item.asignatura!;
                          const existing = latestByAsignatura.get(asig.id);
                          const draft = getRowDraft(item);
                          const feedback = rowStatus[key];
                          const isSavingThis = savingRowKey === key;
                          const rowAnioOptions = getAnioOptions(draft.anio);
                          const notaDisabled = draft.estado === 'EN_CURSO';

                          return (
                            <tr
                              key={item.id}
                              className={
                                draft.dirty ? 'quick-load-row--dirty' : ''
                              }
                            >
                              <td>
                                <span className="code-chip">{asig.codigo}</span>
                              </td>
                              <td>
                                <strong>{asig.nombre}</strong>
                                {feedback && (
                                  <div
                                    className={`quick-row-feedback ${
                                      feedback.type === 'ok'
                                        ? 'quick-row-feedback--ok'
                                        : 'quick-row-feedback--err'
                                    }`}
                                  >
                                    {feedback.message}
                                  </div>
                                )}
                              </td>
                              <td>{asig.creditos}</td>
                              <td>
                                {existing ? (
                                  <div className="quick-existing-cell">
                                    <span
                                      className={`malla-badge ${
                                        ESTADO_BADGE_CLASS[existing.estado]
                                      }`}
                                    >
                                      {ESTADO_LABELS[existing.estado]}
                                    </span>
                                    <span className="report-muted">
                                      {formatPeriodoDisplay(existing.periodo)}
                                      {existing.nota !== null
                                        ? ` · Nota ${existing.nota}`
                                        : ''}
                                    </span>
                                  </div>
                                ) : (
                                  <span className="report-muted">
                                    Sin registro
                                  </span>
                                )}
                              </td>
                              <td>
                                <select
                                  className="form-control quick-input"
                                  value={draft.estado}
                                  onChange={(e) =>
                                    updateRowDraft(item, {
                                      estado: e.target.value as EstadoHistorial,
                                    })
                                  }
                                  aria-label={`Estado para ${asig.nombre}`}
                                >
                                  {ESTADOS_HISTORIAL.map((est) => (
                                    <option key={est} value={est}>
                                      {ESTADO_LABELS[est]}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td>
                                <input
                                  type="number"
                                  className="form-control quick-input"
                                  min="0"
                                  max="5"
                                  step="0.01"
                                  placeholder={notaDisabled ? 'N/A' : '—'}
                                  value={draft.nota}
                                  disabled={notaDisabled}
                                  onChange={(e) =>
                                    updateRowDraft(item, {
                                      nota: e.target.value,
                                    })
                                  }
                                  aria-label={`Nota para ${asig.nombre}`}
                                />
                              </td>
                              <td>
                                <div className="periodo-picker periodo-picker--compact">
                                  <select
                                    className="form-control quick-input"
                                    value={String(draft.anio)}
                                    onChange={(e) =>
                                      updateRowDraft(item, {
                                        anio: Number(e.target.value),
                                      })
                                    }
                                    aria-label={`Año para ${asig.nombre}`}
                                  >
                                    {rowAnioOptions.map((y) => (
                                      <option key={y} value={String(y)}>
                                        {y}
                                      </option>
                                    ))}
                                  </select>
                                  <select
                                    className="form-control quick-input"
                                    value={draft.ciclo}
                                    onChange={(e) =>
                                      updateRowDraft(item, {
                                        ciclo: e.target.value as CicloAcademico,
                                      })
                                    }
                                    aria-label={`Ciclo para ${asig.nombre}`}
                                  >
                                    {CICLOS_ACADEMICOS.map((c) => (
                                      <option key={c} value={c}>
                                        {c}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <button
                                  type="button"
                                  className={`btn btn--sm ${
                                    draft.dirty
                                      ? 'btn--primary'
                                      : 'btn--secondary'
                                  }`}
                                  onClick={() => void handleSaveRowClick(item)}
                                  disabled={
                                    isSavingThis || savingSemestre !== null
                                  }
                                >
                                  <Save size={13} />
                                  <span>
                                    {isSavingThis ? '...' : 'Guardar'}
                                  </span>
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
