import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Layers,
  LayoutGrid,
  Pencil,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Modal } from '../components/Modal';
import { useAuth } from '../context/authContextStore';
import { useToast } from '../context/toastContextStore';
import { getErrorMessage } from '../services/api';
import {
  asignaturasService,
  carrerasService,
  planAsignaturasService,
  planesEstudioService,
} from '../services/endpoints';
import type {
  Asignatura,
  Carrera,
  PlanAsignatura,
  PlanEstudio,
  TipoPlanAsignatura,
} from '../types/models';
import { getPermissions } from '../utils/permissions';

interface EstructuraFormState {
  numero_semestre: string;
  orden: string;
  tipo: TipoPlanAsignatura;
  es_slot_optativa: boolean;
  asignatura_id: string;
}

const DEFAULT_FORM: EstructuraFormState = {
  numero_semestre: '1',
  orden: '1',
  tipo: 'OBLIGATORIA',
  es_slot_optativa: false,
  asignatura_id: '',
};

export function EstructuraSemestralPage() {
  const { usuario } = useAuth();
  const { canWriteAsignaturas: canWriteAcademic } = getPermissions(usuario);
  const [searchParams] = useSearchParams();
  const initialPlanIdParam = searchParams.get('planId');
  const pendingPlanIdRef = useRef<string | null>(
    initialPlanIdParam && /^\d+$/.test(initialPlanIdParam)
      ? initialPlanIdParam
      : null,
  );

  const toast = useToast();

  const [carreras, setCarreras] = useState<Carrera[]>([]);
  const [planes, setPlanes] = useState<PlanEstudio[]>([]);
  const [asignaturas, setAsignaturas] = useState<Asignatura[]>([]);
  const [items, setItems] = useState<PlanAsignatura[]>([]);

  const [selectedCarreraId, setSelectedCarreraId] = useState<string>('');
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');

  const [loadingInit, setLoadingInit] = useState(true);
  const [loadingPlanes, setLoadingPlanes] = useState(false);
  const [loadingItems, setLoadingItems] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<PlanAsignatura | null>(null);
  const [form, setForm] = useState<EstructuraFormState>(DEFAULT_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<PlanAsignatura | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      try {
        const [carrerasData, asignaturasData, allPlanesData] =
          await Promise.all([
            carrerasService.getAll(),
            asignaturasService.getAll(),
            pendingPlanIdRef.current
              ? planesEstudioService.getAll()
              : Promise.resolve<PlanEstudio[]>([]),
          ]);
        if (!mounted) return;
        setCarreras(carrerasData);
        setAsignaturas(asignaturasData);

        if (pendingPlanIdRef.current) {
          const targetPlan = allPlanesData.find(
            (p) => String(p.id) === pendingPlanIdRef.current,
          );
          if (targetPlan) {
            setLoadingPlanes(true);
            setSelectedCarreraId(String(targetPlan.carrera_id));
            return;
          }
          pendingPlanIdRef.current = null;
        }

        if (carrerasData.length > 0) {
          setLoadingPlanes(true);
          setSelectedCarreraId(String(carrerasData[0].id));
        }
      } catch (err) {
        if (mounted) {
          toast.error(
            getErrorMessage(
              err,
              'No se pudieron cargar las carreras y asignaturas.',
            ),
          );
        }
      } finally {
        if (mounted) setLoadingInit(false);
      }
    };
    void init();
    return () => {
      mounted = false;
    };
  }, [toast]);

  useEffect(() => {
    if (!selectedCarreraId) {
      return;
    }

    let mounted = true;
    const loadPlanes = async () => {
      try {
        const data = await planesEstudioService.getAll(
          Number(selectedCarreraId),
        );
        if (!mounted) return;
        setPlanes(data);
        if (data.length > 0) {
          const targetFromUrl = pendingPlanIdRef.current
            ? data.find((p) => String(p.id) === pendingPlanIdRef.current)
            : undefined;
          pendingPlanIdRef.current = null;
          const chosen =
            targetFromUrl ?? data.find((p) => p.vigente) ?? data[0];
          setLoadingItems(true);
          setSelectedPlanId(String(chosen.id));
        } else {
          pendingPlanIdRef.current = null;
          setSelectedPlanId('');
          setItems([]);
        }
      } catch (err) {
        if (mounted) {
          toast.error(
            getErrorMessage(
              err,
              'No se pudieron cargar los planes de la carrera.',
            ),
          );
          setPlanes([]);
          setSelectedPlanId('');
          setItems([]);
        }
      } finally {
        if (mounted) setLoadingPlanes(false);
      }
    };

    void loadPlanes();
    return () => {
      mounted = false;
    };
  }, [selectedCarreraId, toast]);

  const loadPlanAsignaturas = useCallback(
    async (planIdStr: string) => {
      if (!planIdStr) {
        setItems([]);
        return;
      }
      setLoadingItems(true);
      try {
        const data = await planAsignaturasService.getAll(Number(planIdStr));
        setItems(data);
      } catch (err) {
        toast.error(
          getErrorMessage(
            err,
            'No se pudo cargar la estructura semestral del plan.',
          ),
        );
      } finally {
        setLoadingItems(false);
      }
    },
    [toast],
  );

  useEffect(() => {
    if (!selectedPlanId) {
      return;
    }
    let mounted = true;
    const fetchItems = async () => {
      try {
        const data = await planAsignaturasService.getAll(
          Number(selectedPlanId),
        );
        if (mounted) setItems(data);
      } catch (err) {
        if (mounted) {
          toast.error(
            getErrorMessage(
              err,
              'No se pudo cargar la estructura semestral del plan.',
            ),
          );
        }
      } finally {
        if (mounted) setLoadingItems(false);
      }
    };
    void fetchItems();
    return () => {
      mounted = false;
    };
  }, [selectedPlanId, toast]);

  const selectedCarrera = useMemo(
    () => carreras.find((c) => String(c.id) === selectedCarreraId) ?? null,
    [carreras, selectedCarreraId],
  );

  const selectedPlan = useMemo(
    () => planes.find((p) => String(p.id) === selectedPlanId) ?? null,
    [planes, selectedPlanId],
  );

  const semestresAgrupados = useMemo(() => {
    const map = new Map<number, PlanAsignatura[]>();
    for (const item of items) {
      const list = map.get(item.numero_semestre) ?? [];
      list.push(item);
      map.set(item.numero_semestre, list);
    }

    return Array.from(map.entries())
      .sort(([semA], [semB]) => semA - semB)
      .map(([semestre, materias]) => ({
        semestre,
        materias: [...materias].sort(
          (a, b) => a.orden - b.orden || a.id - b.id,
        ),
      }));
  }, [items]);

  const summary = useMemo(() => {
    let obligatorias = 0;
    let optativas = 0;
    let creditosCargados = 0;

    for (const item of items) {
      if (item.tipo === 'OBLIGATORIA') obligatorias += 1;
      else optativas += 1;
      if (item.asignatura) {
        creditosCargados += item.asignatura.creditos;
      }
    }

    return {
      total: items.length,
      obligatorias,
      optativas,
      creditosCargados,
      semestresConMaterias: semestresAgrupados.length,
    };
  }, [items, semestresAgrupados.length]);

  const getNextOrdenForSemestre = (semestre: number): number => {
    const existing = items.filter((i) => i.numero_semestre === semestre);
    if (existing.length === 0) return 1;
    return Math.max(...existing.map((i) => i.orden)) + 1;
  };

  const openCreate = (presetSemestre?: number) => {
    if (!selectedPlanId) {
      toast.warning('Seleccione primero una carrera y un plan de estudio.');
      return;
    }
    const targetSem = presetSemestre ?? 1;
    setEditing(null);
    setForm({
      numero_semestre: String(targetSem),
      orden: String(getNextOrdenForSemestre(targetSem)),
      tipo: 'OBLIGATORIA',
      es_slot_optativa: false,
      asignatura_id: asignaturas[0] ? String(asignaturas[0].id) : '',
    });
    setModalOpen(true);
  };

  const openEdit = (item: PlanAsignatura) => {
    setEditing(item);
    setForm({
      numero_semestre: String(item.numero_semestre),
      orden: String(item.orden),
      tipo: item.tipo,
      es_slot_optativa: item.asignatura_id === null,
      asignatura_id: item.asignatura_id ? String(item.asignatura_id) : '',
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedPlanId) {
      toast.warning('Debe seleccionar un plan de estudio.');
      return;
    }

    const numeroSemestre = Number(form.numero_semestre);
    const orden = Number(form.orden);

    if (!Number.isInteger(numeroSemestre) || numeroSemestre < 1) {
      toast.warning(
        'El número de semestre debe ser un entero mayor o igual a 1.',
      );
      return;
    }

    if (!Number.isInteger(orden) || orden < 1) {
      toast.warning('El orden dentro del semestre debe ser mayor o igual a 1.');
      return;
    }

    if (!form.es_slot_optativa && !form.asignatura_id) {
      toast.warning(
        'Seleccione una asignatura del catálogo o marque "Slot de Optativa sin asignatura fija".',
      );
      return;
    }

    const tipoFinal: TipoPlanAsignatura = form.es_slot_optativa
      ? 'OPTATIVA'
      : form.tipo;
    const asignaturaIdFinal = form.es_slot_optativa
      ? null
      : Number(form.asignatura_id);

    setSaving(true);
    try {
      const payload = {
        plan_estudio_id: Number(selectedPlanId),
        numero_semestre: numeroSemestre,
        tipo: tipoFinal,
        orden,
        asignatura_id: asignaturaIdFinal,
      };

      if (editing) {
        await planAsignaturasService.update(editing.id, payload);
        toast.success('Registro de estructura semestral actualizado.');
      } else {
        await planAsignaturasService.create(payload);
        toast.success(
          form.es_slot_optativa
            ? `Slot de optativa agregado al Semestre ${numeroSemestre}.`
            : `Asignatura agregada al Semestre ${numeroSemestre}.`,
        );
      }

      setModalOpen(false);
      await loadPlanAsignaturas(selectedPlanId);
    } catch (err) {
      toast.error(
        getErrorMessage(err, 'No se pudo guardar en la estructura semestral.'),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await planAsignaturasService.remove(deleteTarget.id);
      toast.success('Elemento quitado del plan de estudios correctamente.');
      setDeleteTarget(null);
      await loadPlanAsignaturas(selectedPlanId);
    } catch (err) {
      toast.error(
        getErrorMessage(err, 'No se pudo quitar el elemento del plan.'),
      );
    } finally {
      setDeleting(false);
    }
  };

  const getItemLabel = (item: PlanAsignatura | null): string => {
    if (!item) return '';
    if (item.asignatura) {
      return `${item.asignatura.codigo} — ${item.asignatura.nombre}`;
    }
    return `Slot Optativa (Semestre ${item.numero_semestre}, Orden #${item.orden})`;
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Estructura Semestral</h1>
          <p className="page-header__subtitle">
            Organización visual de materias y slots optativos por semestre para
            cada Plan de Estudio.
          </p>
        </div>
        <div className="page-header__actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => void loadPlanAsignaturas(selectedPlanId)}
            disabled={loadingItems || !selectedPlanId}
          >
            <RefreshCw size={16} />
            <span>Actualizar</span>
          </button>
          {canWriteAcademic && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => openCreate()}
              disabled={!selectedPlanId}
            >
              <Plus size={16} />
              <span>Agregar al Plan</span>
            </button>
          )}
        </div>
      </div>

      <section className="card selector-panel">
        <div className="form-group">
          <label className="form-label" htmlFor="est-carrera">
            1. Seleccione la Carrera
          </label>
          <select
            id="est-carrera"
            className="form-control"
            value={selectedCarreraId}
            onChange={(e) => {
              const nextCarrera = e.target.value;
              setSelectedCarreraId(nextCarrera);
              if (!nextCarrera) {
                setPlanes([]);
                setSelectedPlanId('');
                setItems([]);
              } else {
                setLoadingPlanes(true);
              }
            }}
            disabled={loadingInit}
          >
            {loadingInit ? (
              <option value="">Cargando carreras...</option>
            ) : carreras.length === 0 ? (
              <option value="">No hay carreras registradas</option>
            ) : (
              carreras.map((c) => (
                <option key={c.id} value={String(c.id)}>
                  {c.codigo} — {c.nombre}
                </option>
              ))
            )}
          </select>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="est-plan">
            2. Seleccione el Plan de Estudio
          </label>
          <select
            id="est-plan"
            className="form-control"
            value={selectedPlanId}
            onChange={(e) => {
              const nextPlan = e.target.value;
              setSelectedPlanId(nextPlan);
              if (!nextPlan) {
                setItems([]);
              } else {
                setLoadingItems(true);
              }
            }}
            disabled={loadingInit || loadingPlanes || planes.length === 0}
          >
            {loadingPlanes ? (
              <option value="">Cargando planes...</option>
            ) : planes.length === 0 ? (
              <option value="">Esta carrera no tiene planes de estudio</option>
            ) : (
              planes.map((p) => (
                <option key={p.id} value={String(p.id)}>
                  {p.nombre_plan} ({p.codigo_resolucion} · {p.anio_vigencia})
                  {p.vigente ? ' — Vigente' : ''}
                </option>
              ))
            )}
          </select>
        </div>
      </section>

      {selectedPlan && (
        <section className="plan-summary-bar">
          <div>
            <div className="plan-summary-bar__title">
              {selectedCarrera?.nombre} · {selectedPlan.nombre_plan}
            </div>
            <div className="plan-summary-bar__sub">
              Resolución: {selectedPlan.codigo_resolucion} · Año de vigencia:{' '}
              {selectedPlan.anio_vigencia} · Duración referencial:{' '}
              {selectedCarrera?.duracion_semestres ?? '—'} semestres
            </div>
          </div>

          <div className="plan-summary-bar__kpis">
            <div className="plan-kpi">
              <div className="plan-kpi__value">
                {summary.semestresConMaterias}
              </div>
              <div className="plan-kpi__label">Semestres</div>
            </div>
            <div className="plan-kpi">
              <div className="plan-kpi__value">{summary.total}</div>
              <div className="plan-kpi__label">Espacios</div>
            </div>
            <div className="plan-kpi">
              <div className="plan-kpi__value">{summary.obligatorias}</div>
              <div className="plan-kpi__label">Obligatorias</div>
            </div>
            <div className="plan-kpi">
              <div className="plan-kpi__value">{summary.optativas}</div>
              <div className="plan-kpi__label">Optativas</div>
            </div>
            <div className="plan-kpi">
              <div className="plan-kpi__value">
                {summary.creditosCargados} / {selectedPlan.total_creditos}
              </div>
              <div className="plan-kpi__label">Créditos</div>
            </div>
          </div>
        </section>
      )}

      {loadingInit || loadingPlanes || loadingItems ? (
        <div className="card">
          <div className="state-box">
            <div className="spinner" />
            <span>Cargando estructura semestral...</span>
          </div>
        </div>
      ) : !selectedPlan ? (
        <div className="card">
          <div className="state-box">
            <div className="state-box__icon">
              <Layers size={24} />
            </div>
            <div className="state-box__title">
              Seleccione un Plan de Estudio
            </div>
            <p className="state-box__desc">
              Elija una carrera con al menos un plan de estudio registrado para
              visualizar su malla semestral.
            </p>
          </div>
        </div>
      ) : semestresAgrupados.length === 0 ? (
        <div className="card">
          <div className="state-box">
            <div className="state-box__icon">
              <LayoutGrid size={24} />
            </div>
            <div className="state-box__title">
              Este plan aún no tiene asignaturas cargadas
            </div>
            <p className="state-box__desc">
              {canWriteAcademic
                ? 'Comience agregando la primera asignatura obligatoria o un slot de materia optativa para construir la malla semestral.'
                : 'Aún no se registraron asignaturas para este plan de estudio.'}
            </p>
            {canWriteAcademic && (
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => openCreate(1)}
              >
                <Plus size={16} />
                <span>Agregar al Semestre 1</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <section
          className="semesters-grid"
          aria-label="Malla curricular agrupada por semestre"
        >
          {semestresAgrupados.map(({ semestre, materias }) => {
            const semCreditos = materias.reduce(
              (acc, item) => acc + (item.asignatura?.creditos ?? 0),
              0,
            );

            return (
              <article key={semestre} className="semester-column">
                <header className="semester-column__header">
                  <div>
                    <h2 className="semester-column__title">
                      Semestre {semestre}
                    </h2>
                    <div className="semester-column__meta">
                      {materias.length}{' '}
                      {materias.length === 1 ? 'espacio' : 'espacios'} ·{' '}
                      {semCreditos} créditos
                    </div>
                  </div>
                  {canWriteAcademic && (
                    <button
                      type="button"
                      className="semester-column__add-btn"
                      onClick={() => openCreate(semestre)}
                      title={`Agregar materia al Semestre ${semestre}`}
                    >
                      <Plus size={14} />
                      <span>Agregar</span>
                    </button>
                  )}
                </header>

                <div className="semester-column__list">
                  {materias.map((item) => {
                    const isSlot = item.asignatura === null;
                    const isOptativa = item.tipo === 'OPTATIVA';
                    const cardClass = isSlot
                      ? 'subject-card subject-card--slot'
                      : isOptativa
                        ? 'subject-card subject-card--optativa'
                        : 'subject-card';

                    return (
                      <div key={item.id} className={cardClass}>
                        <div className="subject-card__top">
                          {item.asignatura ? (
                            <span className="code-chip">
                              {item.asignatura.codigo}
                            </span>
                          ) : (
                            <span className="badge badge--warning">
                              <Sparkles size={12} />
                              <span>SLOT OPTATIVA</span>
                            </span>
                          )}
                          <span className="subject-card__order">
                            Orden #{item.orden}
                          </span>
                        </div>

                        <div className="subject-card__name">
                          {item.asignatura
                            ? item.asignatura.nombre
                            : 'Espacio para Materia Optativa / Electiva'}
                        </div>

                        {item.asignatura ? (
                          <div className="subject-card__details">
                            <span className="subject-card__detail-chip">
                              Pres.: {item.asignatura.horas_teoricas}
                            </span>
                            <span className="subject-card__detail-chip">
                              Práct.: {item.asignatura.horas_practicas}
                            </span>
                            <span className="subject-card__detail-chip">
                              <strong>Total: {item.asignatura.creditos}</strong>{' '}
                              cr.
                            </span>
                          </div>
                        ) : (
                          <div className="subject-card__details">
                            <span className="subject-card__detail-chip">
                              Sin asignatura fija asignada
                            </span>
                          </div>
                        )}

                        <div className="subject-card__footer">
                          <span
                            className={`badge ${
                              isOptativa ? 'badge--warning' : 'badge--primary'
                            }`}
                          >
                            {item.tipo}
                          </span>
                          {canWriteAcademic && (
                            <div className="table-actions">
                              <button
                                type="button"
                                className="btn-icon btn-icon--edit"
                                onClick={() => openEdit(item)}
                                title="Editar ubicación, orden o tipo"
                                aria-label="Editar materia en el plan"
                              >
                                <Pencil size={14} />
                              </button>
                              <button
                                type="button"
                                className="btn-icon btn-icon--delete"
                                onClick={() => setDeleteTarget(item)}
                                title="Quitar del plan"
                                aria-label="Quitar materia del plan"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}
        </section>
      )}

      {canWriteAcademic && (
        <>
          <Modal
            isOpen={modalOpen}
            title={
              editing
                ? 'Editar Materia en el Plan'
                : 'Agregar Asignatura / Slot al Plan'
            }
            subtitle={
              selectedPlan
                ? `${selectedCarrera?.nombre ?? ''} — ${selectedPlan.nombre_plan}`
                : undefined
            }
            onClose={() => !saving && setModalOpen(false)}
            footer={
              <>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => setModalOpen(false)}
                  disabled={saving}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  form="estructura-form"
                  className="btn btn--primary"
                  disabled={saving}
                >
                  {saving
                    ? 'Guardando...'
                    : editing
                      ? 'Guardar Cambios'
                      : 'Agregar al Plan'}
                </button>
              </>
            }
          >
            <form
              id="estructura-form"
              className="form-grid"
              onSubmit={handleSubmit}
            >
              <div className="form-group">
                <label className="form-label" htmlFor="est-semestre">
                  Número de Semestre <span className="form-label__req">*</span>
                </label>
                <input
                  id="est-semestre"
                  type="number"
                  min={1}
                  max={20}
                  step={1}
                  className="form-control"
                  value={form.numero_semestre}
                  onChange={(e) => {
                    const val = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      numero_semestre: val,
                      orden:
                        !editing && Number(val) >= 1
                          ? String(getNextOrdenForSemestre(Number(val)))
                          : prev.orden,
                    }));
                  }}
                  required
                />
                {selectedCarrera && (
                  <span className="form-hint">
                    Duración de la carrera: {selectedCarrera.duracion_semestres}{' '}
                    semestres.
                  </span>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="est-orden">
                  Orden en el Semestre <span className="form-label__req">*</span>
                </label>
                <input
                  id="est-orden"
                  type="number"
                  min={1}
                  step={1}
                  className="form-control"
                  value={form.orden}
                  onChange={(e) => setForm({ ...form, orden: e.target.value })}
                  required
                />
                <span className="form-hint">
                  Posición vertical dentro del semestre.
                </span>
              </div>

              <div className="form-group form-group--full">
                <label className="form-label" htmlFor="est-tipo">
                  Tipo en el Plan <span className="form-label__req">*</span>
                </label>
                <select
                  id="est-tipo"
                  className="form-control"
                  value={form.tipo}
                  onChange={(e) => {
                    const nextTipo = e.target.value as TipoPlanAsignatura;
                    setForm((prev) => ({
                      ...prev,
                      tipo: nextTipo,
                      es_slot_optativa:
                        nextTipo === 'OBLIGATORIA'
                          ? false
                          : prev.es_slot_optativa,
                    }));
                  }}
                >
                  <option value="OBLIGATORIA">OBLIGATORIA</option>
                  <option value="OPTATIVA">OPTATIVA</option>
                </select>
              </div>

              <div className="form-group form-group--full">
                <label className="form-checkbox">
                  <input
                    type="checkbox"
                    checked={form.es_slot_optativa}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setForm((prev) => ({
                        ...prev,
                        es_slot_optativa: checked,
                        tipo: checked ? 'OPTATIVA' : prev.tipo,
                        asignatura_id: checked
                          ? ''
                          : prev.asignatura_id ||
                            (asignaturas[0] ? String(asignaturas[0].id) : ''),
                      }));
                    }}
                  />
                  <span>
                    Slot de OPTATIVA sin asignatura fija (espacio libre para
                    electiva)
                  </span>
                </label>
              </div>

              {!form.es_slot_optativa && (
                <div className="form-group form-group--full">
                  <label className="form-label" htmlFor="est-asignatura">
                    Asignatura del Catálogo{' '}
                    <span className="form-label__req">*</span>
                  </label>
                  <select
                    id="est-asignatura"
                    className="form-control"
                    value={form.asignatura_id}
                    onChange={(e) =>
                      setForm({ ...form, asignatura_id: e.target.value })
                    }
                    required
                  >
                    <option value="">Seleccione una asignatura...</option>
                    {asignaturas.map((a) => (
                      <option key={a.id} value={String(a.id)}>
                        {a.codigo} — {a.nombre} (Total: {a.creditos} cr. ·
                        Pres.: {a.horas_teoricas} / Práct.: {a.horas_practicas})
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </form>
          </Modal>

          <ConfirmDialog
            isOpen={Boolean(deleteTarget)}
            title="Quitar materia del Plan de Estudio"
            message={`¿Está seguro de que desea quitar "${getItemLabel(deleteTarget)}" del Semestre ${deleteTarget?.numero_semestre ?? ''}? La asignatura permanecerá en el catálogo maestro.`}
            confirmLabel="Sí, quitar"
            loading={deleting}
            onConfirm={() => void handleDelete()}
            onCancel={() => setDeleteTarget(null)}
          />
        </>
      )}
    </div>
  );
}
