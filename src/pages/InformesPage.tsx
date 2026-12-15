import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  Download,
  FileSpreadsheet,
  FileText,
  GraduationCap,
  Printer,
  RefreshCw,
  Search,
  UserCheck,
} from 'lucide-react';
import uaaLogo from '../assets/logo-uaa-institucional.png.png';
import { useAuth } from '../context/authContextStore';
import { useToast } from '../context/toastContextStore';
import { useEstudiantesCatalog } from '../hooks/useEstudiantesCatalog';
import { getErrorMessage } from '../services/api';
import {
  carrerasService,
  informesService,
  mallaDinamicaService,
  planesEstudioService,
} from '../services/endpoints';
import type {
  Carrera,
  EstadoMateriaMalla,
  InformeAvanceEstudianteResponse,
  InformeMallaResponse,
  InformeResumenOfertaResponse,
  PlanEstudio,
} from '../types/models';
import { downloadCsvFile } from '../utils/csvExport';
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

type ReportTab = 'malla' | 'avance' | 'oferta';

const ESTADO_LABELS: Record<EstadoMateriaMalla, string> = {
  APROBADO: 'Aprobada',
  CONVALIDADO: 'Convalidada',
  EN_CURSO: 'En curso',
  HABILITADA: 'Habilitada',
  REPROBADO: 'Reprobada',
  BLOQUEADA: 'Bloqueada',
};

const ESTADO_BADGE_CLASS: Record<EstadoMateriaMalla, string> = {
  APROBADO: 'malla-badge--aprobado',
  CONVALIDADO: 'malla-badge--aprobado',
  EN_CURSO: 'malla-badge--en-curso',
  HABILITADA: 'malla-badge--habilitada',
  REPROBADO: 'malla-badge--reprobado',
  BLOQUEADA: 'malla-badge--bloqueada',
};

