
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  BookMarked,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Modal } from '../components/Modal';
import { useAuth } from '../context/authContextStore';
import { useToast } from '../context/toastContextStore';
import {
  correlativasService,
  planAsignaturasService,
  planesEstudioService,
} from '../services/endpoints';
import { getUserPermissions } from '../utils/permissions';
import type {
  Correlativa,
  PlanAsignatura,
  PlanEstudio,
} from '../types/models';

interface PrerrequisitoForm {
  asignaturaId: string;
  prerrequisitoId: string;
}

const emptyForm: PrerrequisitoForm = {
  asignaturaId: '',
  prerrequisitoId: '',
};

function nombreAsignatura(item: PlanAsignatura): string {
  if (!item.asignatura) {
    return 'Asignatura no disponible';
  }

  return `${item.asignatura.codigo} - ${item.asignatura.nombre}`;
}

export function PrerrequisitosPage() {
  const { usuario } = useAuth();
  const { canWriteAcademic } = getUserPermissions(usuario);
  const toast = useToast();

  const [planes, setPlanes] = useState<PlanEstudio[]>([]);
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(null);
  const [planAsignaturas, setPlanAsignaturas] = useState<PlanAsignatura[]>([]);
  const [items, setItems] = useState<Correlativa[]>([]);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Correlativa | null>(null);
  const [form, setForm] = useState<PrerrequisitoForm>(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<Correlativa | null>(null);
  const [errorMessage, setErrorMessage] = useState('');

  // Cargar los planes de estudio disponibles.
  useEffect(() => {
    let active = true;

    const cargarPlanes = async () => {
      try {
        const data = await planesEstudioService.getAll();

        if (active) {
          setPlanes(data);

          if (data.length > 0) {
            setSelectedPlanId(data[0].id);
          }
        }
      } catch (error) {
        console.error('Error al cargar los planes de estudio:', error);

        if (active) {
          setErrorMessage(
            'No se pudieron cargar los planes de estudio. Verifique la conexión con el servidor.',
          );
        }
      }
    };

    void cargarPlanes();

    return () => {
      active = false;
    };
  }, []);

  // Cargar materias y correlativas del plan seleccionado.
  useEffect(() => {
    if (selectedPlanId === null) {
      return;
    }

    let active = true;

    const cargarDatos = async () => {
      try {
        const [materias, correlativas] = await Promise.all([
          planAsignaturasService.getAll(selectedPlanId),
          correlativasService.getAll(selectedPlanId),
        ]);

        if (active) {
          setPlanAsignaturas(materias);
          setItems(correlativas);
          setErrorMessage('');
        }
      } catch (error) {
        console.error('Error al cargar los prerrequisitos:', error);

        if (active) {
          setItems([]);
          setPlanAsignaturas([]);
          setErrorMessage(
            'No se pudieron cargar las relaciones de prerrequisitos. Verifique que el backend esté funcionando y que haya iniciado sesión.',
          );
        }
      }
    };

    void cargarDatos();

    return () => {
      active = false;
    };
  }, [selectedPlanId]);

  // Excluir espacios optativos que todavía no tienen una asignatura.
  const materiasDisponibles = useMemo(
    () => planAsignaturas.filter((item) => item.asignatura !== null),
    [planAsignaturas],
  );

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return items.filter((item) => {
      const asignatura = item.plan_asignatura?.asignatura;
      const requisito = item.requisito?.asignatura;

      const valores = [
        asignatura?.codigo ?? '',
        asignatura?.nombre ?? '',
        requisito?.codigo ?? '',
        requisito?.nombre ?? '',
      ];

      return valores.some((value) =>
        value.toLowerCase().includes(query),
      );
    });
  }, [items, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (item: Correlativa) => {
    setEditing(item);
    setForm({
      asignaturaId: String(item.plan_asignatura_id),
      prerrequisitoId: String(item.requisito_plan_asignatura_id),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (selectedPlanId === null) {
      toast.warning('Seleccione un plan de estudio.');
      return;
    }

    const asignaturaId = Number(form.asignaturaId);
    const prerrequisitoId = Number(form.prerrequisitoId);

    if (!asignaturaId || !prerrequisitoId) {
      toast.warning('Seleccione la asignatura y su prerrequisito.');
      return;
    }

    if (asignaturaId === prerrequisitoId) {
      toast.warning(
        'Una asignatura no puede ser su propio prerrequisito.',
      );
      return;
    }

    const duplicate = items.some(
      (item) =>
        item.id !== editing?.id &&
        item.plan_asignatura_id === asignaturaId &&
        item.requisito_plan_asignatura_id === prerrequisitoId,
    );

    if (duplicate) {
      toast.warning('Esta relación de prerrequisito ya existe.');
      return;
    }

    try {
      const payload = {
        plan_asignatura_id: asignaturaId,
        requisito_plan_asignatura_id: prerrequisitoId,
      };

      if (editing) {
        await correlativasService.update(editing.id, payload);
      } else {
        await correlativasService.create(payload);
      }

      const actualizadas = await correlativasService.getAll(selectedPlanId);
      setItems(actualizadas);

      toast.success(
        editing
          ? 'Prerrequisito actualizado correctamente.'
          : 'Prerrequisito agregado correctamente.',
      );

      setModalOpen(false);
      setEditing(null);
      setForm(emptyForm);
    } catch (error) {
      console.error('Error al guardar el prerrequisito:', error);
      toast.warning(
        'No se pudo guardar el prerrequisito. Verifique los datos y sus permisos.',
      );
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || selectedPlanId === null) {
      return;
    }

    try {
      await correlativasService.remove(deleteTarget.id);

      const actualizadas = await correlativasService.getAll(selectedPlanId);
      setItems(actualizadas);

      toast.success('Prerrequisito eliminado correctamente.');
      setDeleteTarget(null);
    } catch (error) {
      console.error('Error al eliminar el prerrequisito:', error);
      toast.warning(
        'No se pudo eliminar el prerrequisito. Verifique sus permisos.',
      );
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">
            Matriz de Prerrequisitos
          </h1>

          <p className="page-header__subtitle">
            Administración de las relaciones de prerrequisitos entre
            asignaturas.
          </p>
        </div>

        {canWriteAcademic && (
          <div className="page-header__actions">
            <button
              type="button"
              className="btn btn--primary"
              onClick={openCreate}
              disabled={selectedPlanId === null || materiasDisponibles.length < 2}
            >
              <Plus size={16} />
              <span>Nuevo Prerrequisito</span>
            </button>
          </div>
        )}
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar__filters">
            <div className="search-input-wrap">
              <Search
                size={16}
                className="search-input-wrap__icon"
              />

              <input
                type="text"
                className="form-control"
                placeholder="Buscar por código o nombre de asignatura..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <select
              className="form-control"
              value={selectedPlanId ?? ''}
              onChange={(event) => {
                const value = event.target.value;
                setSelectedPlanId(value ? Number(value) : null);
                setSearch('');
                setModalOpen(false);
              }}
              aria-label="Seleccionar plan de estudio"
            >
              <option value="">Seleccione un plan de estudio</option>

              {planes.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  Plan de estudio #{plan.id}
                </option>
              ))}
            </select>
          </div>

          <span className="toolbar__meta">
            Mostrando {filtered.length} de {items.length} relaciones
          </span>
        </div>

        {errorMessage ? (
          <div className="state-box">
            <div className="state-box__icon">
              <BookMarked size={24} />
            </div>

            <div className="state-box__title">
              No se pudieron cargar los datos
            </div>

            <p className="state-box__desc">
              {errorMessage}
            </p>
          </div>
        ) : selectedPlanId === null ? (
          <div className="state-box">
            <div className="state-box__icon">
              <BookMarked size={24} />
            </div>

            <div className="state-box__title">
              No hay planes de estudio disponibles
            </div>

            <p className="state-box__desc">
              Primero debe registrar un plan de estudio para administrar
              sus prerrequisitos.
            </p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="state-box">
            <div className="state-box__icon">
              <BookMarked size={24} />
            </div>

            <div className="state-box__title">
              No se encontraron prerrequisitos
            </div>

            <p className="state-box__desc">
              No hay relaciones que coincidan con la búsqueda para este
              plan de estudio.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Asignatura</th>
                  <th>Prerrequisito</th>

                  {canWriteAcademic && (
                    <th style={{ width: 120, textAlign: 'right' }}>
                      Acciones
                    </th>
                  )}
                </tr>
              </thead>

              <tbody>
                {filtered.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <span className="code-chip">
                        {item.plan_asignatura?.asignatura?.codigo ?? '—'}
                      </span>
                    </td>

                    <td>
                      <strong>
                        {item.plan_asignatura?.asignatura?.nombre ??
                          'Asignatura no disponible'}
                      </strong>
                    </td>

                    <td>
                      <span className="code-chip">
                        {item.requisito?.asignatura?.codigo ?? '—'}
                      </span>

                      <div>
                        {item.requisito?.asignatura?.nombre ??
                          'Asignatura no disponible'}
                      </div>
                    </td>

                    {canWriteAcademic && (
                      <td style={{ textAlign: 'right' }}>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn-icon btn-icon--edit"
                            onClick={() => openEdit(item)}
                            title="Editar prerrequisito"
                            aria-label="Editar prerrequisito"
                          >
                            <Pencil size={15} />
                          </button>

                          <button
                            type="button"
                            className="btn-icon btn-icon--delete"
                            onClick={() => setDeleteTarget(item)}
                            title="Eliminar prerrequisito"
                            aria-label="Eliminar prerrequisito"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {canWriteAcademic && (
        <>
          <Modal
            isOpen={modalOpen}
            title={
              editing
                ? 'Editar Prerrequisito'
                : 'Nuevo Prerrequisito'
            }
            subtitle="Indique la asignatura y la materia que debe aprobarse previamente."
            onClose={() => {
              setModalOpen(false);
              setEditing(null);
              setForm(emptyForm);
            }}
            footer={
              <>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => {
                    setModalOpen(false);
                    setEditing(null);
                    setForm(emptyForm);
                  }}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  form="prerrequisito-form"
                  className="btn btn--primary"
                >
                  {editing ? 'Actualizar' : 'Guardar'}
                </button>
              </>
            }
          >
            <form
              id="prerrequisito-form"
              className="form-grid"
              onSubmit={handleSubmit}
            >
              <div className="form-group form-group--full">
                <label
                  className="form-label"
                  htmlFor="asignatura-codigo"
                >
                  Asignatura
                </label>

                <select
                  id="asignatura-codigo"
                  className="form-control"
                  value={form.asignaturaId}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      asignaturaId: event.target.value,
                    }))
                  }
                  required
                >
                  <option value="">Seleccione la asignatura</option>

                  {materiasDisponibles.map((materia) => (
                    <option key={materia.id} value={materia.id}>
                      {nombreAsignatura(materia)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-group form-group--full">
                <label
                  className="form-label"
                  htmlFor="prerrequisito-codigo"
                >
                  Prerrequisito
                </label>

                <select
                  id="prerrequisito-codigo"
                  className="form-control"
                  value={form.prerrequisitoId}
                  onChange={(event) =>
                    setForm((previous) => ({
                      ...previous,
                      prerrequisitoId: event.target.value,
                    }))
                  }
                  required
                >
                  <option value="">Seleccione el prerrequisito</option>

                  {materiasDisponibles
                    .filter(
                      (materia) =>
                        materia.id !== Number(form.asignaturaId),
                    )
                    .map((materia) => (
                      <option key={materia.id} value={materia.id}>
                        {nombreAsignatura(materia)}
                      </option>
                    ))}
                </select>

                <span className="form-hint">
                  La asignatura indicada debe aprobarse antes de cursar
                  la materia principal.
                </span>
              </div>
            </form>
          </Modal>

          <ConfirmDialog
            isOpen={Boolean(deleteTarget)}
            title="Confirmar eliminación"
            message={`¿Está seguro de eliminar la relación entre ${
              deleteTarget?.plan_asignatura?.asignatura?.codigo ?? ''
            } y ${
              deleteTarget?.requisito?.asignatura?.codigo ?? ''
            }?`}
            onConfirm={handleDelete}
            onCancel={() => setDeleteTarget(null)}
          />
        </>
      )}
    </div>
  );
}
