import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Eye,
  Lock,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Modal } from '../components/Modal';
import { useToast } from '../context/toastContextStore';
import { getErrorMessage } from '../services/api';
import { rolesService } from '../services/endpoints';
import type {
  PermissionLevel,
  PermissionModuleKey,
  Rol,
  RolePermissionsMap,
} from '../types/models';
import {
  EMPTY_PERMISSIONS_MAP,
  isSystemRole,
  PERMISSION_MODULES,
  resolveRolePermissions,
} from '../utils/permissions';

interface RolFormState {
  nombre: string;
  descripcion: string;
  activo: boolean;
  permisos: RolePermissionsMap;
}

const EMPTY_FORM: RolFormState = {
  nombre: '',
  descripcion: '',
  activo: true,
  permisos: { ...EMPTY_PERMISSIONS_MAP },
};

const LEVEL_LABELS: Record<PermissionLevel, string> = {
  NONE: 'Sin acceso',
  READ: 'Solo lectura',
  WRITE: 'Gestión',
};

const LEVEL_SHORT: Record<PermissionLevel, string> = {
  NONE: 'Sin acceso',
  READ: 'Lectura',
  WRITE: 'Gestión',
};

const MODULE_SHORT_LABELS: Record<PermissionModuleKey, string> = {
  usuarios: 'Usuarios',
  estructura: 'Estructura',
  asignaturas: 'Asignaturas',
  prerrequisitos: 'Prerreq.',
  historial: 'Historial',
  malla_dinamica: 'Malla Din.',
  informes: 'Informes',
};

function getLevelBadgeClass(level: PermissionLevel): string {
  if (level === 'WRITE') return 'badge--primary';
  if (level === 'READ') return 'badge--success';
  return 'badge--neutral';
}

