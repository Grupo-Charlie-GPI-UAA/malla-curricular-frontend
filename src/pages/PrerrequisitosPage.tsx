
import { useMemo, useState, type FormEvent } from 'react';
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
import { getUserPermissions } from '../utils/permissions';
import type {
  Prerrequisito,
  PrerrequisitoForm,
} from '../types/models';

// Datos de ejemplo para visualizar el módulo.
// Se reemplazarán por los datos del backend cuando esté integrado.
const initialData: Prerrequisito[] = [
  {
    id: 1,
    asignaturaCodigo: 'INF101',
    asignaturaNombre: 'Introducción a la Informática',
    prerrequisitoCodigo: 'MAT101',
    prerrequisitoNombre: 'Matemática Básica',
  },
  {
    id: 2,
    asignaturaCodigo: 'INF202',
    asignaturaNombre: 'Programación II',
    prerrequisitoCodigo: 'INF101',
    prerrequisitoNombre: 'Introducción a la Informática',
  },
  {
    id: 3,
    asignaturaCodigo: 'INF203',
    asignaturaNombre: 'Estructuras de Datos',
    prerrequisitoCodigo: 'INF202',
    prerrequisitoNombre: 'Programación II',
  },
  {
    id: 4,
    asignaturaCodigo: 'INF301',
    asignaturaNombre: 'Bases de Datos II',
    prerrequisitoCodigo: 'INF201',
    prerrequisitoNombre: 'Bases de Datos I',
  },
  {
    id: 5,
    asignaturaCodigo: 'INF302',
    asignaturaNombre: 'Ingeniería de Software',
    prerrequisitoCodigo: 'INF203',
    prerrequisitoNombre: 'Estructuras de Datos',
  },
];

const emptyForm: PrerrequisitoForm = {
  asignaturaCodigo: '',
  prerrequisitoCodigo: '',
};

export function PrerrequisitosPage() {
  const { usuario } = useAuth();
  const { canWriteAcademic } = getUserPermissions(usuario);
  const toast = useToast();

  const [items, setItems] = useState<Prerrequisito[]>(initialData);
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Prerrequisito | null>(null);
  const [form, setForm] = useState<PrerrequisitoForm>(emptyForm);
  const [deleteTarget, setDeleteTarget] =
    useState<Prerrequisito | null>(null);

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase();

    return items.filter((item) =>
      [
        item.asignaturaCodigo,
        item.asignaturaNombre,
        item.prerrequisitoCodigo,
        item.prerrequisitoNombre,
      ].some((value) => value.toLowerCase().includes(query)),
    );
  }, [items, search]);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEdit = (item: Prerrequisito) => {
    setEditing(item);
    setForm({
      asignaturaCodigo: item.asignaturaCodigo,
      prerrequisitoCodigo: item.prerrequisitoCodigo,
    });
    setModalOpen(true);
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const asignaturaCodigo = form.asignaturaCodigo.trim().toUpperCase();
    const prerrequisitoCodigo =
      form.prerrequisitoCodigo.trim().toUpperCase();

    if (!asignaturaCodigo || !prerrequisitoCodigo) {
      toast.warning('Complete todos los campos obligatorios.');
      return;
    }

    if (asignaturaCodigo === prerrequisitoCodigo) {
      toast.warning(
        'Una asignatura no puede ser su propio prerrequisito.',
      );
      return;
    }

    const duplicate = items.some(
      (item) =>
        item.id !== editing?.id &&
        item.asignaturaCodigo === asignaturaCodigo &&
        item.prerrequisitoCodigo === prerrequisitoCodigo,
    );

    if (duplicate) {
      toast.warning('Esta relación de prerrequisito ya existe.');
      return;
    }

    const newItem: Prerrequisito = {
      id:
        editing?.id ??
        Math.max(0, ...items.map((item) => item.id)) + 1,
      asignaturaCodigo,
      asignaturaNombre:
        editing?.asignaturaNombre ?? 'Asignatura de prueba',
      prerrequisitoCodigo,
      prerrequisitoNombre:
        editing?.prerrequisitoNombre ?? 'Prerrequisito de prueba',
    };

    if (editing) {
      setItems((previous) =>
        previous.map((item) =>
          item.id === editing.id ? newItem : item,
        ),
      );

      toast.success('Prerrequisito actualizado correctamente.');
    } else {
      setItems((previous) => [...previous, newItem]);

      toast.success('Prerrequisito agregado correctamente.');
    }

    setModalOpen(false);
    setEditing(null);
    setForm(emptyForm);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;

    setItems((previous) =>
      previous.filter((item) => item.id !== deleteTarget.id),
    );

    toast.success('Prerrequisito eliminado correctamente.');
    setDeleteTarget(null);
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
          </div>

          <span className="toolbar__meta">
            Mostrando {filtered.length} de {items.length} relaciones
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="state-box">
            <div className="state-box__icon">
              <BookMarked size={24} />
            </div>

            <div className="state-box__title">
              No se encontraron prerrequisitos
            </div>

            <p className="state-box__desc">
              No hay relaciones que coincidan con la búsqueda.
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
                        {item.asignaturaCodigo}
                      </span>
                    </td>

                    <td>
                      <strong>{item.asignaturaNombre}</strong>
                    </td>

                    <td>
                      <span className="code-chip">
                        {item.prerrequisitoCodigo}
                      </span>

                      <div>{item.prerrequisitoNombre}</div>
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
            onClose={() => setModalOpen(false)}
            footer={
              <>
                <button
                  type="button"
                  className="btn btn--secondary"
                  onClick={() => setModalOpen(false)}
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
                  Código de la asignatura
                </label>

                <input
                  id="asignatura-codigo"
                  type="text"
                  className="form-control"
                  placeholder="Ej.: INF202"
                  value={form.asignaturaCodigo}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      asignaturaCodigo: event.target.value,
                    })
                  }
                  required
                />
              </div>

              <div className="form-group form-group--full">
                <label
                  className="form-label"
                  htmlFor="prerrequisito-codigo"
                >
                  Código del prerrequisito
                </label>

                <input
                  id="prerrequisito-codigo"
                  type="text"
                  className="form-control"
                  placeholder="Ej.: INF101"
                  value={form.prerrequisitoCodigo}
                  onChange={(event) =>
                    setForm({
                      ...form,
                      prerrequisitoCodigo: event.target.value,
                    })
                  }
                  required
                />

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
            message={`¿Está seguro de eliminar la relación entre ${deleteTarget?.asignaturaCodigo ?? ''} y ${deleteTarget?.prerrequisitoCodigo ?? ''}?`}
            onConfirm={handleDelete}
            onCancel={() => setDeleteTarget(null)}
          />
        </>
      )}
    </div>
  );
}
