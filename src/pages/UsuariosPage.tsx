import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { Modal } from '../components/Modal';
import { useAuth } from '../context/authContextStore';
import { useToast } from '../context/toastContextStore';
import { getErrorMessage } from '../services/api';
import { rolesService, usuariosService } from '../services/endpoints';
import type {
  CreateUsuarioPayload,
  Rol,
  UpdateUsuarioPayload,
  Usuario,
} from '../types/models';
import {
  getPermissions,
  normalizeRoleName,
  ROLES,
} from '../utils/permissions';

interface UsuarioFormState {
  nombre_completo: string;
  ci: string;
  email: string;
  password: string;
  rol_id: string;
  activo: boolean;
}

const EMPTY_FORM: UsuarioFormState = {
  nombre_completo: '',
  ci: '',
  email: '',
  password: '',
  rol_id: '',
  activo: true,
};

export function UsuariosPage() {
  const { usuario: currentUser } = useAuth();
  const {
    isSecretaria,
    canWriteUsuarios,
    canDeleteUsuarios,
    canChangeUserRole,
    canAssignAdminRole,
  } = getPermissions(currentUser);

  const toast = useToast();
  const [usuarios, setUsuarios] = useState<Usuario[]>([]);
  const [roles, setRoles] = useState<Rol[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [rolFilter, setRolFilter] = useState<string>('ALL');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Usuario | null>(null);
  const [form, setForm] = useState<UsuarioFormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Usuario | null>(null);
  const [deleting, setDeleting] = useState(false);

  const assignableRoles = useMemo(
    () =>
      canAssignAdminRole
        ? roles
        : roles.filter((r) => normalizeRoleName(r.nombre) !== ROLES.ADMIN),
    [roles, canAssignAdminRole],
  );

  // Al editar, si el rol select está deshabilitado, asegurar que el rol actual figure como opción visible
  const selectRoleOptions = useMemo(() => {
    if (!editing || canChangeUserRole) return assignableRoles;
    const exists = assignableRoles.some((r) => r.id === editing.rol_id);
    if (exists) return assignableRoles;
    const matched = roles.find((r) => r.id === editing.rol_id) ?? editing.rol;
    return matched ? [matched, ...assignableRoles] : assignableRoles;
  }, [assignableRoles, canChangeUserRole, editing, roles]);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [usersRes, rolesRes] = await Promise.allSettled([
        usuariosService.getAll(),
        rolesService.getAll(),
      ]);

      if (usersRes.status === 'rejected') {
        toast.error(
          getErrorMessage(
            usersRes.reason,
            'No se pudieron cargar los usuarios.',
          ),
        );
      } else {
        setUsuarios(usersRes.value);
      }

      if (rolesRes.status === 'fulfilled') {
        setRoles(rolesRes.value);
      }
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    let active = true;
    const fetchInitial = async () => {
      try {
        const [usersRes, rolesRes] = await Promise.allSettled([
          usuariosService.getAll(),
          rolesService.getAll(),
        ]);
        if (!active) return;

        if (usersRes.status === 'rejected') {
          toast.error(
            getErrorMessage(
              usersRes.reason,
              'No se pudieron cargar los usuarios.',
            ),
          );
        } else {
          setUsuarios(usersRes.value);
        }

        if (rolesRes.status === 'fulfilled') {
          setRoles(rolesRes.value);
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
    return usuarios.filter((u) => {
      const matchesRol =
        rolFilter === 'ALL' || String(u.rol_id) === rolFilter;
      const matchesQuery =
        !q ||
        u.nombre_completo.toLowerCase().includes(q) ||
        u.ci.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.rol?.nombre ?? '').toLowerCase().includes(q);
      return matchesRol && matchesQuery;
    });
  }, [usuarios, search, rolFilter]);

  const openCreate = () => {
    if (!canWriteUsuarios) return;
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      rol_id: assignableRoles[0] ? String(assignableRoles[0].id) : '',
    });
    setModalOpen(true);
  };

  const openEdit = (u: Usuario) => {
    if (!canWriteUsuarios) return;
    setEditing(u);
    setForm({
      nombre_completo: u.nombre_completo,
      ci: u.ci,
      email: u.email,
      password: '',
      rol_id: String(u.rol_id),
      activo: u.activo,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!canWriteUsuarios) return;

    if (
      !form.nombre_completo.trim() ||
      !form.ci.trim() ||
      !form.email.trim() ||
      (!editing && !form.rol_id)
    ) {
      toast.warning('Complete todos los campos obligatorios.');
      return;
    }

    if (!editing && form.password.length < 6) {
      toast.warning('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    if (editing && form.password.length > 0 && form.password.length < 6) {
      toast.warning('La nueva contraseña debe tener al menos 6 caracteres.');
      return;
    }

    setSaving(true);
    try {
      if (editing) {
        const payload: UpdateUsuarioPayload = {
          nombre_completo: form.nombre_completo.trim(),
          ci: form.ci.trim(),
          email: form.email.trim(),
          activo: form.activo,
        };
        if (canChangeUserRole && form.rol_id) {
          payload.rol_id = Number(form.rol_id);
        }
        if (form.password.trim().length > 0) {
          payload.password = form.password;
        }
        await usuariosService.update(editing.id, payload);
        toast.success(
          `Usuario "${payload.nombre_completo}" actualizado correctamente.`,
        );
      } else {
        const payload: CreateUsuarioPayload = {
          nombre_completo: form.nombre_completo.trim(),
          ci: form.ci.trim(),
          email: form.email.trim(),
          password: form.password,
          rol_id: Number(form.rol_id),
          activo: form.activo,
        };
        await usuariosService.create(payload);
        toast.success(
          `Usuario "${payload.nombre_completo}" creado correctamente.`,
        );
      }

      setModalOpen(false);
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'No se pudo guardar el usuario.'));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || !canDeleteUsuarios) return;
    setDeleting(true);
    try {
      await usuariosService.remove(deleteTarget.id);
      toast.success(
        `Usuario "${deleteTarget.nombre_completo}" eliminado correctamente.`,
      );
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      toast.error(getErrorMessage(err, 'No se pudo eliminar el usuario.'));
    } finally {
      setDeleting(false);
    }
  };

  const isRoleLockedInModal = Boolean(editing) && !canChangeUserRole;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Gestor de Usuarios</h1>
          <p className="page-header__subtitle">
            Administración de cuentas institucionales, credenciales y asignación
            de roles.
          </p>
        </div>
        <div className="page-header__actions">
          <button
            type="button"
            className="btn btn--secondary"
            onClick={() => void loadData()}
            disabled={loading}
          >
            <RefreshCw size={16} />
            <span>Actualizar</span>
          </button>
          {canWriteUsuarios && (
            <button
              type="button"
              className="btn btn--primary"
              onClick={openCreate}
            >
              <Plus size={16} />
              <span>Nuevo Usuario</span>
            </button>
          )}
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
                placeholder="Buscar por nombre, CI o correo..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              className="form-control form-control--compact"
              value={rolFilter}
              onChange={(e) => setRolFilter(e.target.value)}
              aria-label="Filtrar por rol"
            >
              <option value="ALL">Todos los roles</option>
              {roles.map((r) => (
                <option key={r.id} value={String(r.id)}>
                  {r.nombre}
                </option>
              ))}
            </select>
          </div>

          <span className="toolbar__meta">
            Mostrando {filtered.length} de {usuarios.length} usuarios
          </span>
        </div>

        {loading ? (
          <div className="state-box">
            <div className="spinner" />
            <span>Cargando usuarios...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="state-box">
            <div className="state-box__icon">
              <Users size={24} />
            </div>
            <div className="state-box__title">No se encontraron usuarios</div>
            <p className="state-box__desc">
              Pruebe modificando el buscador o registre una nueva cuenta de
              usuario.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Nombre Completo</th>
                  <th>C.I.</th>
                  <th>Correo Electrónico</th>
                  <th>Rol</th>
                  <th>Estado</th>
                  {canWriteUsuarios && (
                    <th style={{ width: 120, textAlign: 'right' }}>Acciones</th>
                  )}
                </tr>
              </thead>
              <tbody>
                {filtered.map((u) => {
                  const isTargetAdmin =
                    normalizeRoleName(u.rol?.nombre) === ROLES.ADMIN;
                  const canEditRow =
                    canWriteUsuarios && (canAssignAdminRole || !isTargetAdmin);
                  const canDeleteRow =
                    canDeleteUsuarios && (canAssignAdminRole || !isTargetAdmin);

                  return (
                    <tr key={u.id}>
                      <td>
                        <strong>{u.nombre_completo}</strong>
                      </td>
                      <td>
                        <code>{u.ci}</code>
                      </td>
                      <td>{u.email}</td>
                      <td>
                        <span className="badge badge--primary">
                          {u.rol?.nombre ?? `Rol #${u.rol_id}`}
                        </span>
                      </td>
                      <td>
                        <span
                          className={`badge ${
                            u.activo ? 'badge--success' : 'badge--danger'
                          }`}
                        >
                          {u.activo ? 'Activo' : 'Inactivo'}
                        </span>
                      </td>
                      {canWriteUsuarios && (
                        <td style={{ textAlign: 'right' }}>
                          <div className="table-actions">
                            {canEditRow ? (
                              <button
                                type="button"
                                className="btn-icon btn-icon--edit"
                                onClick={() => openEdit(u)}
                                title="Editar usuario"
                                aria-label={`Editar usuario ${u.nombre_completo}`}
                              >
                                <Pencil size={15} />
                              </button>
                            ) : (
                              <span className="badge badge--neutral">
                                Solo Admin
                              </span>
                            )}
                            {canDeleteRow && (
                              <button
                                type="button"
                                className="btn-icon btn-icon--delete"
                                onClick={() => setDeleteTarget(u)}
                                title="Eliminar usuario"
                                aria-label={`Eliminar usuario ${u.nombre_completo}`}
                              >
                                <Trash2 size={15} />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {canWriteUsuarios && (
        <Modal
          isOpen={modalOpen}
          title={editing ? 'Editar Usuario' : 'Nuevo Usuario'}
          subtitle={
            editing
              ? `Modificando cuenta de ${editing.nombre_completo}`
              : 'Ingrese los datos del nuevo usuario y asigne su rol.'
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
                form="usuario-form"
                className="btn btn--primary"
                disabled={saving}
              >
                {saving
                  ? 'Guardando...'
                  : editing
                    ? 'Actualizar'
                    : 'Guardar Usuario'}
              </button>
            </>
          }
        >
          <form id="usuario-form" className="form-grid" onSubmit={handleSubmit}>
            <div className="form-group form-group--full">
              <label className="form-label" htmlFor="u-nombre">
                Nombre completo <span className="form-label__req">*</span>
              </label>
              <input
                id="u-nombre"
                type="text"
                className="form-control"
                placeholder="Ej.: Juan Pérez"
                maxLength={150}
                value={form.nombre_completo}
                onChange={(e) =>
                  setForm({ ...form, nombre_completo: e.target.value })
                }
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="u-ci">
                Cédula de Identidad (CI) <span className="form-label__req">*</span>
              </label>
              <input
                id="u-ci"
                type="text"
                className="form-control"
                placeholder="Ej.: 4567890"
                maxLength={30}
                value={form.ci}
                onChange={(e) => setForm({ ...form, ci: e.target.value })}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label" htmlFor="u-rol">
                Rol asignado <span className="form-label__req">*</span>
              </label>
              <select
                id="u-rol"
                className="form-control"
                value={form.rol_id}
                onChange={(e) => setForm({ ...form, rol_id: e.target.value })}
                disabled={isRoleLockedInModal}
                required={!isRoleLockedInModal}
              >
                <option value="">Seleccione un rol...</option>
                {selectRoleOptions.map((r) => (
                  <option key={r.id} value={String(r.id)}>
                    {r.nombre} {!r.activo ? '(Inactivo)' : ''}
                  </option>
                ))}
              </select>
              {isRoleLockedInModal && (
                <span className="form-hint">
                  {isSecretaria
                    ? 'Secretaría no puede modificar el rol asignado.'
                    : 'Su perfil no tiene permisos para cambiar el rol de un usuario existente.'}
                </span>
              )}
              {!editing && !canAssignAdminRole && (
                <span className="form-hint">
                  Solo el rol ADMIN puede crear cuentas de administrador.
                </span>
              )}
            </div>

            <div className="form-group form-group--full">
              <label className="form-label" htmlFor="u-email">
                Correo electrónico <span className="form-label__req">*</span>
              </label>
              <input
                id="u-email"
                type="email"
                className="form-control"
                placeholder="usuario@uaa.edu.py"
                maxLength={150}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                required
              />
            </div>

            <div className="form-group form-group--full">
              <label className="form-label" htmlFor="u-password">
                {editing ? 'Nueva contraseña (opcional)' : 'Contraseña'}{' '}
                {!editing && <span className="form-label__req">*</span>}
              </label>
              <input
                id="u-password"
                type="password"
                className="form-control"
                placeholder={
                  editing
                    ? 'Dejar vacío para mantener la contraseña actual'
                    : 'Mínimo 6 caracteres'
                }
                minLength={editing ? undefined : 6}
                maxLength={100}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                required={!editing}
              />
              <span className="form-hint">
                {editing
                  ? 'Solo ingrese una contraseña si desea reemplazar la actual (mínimo 6 caracteres).'
                  : 'Debe contener al menos 6 caracteres.'}
              </span>
            </div>

            <div className="form-group form-group--full">
              <label className="form-checkbox">
                <input
                  type="checkbox"
                  checked={form.activo}
                  onChange={(e) =>
                    setForm({ ...form, activo: e.target.checked })
                  }
                />
                <span>Usuario activo (habilitado para iniciar sesión)</span>
              </label>
            </div>
          </form>
        </Modal>
      )}

      {canDeleteUsuarios && (
        <ConfirmDialog
          isOpen={Boolean(deleteTarget)}
          title="Confirmar eliminación de usuario"
          message={`¿Está seguro de que desea eliminar al usuario "${deleteTarget?.nombre_completo ?? ''}" (${deleteTarget?.email ?? ''})? Esta acción no se puede deshacer.`}
          loading={deleting}
          onConfirm={() => void handleDelete()}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