export function RolesPage() {
  const toast = useToast();
  const [roles, setRoles] = useState<Rol[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'ACTIVE' | 'INACTIVE'>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Rol | null>(null);
  const [form, setForm] = useState<RolFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [viewingRol, setViewingRol] = useState<Rol | null>(null);

  const [deleteTarget, setDeleteTarget] = useState<Rol | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadRoles = useCallback(async () => {
    setLoading(true);
    try {
      const data = await rolesService.getAll();
      setRoles(data);
    } catch (err) {
      toast.error(getErrorMessage(err, 'No se pudieron cargar los roles.'));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    const fetchInitial = async () => {
      try {
        const data = await rolesService.getAll();
        if (active) setRoles(data);
      } catch (err) {
        if (active) {
          toast.error(getErrorMessage(err, 'No se pudieron cargar los roles.'));
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void fetchInitial();
    return () => {
      active = false;
    };
  }, [toast]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return roles.filter((r) => {
      const matchesStatus =
        statusFilter === 'ALL' ||
        (statusFilter === 'ACTIVE' ? r.activo : !r.activo);
      const matchesQuery =
        !q ||
        r.nombre.toLowerCase().includes(q) ||
        (r.descripcion ?? '').toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });
  }, [roles, search, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      permisos: { ...EMPTY_PERMISSIONS_MAP },
    });
    setModalOpen(true);
  };

  const openEdit = (rol: Rol) => {
    if (isSystemRole(rol)) {
      toast.info(
        'Los roles base del sistema están bloqueados para edición. Puede consultar sus permisos con el botón "Ver permisos".',
      );
      return;
    }
    setEditing(rol);
    setForm({
      nombre: rol.nombre,
      descripcion: rol.descripcion ?? '',
      activo: rol.activo,
      permisos: resolveRolePermissions(rol),
    });
    setModalOpen(true);
  };

  const setModulePermission = (
    moduleKey: PermissionModuleKey,
    level: PermissionLevel,
  ) => {
    setForm((prev) => ({
      ...prev,
      permisos: {
        ...prev.permisos,
        [moduleKey]: level,
      },
    }));
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!form.nombre.trim()) {
      toast.warning('El nombre del rol es obligatorio.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        nombre: form.nombre.trim().toUpperCase(),
        descripcion: form.descripcion.trim() || undefined,
        activo: form.activo,
        permisos: form.permisos,
      };
      if (editing) {
        await rolesService.update(editing.id, payload);
        toast.success(`Rol "${payload.nombre}" actualizado correctamente.`);
      } else {
        await rolesService.create(payload);
        toast.success(`Rol "${payload.nombre}" creado correctamente.`);
      }
      setModalOpen(false);
      await loadRoles();
    } catch (err) {
      toast.error(getErrorMessage(err, 'No se pudo guardar el rol.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    if (isSystemRole(deleteTarget)) {
      toast.warning('No se puede eliminar un rol base del sistema.');
      setDeleteTarget(null);
      return;
    }
    setDeleting(true);
    try {
      await rolesService.remove(deleteTarget.id);
      toast.success(`Rol "${deleteTarget.nombre}" eliminado correctamente.`);
      setDeleteTarget(null);
      await loadRoles();
    } catch (err) {
      toast.error(getErrorMessage(err, 'No se pudo eliminar el rol.'));
    } finally {
      setDeleting(false);
    }
  };

  const viewingPermissions = useMemo(
    () => (viewingRol ? resolveRolePermissions(viewingRol) : null),
    [viewingRol],
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Gestor de Roles</h1>
          <p className="page-header__subtitle">
            Administración de perfiles institucionales. Los 5 roles base están
            protegidos; puede crear roles personalizados con permisos granulares
            por módulo.
          </p>
        </div>
        <div className="page-header__actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => void loadRoles()}
            disabled={loading}
          >
            <RefreshCw size={16} />
            <span>Actualizar</span>
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={openCreate}
          >
            <Plus size={16} />
            <span>Nuevo Rol</span>
          </button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar__filters">
            <div className="search-input-wrap">
              <Search size={16} className="search-input-wrap__icon" />
              <input
                type="text"
                className="form-control"
                placeholder="Buscar por nombre o descripción..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="form-control form-control--compact"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'ALL' | 'ACTIVE' | 'INACTIVE')
              }
              aria-label="Filtrar por estado"
            >
              <option value="ALL">Todos los estados</option>
              <option value="ACTIVE">Solo activos</option>
              <option value="INACTIVE">Solo inactivos</option>
            </select>
          </div>

          <span className="toolbar__meta">
            Mostrando {filtered.length} de {roles.length} roles
          </span>
        </div>

        {loading ? (
          <div className="state-box">
            <div className="spinner" />
            <span>Cargando roles...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="state-box">
            <div className="state-box__icon">
              <ShieldCheck size={24} />
            </div>
            <div className="state-box__title">No se encontraron roles</div>
            <p className="state-box__desc">
              Ajuste los filtros de búsqueda o cree un nuevo rol utilizando el
              botón superior.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Rol</th>
                  <th>Descripción</th>
                  <th>Resumen de Permisos</th>
                  <th>Estado</th>
                  <th style={{ width: 170, textAlign: 'right' }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((rol) => {
                  const locked = isSystemRole(rol);
                  const perms = resolveRolePermissions(rol);
                  const enabledModules = PERMISSION_MODULES.filter(
                    (m) => perms[m.key] !== 'NONE',
                  );

                  return (
                    <tr key={rol.id}>
                      <td>
                        <div className="role-name-cell">
                          <span className="code-chip">{rol.nombre}</span>
                          {locked ? (
                            <span className="badge badge--warning">
                              <Lock size={11} />
                              Sistema (Bloqueado)
                            </span>
                          ) : (
                            <span className="badge badge--neutral">
                              Personalizado
                            </span>
                          )}
                        </div>
                      </td>
                      <td>{rol.descripcion || '—'}</td>
                      <td>
                        {enabledModules.length === 0 ? (
                          <span className="report-muted">
                            Sin módulos habilitados
                          </span>
                        ) : (
                          <div className="role-perms-summary">
                            {enabledModules.map((mod) => (
                              <span
                                key={mod.key}
                                className={`badge ${getLevelBadgeClass(perms[mod.key])}`}
                                title={`${mod.label}: ${LEVEL_LABELS[perms[mod.key]]}`}
                              >
                                {MODULE_SHORT_LABELS[mod.key]}:{' '}
                                {LEVEL_SHORT[perms[mod.key]]}
                              </span>
                            ))}
                          </div>
                        )}
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            rol.activo ? 'badge--success' : 'badge--danger'
                          }`}
                        >
                          {rol.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right' }}>
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn-icon"
                            onClick={() => setViewingRol(rol)}
                            title="Ver permisos del rol"
                            aria-label={`Ver permisos de ${rol.nombre}`}
                          >
                            <Eye size={15} />
                          </button>

                          {!locked && (
                            <>
                              <button
                                type="button"
                                className="btn-icon btn-icon--edit"
                                onClick={() => openEdit(rol)}
                                title="Editar rol personalizado"
                                aria-label={`Editar rol ${rol.nombre}`}
                              >
                                <Pencil size={15} />
                              </button>
                              <button
                                type="button"
                                className="btn-icon btn-icon--delete"
                                onClick={() => setDeleteTarget(rol)}
                                title="Eliminar rol personalizado"
                                aria-label={`Eliminar rol ${rol.nombre}`}
                              >
                                <Trash2 size={15} />
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal de creación / edición de rol personalizado */}
      <Modal
        isOpen={modalOpen}
        title={editing ? 'Editar Rol Personalizado' : 'Nuevo Rol Personalizado'}
        subtitle={
          editing
            ? `Modificando rol #${editing.id} (${editing.nombre})`
            : 'Defina los datos del rol y configure el nivel de acceso para cada uno de los 7 módulos.'
        }
        size="lg"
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
              form="rol-form"
              className="btn btn--primary"
              disabled={saving}
            >
              {saving
                ? 'Guardando...'
                : editing
                  ? 'Actualizar Rol'
                  : 'Guardar Rol'}
            </button>
          </>
        }
      >
        <form id="rol-form" className="form-grid" onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label" htmlFor="rol-nombre">
              Nombre del rol <span className="form-label__req">*</span>
            </label>
            <input
              id="rol-nombre"
              type="text"
              className="form-control"
              placeholder="Ej.: DIRECTOR_CARRERA, AUDITOR"
              maxLength={50}
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              required
            />
          </div>

          <div className="form-group" style={{ justifyContent: 'flex-end' }}>
            <label className="form-checkbox">
              <input
                type="checkbox"
                checked={form.activo}
                onChange={(e) => setForm({ ...form, activo: e.target.checked })}
              />
              <span>Rol activo en el sistema</span>
            </label>
          </div>

          <div className="form-group form-group--full">
            <label className="form-label" htmlFor="rol-descripcion">
              Descripción
            </label>
            <textarea
              id="rol-descripcion"
              className="form-control"
              placeholder="Describa el alcance y responsabilidades de este perfil..."
              maxLength={255}
              value={form.descripcion}
              onChange={(e) =>
                setForm({ ...form, descripcion: e.target.value })
              }
            />
          </div>

          <div className="form-group form-group--full">
            <div className="role-matrix-header">
              <span className="form-label">
                Matriz de Permisos por Módulo (7 Módulos)
              </span>
              <span className="form-hint">
                Malla Dinámica e Informes son módulos de consulta (solo admiten
                Sin acceso o Solo lectura).
              </span>
            </div>

            <div className="role-matrix">
              {PERMISSION_MODULES.map((mod) => {
                const currentLevel = form.permisos[mod.key];
                const options: PermissionLevel[] = mod.readOnlyOnly
                  ? ['NONE', 'READ']
                  : ['NONE', 'READ', 'WRITE'];

                return (
                  <div key={mod.key} className="role-matrix__row">
                    <div className="role-matrix__info">
                      <div className="role-matrix__title">{mod.label}</div>
                      <div className="role-matrix__desc">{mod.description}</div>
                    </div>

                    <div
                      className="role-matrix__controls"
                      role="radiogroup"
                      aria-label={`Permiso para ${mod.label}`}
                    >
                      {options.map((level) => {
                        const isSelected = currentLevel === level;
                        return (
                          <button
                            key={level}
                            type="button"
                            className={`role-perm-btn ${
                              isSelected
                                ? `role-perm-btn--active role-perm-btn--${level.toLowerCase()}`
                                : ''
                            }`}
                            onClick={() => setModulePermission(mod.key, level)}
                            aria-pressed={isSelected}
                          >
                            {LEVEL_LABELS[level]}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </form>
      </Modal>

      {/* Modal de consulta de permisos (solo lectura) */}
      <Modal
        isOpen={Boolean(viewingRol)}
        title={
          viewingRol ? `Permisos del Rol: ${viewingRol.nombre}` : 'Permisos'
        }
        subtitle={
          viewingRol
            ? isSystemRole(viewingRol)
              ? 'Rol base del sistema (bloqueado para edición y eliminación).'
              : viewingRol.descripcion || 'Rol personalizado configurable.'
            : undefined
        }
        size="md"
        onClose={() => setViewingRol(null)}
        footer={
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => setViewingRol(null)}
          >
            Cerrar
          </button>
        }
      >
        {viewingRol && viewingPermissions && (
          <div className="role-matrix">
            {PERMISSION_MODULES.map((mod) => {
              const level = viewingPermissions[mod.key];
              return (
                <div key={mod.key} className="role-matrix__row">
                  <div className="role-matrix__info">
                    <div className="role-matrix__title">{mod.label}</div>
                    <div className="role-matrix__desc">{mod.description}</div>
                  </div>
                  <span className={`badge ${getLevelBadgeClass(level)}`}>
                    {LEVEL_LABELS[level]}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        title="Confirmar eliminación de rol"
        message={`¿Está seguro de que desea eliminar el rol personalizado "${deleteTarget?.nombre ?? ''}"? Esta acción no se puede deshacer.`}
        loading={deleting}
        onConfirm={() => void handleDelete()}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