function formatDateTime(iso?: string): string {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) {
    return new Date().toLocaleString('es-PY');
  }
  return date.toLocaleString('es-PY', {
    year: 'numeric',
    month: 'long',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function getDateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

interface PlanesLoadedState {
  carreraId: string;
  data: PlanEstudio[];
}

interface ReportLoadedState {
  key: string;
  malla: InformeMallaResponse | null;
  avance: InformeAvanceEstudianteResponse | null;
  oferta: InformeResumenOfertaResponse | null;
  error: string;
}

export function InformesPage() {
  const { usuario } = useAuth();
  const toast = useToast();
  const permissions = getPermissions(usuario);

  const { estudiantes, loading: loadingEstudiantes } = useEstudiantesCatalog({
    enabled: permissions.canSeeInformeAvance,
    isEstudiante: permissions.isEstudiante,
    canAccessUsuarios: permissions.canAccessUsuarios,
    canSeeHistorial: permissions.canSeeHistorial,
    currentUser: usuario,
  });

  const [selectedTab, setSelectedTab] = useState<ReportTab>('malla');
  const activeTab: ReportTab =
    (selectedTab === 'oferta' && !permissions.canSeeInformeOferta) ||
    (selectedTab === 'avance' && !permissions.canSeeInformeAvance)
      ? 'malla'
      : selectedTab;

  // Filtros compartidos
  const [carreras, setCarreras] = useState<Carrera[]>([]);
  const [allPlanes, setAllPlanes] = useState<PlanEstudio[]>([]);
  const [misPlanes, setMisPlanes] = useState<PlanEstudio[]>([]);
  const [loadingInit, setLoadingInit] = useState(true);
  const [selectedCarreraId, setSelectedCarreraId] = useState('');
  const [planesLoaded, setPlanesLoaded] = useState<PlanesLoadedState | null>(
    null,
  );
  const [selectedPlanId, setSelectedPlanId] = useState('');
  const [selectedUsuarioId, setSelectedUsuarioId] = useState<string | null>(
    null,
  );
  const [studentSearch, setStudentSearch] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  // Datos cargados por clave de solicitud
  const [reportLoaded, setReportLoaded] = useState<ReportLoadedState | null>(
    null,
  );

  // Cargar carreras y planes inicialmente:
  // - Para ESTUDIANTE: consulta exclusivamente /malla-dinamica/mis-planes (nunca las carreras de toda la universidad).
  // - Para otros roles: autoselecciona la primera carrera con planes disponibles.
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
            const preferredFromProfile = usuario?.plan_estudio_id
              ? studentPlanes.find((p) => p.id === usuario.plan_estudio_id)
              : undefined;
            const chosen = preferredFromProfile ?? studentPlanes[0];
            setSelectedCarreraId(
              String(chosen.carrera?.id ?? chosen.carrera_id),
            );
            setSelectedPlanId(String(chosen.id));
          } else {
            setSelectedCarreraId('');
            setSelectedPlanId('');
          }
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

  // Cargar planes al cambiar carrera manualmente (solo para roles no-ESTUDIANTE)
  useEffect(() => {
    if (permissions.isEstudiante) return;
    if (!selectedCarreraId || selectedCarreraId === 'ALL') return;
    if (planesLoaded?.carreraId === selectedCarreraId) return;

    let mounted = true;
    planesEstudioService
      .getAll(Number(selectedCarreraId))
      .then((data) => {
        if (!mounted) return;
        setPlanesLoaded({ carreraId: selectedCarreraId, data });
        const vigente = data.find((p) => p.vigente) ?? data[0];
        setSelectedPlanId(vigente ? String(vigente.id) : '');
      })
      .catch((err: unknown) => {
        if (mounted) {
          toast.error(
            getErrorMessage(
              err,
              'No se pudieron cargar los planes de estudio.',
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
    if (selectedCarreraId === 'ALL') return [];
    return planesLoaded?.carreraId === selectedCarreraId ? planesLoaded.data : [];
  }, [misPlanes, permissions.isEstudiante, planesLoaded, selectedCarreraId]);

  const loadingPlanes = permissions.isEstudiante
    ? loadingInit
    : Boolean(selectedCarreraId) &&
      selectedCarreraId !== 'ALL' &&
      planesLoaded?.carreraId !== selectedCarreraId;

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

  // En pestaña Avance: filtra por Carrera/Plan si hay uno elegido, y permite buscar
  // por nombre, apellido, correo (est_...) o CI (con respaldo global si no hay coincidencias en el plan actual).
  const estudiantesEnAlcance = useMemo(() => {
    if (permissions.isEstudiante) return [];
    if (!selectedCarreraId || selectedCarreraId === 'ALL') {
      return estudiantes;
    }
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
    permissions.isEstudiante,
    planesById,
    selectedCarreraId,
    selectedPlanId,
  ]);

  const { estudiantesFiltrados, isGlobalSearchFallback } = useMemo(() => {
    if (permissions.isEstudiante) {
      return { estudiantesFiltrados: [], isGlobalSearchFallback: false };
    }
    const q = studentSearch.trim();
    if (!q) {
      return {
        estudiantesFiltrados: estudiantesEnAlcance,
        isGlobalSearchFallback: false,
      };
    }

    const scopedMatches = estudiantesEnAlcance.filter((est) =>
      matchesSearchTokens(q, [est.nombre_completo, est.email, est.ci]),
    );
    if (scopedMatches.length > 0 || selectedCarreraId === 'ALL') {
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
  }, [
    estudiantes,
    estudiantesEnAlcance,
    permissions.isEstudiante,
    selectedCarreraId,
    studentSearch,
  ]);

  const effectiveUsuarioId = useMemo(() => {
    if (permissions.isEstudiante) return '';
    if (
      selectedUsuarioId !== null &&
      estudiantesFiltrados.some((e) => String(e.id) === selectedUsuarioId)
    ) {
      return selectedUsuarioId;
    }
    return estudiantesFiltrados[0] ? String(estudiantesFiltrados[0].id) : '';
  }, [estudiantesFiltrados, permissions.isEstudiante, selectedUsuarioId]);

  const effectiveStudentObj = useMemo(
    () =>
      permissions.isEstudiante
        ? null
        : estudiantes.find((e) => String(e.id) === effectiveUsuarioId) ?? null,
    [effectiveUsuarioId, estudiantes, permissions.isEstudiante],
  );

  // Plan efectivo para consultar el informe de Avance (en modo "Todas las carreras" o búsqueda global usa el plan del alumno)
  const effectiveAvancePlanId = useMemo(() => {
    if (permissions.isEstudiante) return selectedPlanId;
    if (
      selectedCarreraId === 'ALL' ||
      isGlobalSearchFallback ||
      !selectedPlanId
    ) {
      return effectiveStudentObj?.plan_estudio_id
        ? String(effectiveStudentObj.plan_estudio_id)
        : selectedPlanId;
    }
    return selectedPlanId;
  }, [
    effectiveStudentObj,
    isGlobalSearchFallback,
    permissions.isEstudiante,
    selectedCarreraId,
    selectedPlanId,
  ]);

  const reportRequestKey = useMemo(() => {
    if (activeTab === 'malla') {
      return selectedPlanId ? `malla|${selectedPlanId}|${reloadToken}` : '';
    }
    if (activeTab === 'avance') {
      if (!effectiveAvancePlanId) return '';
      if (!permissions.isEstudiante && !effectiveUsuarioId) return '';
      return `avance|${effectiveAvancePlanId}|${permissions.isEstudiante ? 'self' : effectiveUsuarioId}|${reloadToken}`;
    }
    return permissions.canSeeResumenOferta ? `oferta|${reloadToken}` : '';
  }, [
    activeTab,
    effectiveAvancePlanId,
    effectiveUsuarioId,
    permissions.canSeeResumenOferta,
    permissions.isEstudiante,
    reloadToken,
    selectedPlanId,
  ]);

  // Cargar el informe activo de forma asíncrona sin setState síncrono en el efecto
  useEffect(() => {
    if (!reportRequestKey) return;

    let mounted = true;

    if (activeTab === 'malla' && selectedPlanId) {
      informesService
        .getMalla(Number(selectedPlanId))
        .then((data) => {
          if (!mounted) return;
          setReportLoaded({
            key: reportRequestKey,
            malla: data,
            avance: null,
            oferta: null,
            error: '',
          });
        })
        .catch((err: unknown) => {
          if (!mounted) return;
          const msg = getErrorMessage(
            err,
            'No se pudo generar el informe de Malla Curricular y Prerrequisitos.',
          );
          setReportLoaded({
            key: reportRequestKey,
            malla: null,
            avance: null,
            oferta: null,
            error: msg,
          });
          toast.error(msg);
        });
    } else if (activeTab === 'avance' && effectiveAvancePlanId) {
      informesService
        .getAvanceEstudiante({
          planEstudioId: Number(effectiveAvancePlanId),
          usuarioId: permissions.isEstudiante
            ? undefined
            : Number(effectiveUsuarioId),
        })
        .then((data) => {
          if (!mounted) return;
          setReportLoaded({
            key: reportRequestKey,
            malla: null,
            avance: data,
            oferta: null,
            error: '',
          });
        })
        .catch((err: unknown) => {
          if (!mounted) return;
          const msg = getErrorMessage(
            err,
            'No se pudo generar el informe de Avance Curricular del Estudiante.',
          );
          setReportLoaded({
            key: reportRequestKey,
            malla: null,
            avance: null,
            oferta: null,
            error: msg,
          });
          toast.error(msg);
        });
    } else if (activeTab === 'oferta' && permissions.canSeeResumenOferta) {
      informesService
        .getResumenOferta()
        .then((data) => {
          if (!mounted) return;
          setReportLoaded({
            key: reportRequestKey,
            malla: null,
            avance: null,
            oferta: data,
            error: '',
          });
        })
        .catch((err: unknown) => {
          if (!mounted) return;
          const msg = getErrorMessage(
            err,
            'No se pudo generar el informe de Resumen de Oferta Académica UAA.',
          );
          setReportLoaded({
            key: reportRequestKey,
            malla: null,
            avance: null,
            oferta: null,
            error: msg,
          });
          toast.error(msg);
        });
    }

    return () => {
      mounted = false;
    };
  }, [
    activeTab,
    effectiveAvancePlanId,
    effectiveUsuarioId,
    permissions.canSeeResumenOferta,
    permissions.isEstudiante,
    reportRequestKey,
    selectedPlanId,
    toast,
  ]);

  const loadingReport =
    Boolean(reportRequestKey) && reportLoaded?.key !== reportRequestKey;
  const activeData =
    reportLoaded?.key === reportRequestKey ? reportLoaded : null;
  const informeMalla = activeData?.malla ?? null;
  const informeAvance = activeData?.avance ?? null;
  const informeOferta = activeData?.oferta ?? null;
  const errorMsg = activeData?.error ?? '';

  const selectedCarrera = useMemo(
    () => carreras.find((c) => String(c.id) === selectedCarreraId) ?? null,
    [carreras, selectedCarreraId],
  );
  const selectedPlan = useMemo(
    () => planes.find((p) => String(p.id) === selectedPlanId) ?? null,
    [planes, selectedPlanId],
  );
  const selectedStudent = useMemo(
    () =>
      permissions.isEstudiante && usuario
        ? {
            id: usuario.id,
            nombre_completo: usuario.nombre_completo,
            ci: usuario.ci,
            email: usuario.email,
          }
        : estudiantes.find((e) => String(e.id) === effectiveUsuarioId) ?? null,
    [effectiveUsuarioId, estudiantes, permissions.isEstudiante, usuario],
  );

  const hasPrintableData =
    (activeTab === 'malla' && Boolean(informeMalla)) ||
    (activeTab === 'avance' && Boolean(informeAvance)) ||
    (activeTab === 'oferta' && Boolean(informeOferta));

  const handlePrintPdf = () => {
    if (!hasPrintableData) {
      toast.warning('No hay un informe cargado para imprimir o exportar.');
      return;
    }
    window.print();
  };

  const handleExportCsv = () => {
    const stamp = getDateStamp();

    if (activeTab === 'malla' && informeMalla) {
      const headers = [
        'Semestre',
        'Orden',
        'Código',
        'Asignatura',
        'Tipo',
        'Créditos',
        'Créd. Presenciales',
        'Créd. Práctica',
        'Alumnos Cursando',
        'Alumnos Aprobados',
        'Prerrequisitos',
        'Créditos Mínimos',
      ];
      const rows = informeMalla.semestres.flatMap((sem) =>
        sem.materias.map((m) => [
          sem.numero_semestre,
          m.orden,
          m.codigo,
          m.nombre,
          m.tipo,
          m.creditos,
          m.horas_teoricas,
          m.horas_practicas,
          m.alumnos_cursando ?? 0,
          m.alumnos_aprobados ?? 0,
          m.prerrequisitos.length > 0 ? m.prerrequisitos.join(' | ') : 'Ninguno',
          m.creditos_minimos ?? '—',
        ]),
      );
      const code = selectedCarrera?.codigo ?? `plan-${informeMalla.plan_estudio.id}`;
      downloadCsvFile(`informe-malla-${code}-${stamp}.csv`, headers, rows);
      toast.success('Archivo CSV de Malla Curricular descargado.');
      return;
    }

    if (activeTab === 'avance' && informeAvance) {
      const headers = [
        'Semestre',
        'Código',
        'Asignatura',
        'Tipo',
        'Créditos',
        'Estado',
        'Período',
        'Nota',
        'Intento',
        'Observaciones / Motivos de Bloqueo',
      ];
      const rows = informeAvance.detalle.map((item) => [
        item.numero_semestre,
        item.codigo,
        item.nombre,
        item.tipo,
        item.creditos,
        ESTADO_LABELS[item.estado],
        item.periodo ?? '—',
        item.nota ?? '—',
        item.intento ?? '—',
        item.motivos_bloqueo.length > 0
          ? item.motivos_bloqueo.join(' | ')
          : '—',
      ]);
      const ci =
        informeAvance.estudiante?.ci ?? selectedStudent?.ci ?? 'estudiante';
      downloadCsvFile(`informe-avance-${ci}-${stamp}.csv`, headers, rows);
      toast.success('Archivo CSV de Avance Curricular descargado.');
      return;
    }

    if (activeTab === 'oferta' && informeOferta) {
      const headers = [
        'Código Facultad',
        'Facultad',
        'Estado',
        'Carreras Totales',
        'Carreras Activas',
        'Planes Totales',
        'Planes Vigentes',
        'Materias en Planes',
        'Inscriptos',
        'Cursando',
        'Finalizados',
        'Inactivos',
      ];
      const rows = informeOferta.facultades.map((f) => [
        f.codigo,
        f.nombre,
        f.activo ? 'Activa' : 'Inactiva',
        f.total_carreras,
        f.carreras_activas,
        f.total_planes,
        f.planes_vigentes,
        f.total_asignaturas_plan,
        f.inscriptos ?? 0,
        f.cursando ?? f.alumnos_cursando ?? 0,
        f.finalizados ?? 0,
        f.inactivos ?? 0,
      ]);
      downloadCsvFile(`informe-oferta-academica-uaa-${stamp}.csv`, headers, rows);
      toast.success('Archivo CSV de Oferta Académica UAA descargado.');
      return;
    }

    toast.warning('No hay datos cargados para exportar a CSV.');
  };

  const reportTitleMap: Record<ReportTab, string> = {
    malla: 'Informe de Malla Curricular y Prerrequisitos',
    avance: 'Informe de Avance Curricular del Estudiante',
    oferta: 'Resumen de Oferta Académica Institucional UAA',
  };

  const currentFechaEmision =
    activeTab === 'malla'
      ? informeMalla?.fecha_emision
      : activeTab === 'avance'
        ? informeAvance?.fecha_emision
        : informeOferta?.fecha_emision;

  return (
    <div className="informes-page">
      {/* Encabezado de página (se oculta al imprimir) */}
      <div className="page-header no-print">
        <div>
          <h1 className="page-header__title">Informes Académicos</h1>
          <p className="page-header__subtitle">
            Generación de reportes oficiales con membrete institucional UAA,
            exportación limpia a PDF e impresión y descarga en formato CSV.
          </p>
        </div>

        <div className="page-header__actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => setReloadToken((n) => n + 1)}
            disabled={loadingReport || !reportRequestKey}
          >
            <RefreshCw size={16} />
            <span>Actualizar</span>
          </button>

          <button
            type="button"
            className="btn btn--secondary"
            onClick={handleExportCsv}
            disabled={!hasPrintableData || loadingReport}
          >
            <Download size={16} />
            <span>Exportar CSV</span>
          </button>

          <button
            type="button"
            className="btn btn--primary"
            onClick={handlePrintPdf}
            disabled={!hasPrintableData || loadingReport}
          >
            <Printer size={16} />
            <span>Exportar / Imprimir PDF</span>
          </button>
        </div>
      </div>

      {/* Pestañas de selección de informe (no-print) */}
      <div
        className="report-tabs no-print"
        role="tablist"
        aria-label="Tipos de informe"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'malla'}
          className={`report-tab ${activeTab === 'malla' ? 'report-tab--active' : ''}`}
          onClick={() => {
            setSelectedTab('malla');
            if (selectedCarreraId === 'ALL' && carreras.length > 0) {
              const firstWithPlan =
                carreras.find((c) =>
                  allPlanes.some((p) => p.carrera_id === c.id),
                ) ?? carreras[0];
              setSelectedCarreraId(String(firstWithPlan.id));
              const matchingPlanes = allPlanes.filter(
                (p) => p.carrera_id === firstWithPlan.id,
              );
              if (matchingPlanes.length > 0) {
                setPlanesLoaded({
                  carreraId: String(firstWithPlan.id),
                  data: matchingPlanes,
                });
                const vigente =
                  matchingPlanes.find((p) => p.vigente) ?? matchingPlanes[0];
                setSelectedPlanId(String(vigente.id));
              }
            }
          }}
        >
          <FileSpreadsheet size={16} />
          <span>1. Malla Curricular y Prerrequisitos</span>
        </button>

        {permissions.canSeeInformeAvance && (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'avance'}
            className={`report-tab ${activeTab === 'avance' ? 'report-tab--active' : ''}`}
            onClick={() => setSelectedTab('avance')}
          >
            <GraduationCap size={16} />
            <span>Avance Curricular del Estudiante</span>
          </button>
        )}

        {permissions.canSeeInformeOferta && (
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'oferta'}
            className={`report-tab ${activeTab === 'oferta' ? 'report-tab--active' : ''}`}
            onClick={() => setSelectedTab('oferta')}
          >
            <Building2 size={16} />
            <span>Resumen de Oferta Académica UAA</span>
          </button>
        )}
      </div>

      {/* Filtros contextuales según la pestaña (no-print) */}
      {activeTab !== 'oferta' && !studentHasNoPlan && (
        <section
          className="card selector-panel no-print"
          aria-label="Filtros del informe"
        >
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
              <label htmlFor="inf-carrera" className="form-label">
                {activeTab === 'avance' && !permissions.isEstudiante
                  ? 'Carrera (opcional)'
                  : 'Carrera'}
              </label>
              <select
                id="inf-carrera"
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
                  } else if (nextCarreraId === 'ALL') {
                    setSelectedPlanId('');
                    setSelectedUsuarioId(null);
                  } else {
                    setSelectedPlanId('');
                    setSelectedUsuarioId(null);
                  }
                }}
                disabled={loadingInit || carreras.length === 0}
              >
                {activeTab === 'avance' && !permissions.isEstudiante && (
                  <option value="ALL">
                    Todas las carreras ({estudiantes.length} estudiantes)
                  </option>
                )}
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
              <label htmlFor="inf-plan" className="form-label">
                {activeTab === 'avance' && !permissions.isEstudiante
                  ? 'Plan de Estudio (opcional)'
                  : 'Plan de Estudio'}
              </label>
              <select
                id="inf-plan"
                className="form-control"
                value={selectedCarreraId === 'ALL' ? '' : selectedPlanId}
                onChange={(e) => {
                  setSelectedPlanId(e.target.value);
                  setStudentSearch('');
                  if (!permissions.isEstudiante) {
                    setSelectedUsuarioId(null);
                  }
                }}
                disabled={
                  selectedCarreraId === 'ALL' ||
                  loadingPlanes ||
                  planes.length === 0
                }
              >
                {selectedCarreraId === 'ALL' ? (
                  <option value="">Automático según el estudiante</option>
                ) : planes.length === 0 ? (
                  <option value="">
                    {loadingPlanes
                      ? 'Cargando planes...'
                      : 'Sin planes disponibles'}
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

          {activeTab === 'avance' &&
            (!permissions.isEstudiante ? (
              <div className="form-group">
                <div className="student-field-header">
                  <label htmlFor="inf-estudiante" className="form-label">
                    Estudiante
                  </label>
                  <span className="student-count-pill">
                    {loadingEstudiantes
                      ? '...'
                      : isGlobalSearchFallback
                        ? `${estudiantesFiltrados.length} en otras carreras`
                        : studentSearch.trim()
                          ? `${estudiantesFiltrados.length} de ${estudiantesEnAlcance.length}`
                          : selectedCarreraId === 'ALL'
                            ? `${estudiantesEnAlcance.length} estudiantes`
                            : `${estudiantesEnAlcance.length} alumno${estudiantesEnAlcance.length === 1 ? '' : 's'} en este plan`}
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
                    id="inf-estudiante"
                    className="form-control"
                    value={effectiveUsuarioId}
                    onChange={(e) => {
                      const nextUid = e.target.value;
                      setSelectedUsuarioId(nextUid);
                      const chosenEst = estudiantes.find(
                        (st) => String(st.id) === nextUid,
                      );
                      if (
                        isGlobalSearchFallback &&
                        chosenEst?.plan_estudio_id != null
                      ) {
                        const targetPlan = planesById.get(
                          chosenEst.plan_estudio_id,
                        );
                        if (targetPlan) {
                          const targetCarreraPlanes = allPlanes.filter(
                            (p) => p.carrera_id === targetPlan.carrera_id,
                          );
                          setSelectedCarreraId(String(targetPlan.carrera_id));
                          if (targetCarreraPlanes.length > 0) {
                            setPlanesLoaded({
                              carreraId: String(targetPlan.carrera_id),
                              data: targetCarreraPlanes,
                            });
                          }
                          setSelectedPlanId(String(targetPlan.id));
                        }
                      }
                    }}
                    disabled={
                      loadingEstudiantes || estudiantesFiltrados.length === 0
                    }
                  >
                    {estudiantesFiltrados.length === 0 ? (
                      <option value="">
                        {loadingEstudiantes
                          ? 'Cargando estudiantes...'
                          : studentSearch.trim()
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
              </div>
            ) : (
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
            ))}
        </section>
      )}

      {errorMsg && (
        <div className="alert alert--error no-print" style={{ marginBottom: 18 }}>
          <AlertTriangle size={18} />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Área de vista previa e impresión oficial */}
      {loadingInit || loadingReport ? (
        <div className="card">
          <div className="state-box">
            <div className="spinner" />
            <div className="state-box__title">Generando informe oficial...</div>
            <p className="state-box__desc">
              Consultando registros académicos institucionales de la UAA.
            </p>
          </div>
        </div>
      ) : studentHasNoPlan && activeTab !== 'oferta' ? (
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
      ) : !hasPrintableData ? (
        <div className="card">
          <div className="state-box">
            <div className="state-box__icon">
              <FileText size={24} />
            </div>
            <div className="state-box__title">
              Seleccione los filtros para generar el informe
            </div>
            <p className="state-box__desc">
              {activeTab === 'avance' &&
              !permissions.isEstudiante &&
              estudiantes.length === 0
                ? 'No se encontraron estudiantes registrados para consultar el avance curricular.'
                : 'Elija la carrera, el plan de estudio y los criterios correspondientes para visualizar el reporte institucional.'}
            </p>
          </div>
        </div>
      ) : (
        <article className="report-sheet card" aria-label="Vista previa del informe">
          {/* Membrete institucional UAA */}
          <header className="report-letterhead">
            <div className="report-letterhead__brand">
              <img
                src={uaaLogo}
                alt="Escudo Universidad Autónoma de Asunción"
                className="report-letterhead__logo"
              />
              <div>
                <div className="report-letterhead__uni">
                  Universidad Autónoma de Asunción
                </div>
                <div className="report-letterhead__dept">
                  Sistema de Gestión de Malla Curricular · Dirección Académica
                </div>
                <h2 className="report-letterhead__title">
                  {reportTitleMap[activeTab]}
                </h2>
              </div>
            </div>

            <div className="report-letterhead__meta">
              <div>
                <span>Fecha de emisión:</span>{' '}
                <strong>{formatDateTime(currentFechaEmision)}</strong>
              </div>
              <div>
                <span>Emitido por:</span>{' '}
                <strong>{usuario?.nombre_completo ?? 'Usuario UAA'}</strong> (
                {usuario?.rol?.nombre ?? 'SIN ROL'})
              </div>
            </div>
          </header>

          {/* Barra de filtros aplicados */}
          <div className="report-filters-summary">
            {activeTab !== 'oferta' && (
              <>
                <div>
                  <span>Carrera:</span>{' '}
                  <strong>
                    {selectedCarrera
                      ? `${selectedCarrera.codigo} — ${selectedCarrera.nombre}`
                      : activeTab === 'malla'
                        ? informeMalla?.plan_estudio.carrera?.nombre ?? '—'
                        : informeAvance?.plan_estudio.carrera?.nombre ?? '—'}
                  </strong>
                </div>
                <div>
                  <span>Plan de Estudio:</span>{' '}
                  <strong>
                    {selectedPlan
                      ? `${selectedPlan.nombre_plan} (${selectedPlan.codigo_resolucion})`
                      : activeTab === 'malla'
                        ? informeMalla?.plan_estudio.nombre_plan ?? '—'
                        : informeAvance?.plan_estudio.nombre_plan ?? '—'}
                  </strong>
                </div>
              </>
            )}

            {activeTab === 'avance' && (
              <div>
                <span>Estudiante:</span>{' '}
                <strong>
                  {informeAvance?.estudiante?.nombre_completo ??
                    selectedStudent?.nombre_completo ??
                    '—'}
                </strong>{' '}
                (CI:{' '}
                {informeAvance?.estudiante?.ci ?? selectedStudent?.ci ?? '—'})
              </div>
            )}

            {activeTab === 'oferta' && (
              <div>
                <span>Alcance:</span>{' '}
                <strong>
                  Todas las Facultades, Carreras, Planes de Estudio y Catálogo de
                  Asignaturas UAA
                </strong>
              </div>
            )}
          </div>

          {/* CONTENIDO TAB 1: MALLA CURRICULAR Y PRERREQUISITOS */}
          {activeTab === 'malla' && informeMalla && (
            <div className="report-body">
              <div className="report-kpi-grid">
                <div className="report-kpi">
                  <span>Semestres</span>
                  <strong>{informeMalla.resumen.total_semestres}</strong>
                </div>
                <div className="report-kpi">
                  <span>Total Materias</span>
                  <strong>{informeMalla.resumen.total_materias}</strong>
                </div>
                <div className="report-kpi">
                  <span>Obligatorias / Optativas</span>
                  <strong>
                    {informeMalla.resumen.total_obligatorias} /{' '}
                    {informeMalla.resumen.total_optativas}
                  </strong>
                </div>
                <div className="report-kpi">
                  <span>Créditos del Plan</span>
                  <strong>
                    {informeMalla.resumen.creditos_cargados}
                    {informeMalla.plan_estudio.total_creditos
                      ? ` / ${informeMalla.plan_estudio.total_creditos}`
                      : ''}
                  </strong>
                </div>
                <div className="report-kpi">
                  <span>Correlativas Directas</span>
                  <strong>{informeMalla.resumen.total_correlativas}</strong>
                </div>
                <div className="report-kpi">
                  <span>Req. Créditos Mín.</span>
                  <strong>
                    {informeMalla.resumen.total_requisitos_creditos}
                  </strong>
                </div>
                <div className="report-kpi">
                  <span>Alumnos cursando</span>
                  <strong>{informeMalla.resumen.alumnos_cursando ?? 0}</strong>
                </div>
              </div>

              <div className="table-wrap">
                <table className="data-table report-table">
                  <thead>
                    <tr>
                      <th>Sem.</th>
                      <th>Código</th>
                      <th>Asignatura</th>
                      <th>Tipo</th>
                      <th>Créditos</th>
                      <th>Pres. / Práct.</th>
                      <th>Cursando</th>
                      <th>Aprobados</th>
                      <th>Prerrequisitos Directos</th>
                      <th>Créd. Mín.</th>
                    </tr>
                  </thead>
                  <tbody>
                    {informeMalla.semestres.flatMap((sem) =>
                      sem.materias.map((m) => {
                        const cursando = m.alumnos_cursando ?? 0;
                        const aprobados = m.alumnos_aprobados ?? 0;
                        return (
                          <tr
                            key={`${sem.numero_semestre}-${m.plan_asignatura_id}-${m.codigo}`}
                          >
                            <td>
                              <strong>{sem.numero_semestre}°</strong>
                            </td>
                            <td>
                              <span className="code-chip">{m.codigo}</span>
                            </td>
                            <td>
                              <strong>{m.nombre}</strong>
                            </td>
                            <td>
                              <span
                                className={`badge ${
                                  m.tipo === 'OPTATIVA'
                                    ? 'badge--warning'
                                    : 'badge--neutral'
                                }`}
                              >
                                {m.tipo}
                              </span>
                            </td>
                            <td>{m.creditos}</td>
                            <td>
                              {m.horas_teoricas} / {m.horas_practicas}
                            </td>
                            <td>
                              <span
                                className={`badge ${
                                  cursando > 0
                                    ? 'badge--info'
                                    : 'badge--neutral'
                                }`}
                              >
                                {cursando}
                              </span>
                            </td>
                            <td>
                              <span
                                className={`badge ${
                                  aprobados > 0
                                    ? 'badge--success'
                                    : 'badge--neutral'
                                }`}
                              >
                                {aprobados}
                              </span>
                            </td>
                            <td>
                              {m.prerrequisitos.length > 0 ? (
                                <div className="report-prereq-list">
                                  {m.prerrequisitos.map((req, idx) => (
                                    <span
                                      key={idx}
                                      className="report-prereq-pill"
                                    >
                                      {req}
                                    </span>
                                  ))}
                                </div>
                              ) : (
                                <span className="report-muted">
                                  Sin correlativas
                                </span>
                              )}
                            </td>
                            <td>
                              {m.creditos_minimos !== null ? (
                                <strong>{m.creditos_minimos} cr.</strong>
                              ) : (
                                <span className="report-muted">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      }),
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CONTENIDO TAB 2: AVANCE CURRICULAR DEL ESTUDIANTE */}
          {activeTab === 'avance' && informeAvance && (
            <div className="report-body">
              <div className="report-progress-panel">
                <div className="report-progress-panel__header">
                  <span>Progreso general de la carrera</span>
                  <strong>
                    {informeAvance.resumen.porcentaje_avance.toFixed(1)}% (
                    {informeAvance.resumen.creditos_aprobados} de{' '}
                    {informeAvance.resumen.creditos_totales} créditos)
                  </strong>
                </div>
                <div className="malla-progress-bar">
                  <div
                    className="malla-progress-bar__fill"
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(0, informeAvance.resumen.porcentaje_avance),
                      )}%`,
                    }}
                  />
                </div>
              </div>

              <div className="report-kpi-grid">
                <div className="report-kpi">
                  <span>Créditos Aprobados</span>
                  <strong>
                    {informeAvance.resumen.creditos_aprobados} /{' '}
                    {informeAvance.resumen.creditos_totales}
                  </strong>
                </div>
                <div className="report-kpi">
                  <span>Créditos Pendientes</span>
                  <strong>{informeAvance.resumen.creditos_pendientes}</strong>
                </div>
                <div className="report-kpi">
                  <span>Aprobadas / Total</span>
                  <strong>
                    {informeAvance.resumen.materias_aprobadas} /{' '}
                    {informeAvance.resumen.materias_totales}
                  </strong>
                </div>
                <div className="report-kpi">
                  <span>Habilitadas</span>
                  <strong>{informeAvance.resumen.materias_habilitadas}</strong>
                </div>
                <div className="report-kpi">
                  <span>En Curso</span>
                  <strong>{informeAvance.resumen.materias_en_curso}</strong>
                </div>
                <div className="report-kpi">
                  <span>Bloqueadas</span>
                  <strong>{informeAvance.resumen.materias_bloqueadas}</strong>
                </div>
                {informeAvance.resumen.promedio_general !== null && (
                  <div className="report-kpi">
                    <span>Promedio General</span>
                    <strong>
                      {informeAvance.resumen.promedio_general.toFixed(2)}
                    </strong>
                  </div>
                )}
              </div>

              <div className="table-wrap">
                <table className="data-table report-table">
                  <thead>
                    <tr>
                      <th>Sem.</th>
                      <th>Código</th>
                      <th>Asignatura</th>
                      <th>Créditos</th>
                      <th>Estado</th>
                      <th>Período</th>
                      <th>Nota</th>
                      <th>Observaciones / Bloqueo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {informeAvance.detalle.map((item) => (
                      <tr key={`${item.plan_asignatura_id}-${item.codigo}`}>
                        <td>
                          <strong>{item.numero_semestre}°</strong>
                        </td>
                        <td>
                          <span className="code-chip">{item.codigo}</span>
                        </td>
                        <td>
                          <strong>{item.nombre}</strong>
                        </td>
                        <td>{item.creditos}</td>
                        <td>
                          <span
                            className={`malla-badge ${ESTADO_BADGE_CLASS[item.estado]}`}
                          >
                            {ESTADO_LABELS[item.estado]}
                          </span>
                        </td>
                        <td>{item.periodo ?? '—'}</td>
                        <td>
                          {item.nota !== null ? (
                            <strong>{item.nota}</strong>
                          ) : (
                            <span className="report-muted">—</span>
                          )}
                        </td>
                        <td>
                          {item.motivos_bloqueo.length > 0 ? (
                            <span className="report-block-text">
                              {item.motivos_bloqueo.join('; ')}
                            </span>
                          ) : (
                            <span className="report-muted">—</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* CONTENIDO TAB 3: RESUMEN DE OFERTA ACADÉMICA UAA */}
          {activeTab === 'oferta' && informeOferta && (
            <div className="report-body">
              <div className="report-kpi-grid">
                <div className="report-kpi">
                  <span>Facultades (Activas / Total)</span>
                  <strong>
                    {informeOferta.resumen.facultades_activas} /{' '}
                    {informeOferta.resumen.total_facultades}
                  </strong>
                </div>
                <div className="report-kpi">
                  <span>Carreras (Activas / Total)</span>
                  <strong>
                    {informeOferta.resumen.carreras_activas} /{' '}
                    {informeOferta.resumen.total_carreras}
                  </strong>
                </div>
                <div className="report-kpi">
                  <span>Planes (Vigentes / Total)</span>
                  <strong>
                    {informeOferta.resumen.planes_vigentes} /{' '}
                    {informeOferta.resumen.total_planes}
                  </strong>
                </div>
                <div className="report-kpi">
                  <span>Asignaturas en Catálogo</span>
                  <strong>
                    {informeOferta.resumen.asignaturas_activas} /{' '}
                    {informeOferta.resumen.total_asignaturas_catalogo}
                  </strong>
                </div>
                <div className="report-kpi">
                  <span>Inscriptos</span>
                  <strong>{informeOferta.resumen.inscriptos ?? 0}</strong>
                </div>
                <div className="report-kpi">
                  <span>Cursando</span>
                  <strong>
                    {informeOferta.resumen.cursando ??
                      informeOferta.resumen.alumnos_cursando ??
                      0}
                  </strong>
                </div>
                <div className="report-kpi">
                  <span>Finalizados</span>
                  <strong>{informeOferta.resumen.finalizados ?? 0}</strong>
                </div>
                <div className="report-kpi">
                  <span>Inactivos</span>
                  <strong>{informeOferta.resumen.inactivos ?? 0}</strong>
                </div>
              </div>

              <div className="table-wrap">
                <table className="data-table report-table">
                  <thead>
                    <tr>
                      <th>Código</th>
                      <th>Facultad</th>
                      <th>Estado</th>
                      <th>Carreras Activas / Total</th>
                      <th>Planes Vigentes / Total</th>
                      <th>Materias en Planes</th>
                      <th>Inscriptos</th>
                      <th>Cursando</th>
                      <th>Finalizados</th>
                      <th>Inactivos</th>
                    </tr>
                  </thead>
                  <tbody>
                    {informeOferta.facultades.map((fac) => {
                      const inscriptos = fac.inscriptos ?? 0;
                      const cursando = fac.cursando ?? fac.alumnos_cursando ?? 0;
                      const finalizados = fac.finalizados ?? 0;
                      const inactivos = fac.inactivos ?? 0;
                      return (
                        <tr key={fac.id}>
                          <td>
                            <span className="code-chip">{fac.codigo}</span>
                          </td>
                          <td>
                            <strong>{fac.nombre}</strong>
                            {fac.carreras.length > 0 && (
                              <div className="report-sublist">
                                {fac.carreras.map((c) => (
                                  <span
                                    key={c.id}
                                    className="report-sublist__item"
                                  >
                                    {c.codigo}: {c.nombre} (
                                    {c.duracion_semestres} sem.)
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td>
                            <span
                              className={`badge ${
                                fac.activo ? 'badge--success' : 'badge--neutral'
                              }`}
                            >
                              {fac.activo ? 'Activa' : 'Inactiva'}
                            </span>
                          </td>
                          <td>
                            <strong>{fac.carreras_activas}</strong> /{' '}
                            {fac.total_carreras}
                          </td>
                          <td>
                            <strong>{fac.planes_vigentes}</strong> /{' '}
                            {fac.total_planes}
                          </td>
                          <td>{fac.total_asignaturas_plan}</td>
                          <td>
                            <span
                              className={`badge ${
                                inscriptos > 0
                                  ? 'badge--primary'
                                  : 'badge--neutral'
                              }`}
                            >
                              {inscriptos}
                            </span>
                          </td>
                          <td>
                            <span
                              className={`badge ${
                                cursando > 0 ? 'badge--info' : 'badge--neutral'
                              }`}
                            >
                              {cursando}
                            </span>
                          </td>
                          <td>
                            <span
                              className={`badge ${
                                finalizados > 0
                                  ? 'badge--success'
                                  : 'badge--neutral'
                              }`}
                            >
                              {finalizados}
                            </span>
                          </td>
                          <td>
                            <span
                              className={`badge ${
                                inactivos > 0
                                  ? 'badge--warning'
                                  : 'badge--neutral'
                              }`}
                            >
                              {inactivos}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={3}>Totales Institucionales</td>
                      <td>
                        {informeOferta.resumen.carreras_activas} /{' '}
                        {informeOferta.resumen.total_carreras}
                      </td>
                      <td>
                        {informeOferta.resumen.planes_vigentes} /{' '}
                        {informeOferta.resumen.total_planes}
                      </td>
                      <td>
                        {informeOferta.facultades.reduce(
                          (acc, f) => acc + f.total_asignaturas_plan,
                          0,
                        )}
                      </td>
                      <td>{informeOferta.resumen.inscriptos ?? 0}</td>
                      <td>
                        {informeOferta.resumen.cursando ??
                          informeOferta.resumen.alumnos_cursando ??
                          0}
                      </td>
                      <td>{informeOferta.resumen.finalizados ?? 0}</td>
                      <td>{informeOferta.resumen.inactivos ?? 0}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          <footer className="report-footer">
            <span>
              Documento generado por el Software de Gestión de Malla Curricular
              — Universidad Autónoma de Asunción (UAA)
            </span>
            <span>Uso académico e institucional</span>
          </footer>
        </article>
      )}
    </div>
  );
}
