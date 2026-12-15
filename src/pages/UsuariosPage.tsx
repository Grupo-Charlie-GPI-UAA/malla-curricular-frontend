import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Layers,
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
import {
  carrerasService,
  facultadesService,
  planesEstudioService,
  rolesService,
  usuariosService,
} from '../services/endpoints';
import type {
  Carrera,
  CreateUsuarioPayload,
  Facultad,
  PlanEstudio,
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
  facultad_id: string;
  carrera_id: string;
  plan_estudio_id: string;
  activo: boolean;
}

const EMPTY_FORM: UsuarioFormState = {
  nombre_completo: '',
  ci: '',
  email: '',
  password: '',
  rol_id: '',
  facultad_id: '',
  carrera_id: '',
  plan_estudio_id: '',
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
  const [facultades, setFacultades] = useState<Facultad[]>([]);
  const [carreras, setCarreras] = useState<Carrera[]>([]);
  const [planes, setPlanes] = useState<PlanEstudio[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState('');
  const [rolFilter, setRolFilter] = useState<string>('ALL');
  const [groupByRole, setGroupByRole] = useState(false);
  const [collapsedRoles, setCollapsedRoles] = useState<Record<string, boolean>>(
    {},
  );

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

  const carrerasById = useMemo(() => {
    const map = new Map<number, Carrera>();
    carreras.forEach((c) => map.set(c.id, c));
    return map;
  }, [carreras]);

  const planesById = useMemo(() => {
    const map = new Map<number, PlanEstudio>();
    planes.forEach((p) => map.set(p.id, p));
    return map;
  }, [planes]);

  const fetchAllData = useCallback(async () => {
    const [usersRes, rolesRes, facRes, carRes, planesRes] =
      await Promise.allSettled([
        usuariosService.getAll(),
        rolesService.getAll(),
        facultadesService.getAll(),
        carrerasService.getAll(),
        planesEstudioService.getAll(),
      ]);

    return { usersRes, rolesRes, facRes, carRes, planesRes };
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const { usersRes, rolesRes, facRes, carRes, planesRes } =
        await fetchAllData();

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

      if (rolesRes.status === 'fulfilled') setRoles(rolesRes.value);
      if (facRes.status === 'fulfilled') setFacultades(facRes.value);
      if (carRes.status === 'fulfilled') setCarreras(carRes.value);
      if (planesRes.status === 'fulfilled') setPlanes(planesRes.value);
    } finally {
      setLoading(false);
    }
  }, [fetchAllData, toast]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      try {
        const { usersRes, rolesRes, facRes, carRes, planesRes } =
          await fetchAllData();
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

        if (rolesRes.status === 'fulfilled') setRoles(rolesRes.value);
        if (facRes.status === 'fulfilled') setFacultades(facRes.value);
        if (carRes.status === 'fulfilled') setCarreras(carRes.value);
        if (planesRes.status === 'fulfilled') setPlanes(planesRes.value);
      } finally {
        if (active) setLoading(false);
      }
    };
    void init();
    return () => {
      active = false;
    };
  }, [fetchAllData, toast]);

  // Contadores por rol para los chips rápidos
  const roleChips = useMemo(() => {
    const counts = new Map<string, number>();
    for (const u of usuarios) {
      const key = String(u.rol_id);
      counts.set(key, (counts.get(key) ?? 0) + 1);
    }

    const fromCatalog = roles.map((r) => ({
      id: String(r.id),
      nombre: r.nombre,
      count: counts.get(String(r.id)) ?? 0,
    }));

    // Incluir roles presentes en usuarios si /roles no devolvió todos
    for (const u of usuarios) {
      const key = String(u.rol_id);
      if (!fromCatalog.some((c) => c.id === key)) {
        fromCatalog.push({
          id: key,
          nombre: u.rol?.nombre ?? `Rol #${u.rol_id}`,
          count: counts.get(key) ?? 0,
        });
      }
    }

    return fromCatalog;
  }, [roles, usuarios]);

  const formatUserPlan = useCallback(
    (u: Usuario): string | null => {
      const plan =
        u.plan_estudio ??
        (u.plan_estudio_id ? planesById.get(u.plan_estudio_id) : null);
      if (!plan) return null;
      const carreraNombre =
        plan.carrera?.nombre ?? carrerasById.get(plan.carrera_id)?.nombre;
      return carreraNombre
        ? `${carreraNombre} — ${plan.nombre_plan}`
        : plan.nombre_plan;
    },
    [carrerasById, planesById],
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return usuarios.filter((u) => {
      const matchesRol =
        rolFilter === 'ALL' || String(u.rol_id) === rolFilter;
      const planLabel = (formatUserPlan(u) ?? '').toLowerCase();
      const matchesQuery =
        !q ||
        u.nombre_completo.toLowerCase().includes(q) ||
        u.ci.toLowerCase().includes(q) ||
        u.email.toLowerCase().includes(q) ||
        (u.rol?.nombre ?? '').toLowerCase().includes(q) ||
        planLabel.includes(q);
      return matchesRol && matchesQuery;
    });
  }, [usuarios, search, rolFilter, formatUserPlan]);

  // Agrupación por rol para el modo "Agrupar por rol"
  const groupedByRole = useMemo(() => {
    const map = new Map<string, { roleKey: string; roleName: string; items: Usuario[] }>();
    for (const u of filtered) {
      const key = String(u.rol_id);
      const roleName = u.rol?.nombre ?? `Rol #${u.rol_id}`;
      const existing = map.get(key);
      if (existing) {
        existing.items.push(u);
      } else {
        map.set(key, { roleKey: key, roleName, items: [u] });
      }
    }
    return Array.from(map.values()).sort((a, b) =>
      a.roleName.localeCompare(b.roleName, 'es'),
    );
  }, [filtered]);

  // Detectar si el rol seleccionado en el modal es ESTUDIANTE
  const selectedModalRole = useMemo(() => {
    return (
      roles.find((r) => String(r.id) === form.rol_id) ??
      (editing && String(editing.rol_id) === form.rol_id ? editing.rol : undefined)
    );
  }, [editing, form.rol_id, roles]);

  const isSelectedRoleEstudiante =
    normalizeRoleName(selectedModalRole?.nombre) === ROLES.ESTUDIANTE;

  // Selectores en cascada Facultad -> Carrera -> Plan en el modal
  const modalCarreras = useMemo(() => {
    if (!form.facultad_id) return carreras;
    return carreras.filter((c) => String(c.facultad_id) === form.facultad_id);
  }, [carreras, form.facultad_id]);

  const modalPlanes = useMemo(() => {
    if (!form.carrera_id) return [];
    return planes.filter((p) => String(p.carrera_id) === form.carrera_id);
  }, [planes, form.carrera_id]);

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
    const plan =
      u.plan_estudio ??
      (u.plan_estudio_id ? planesById.get(u.plan_estudio_id) : null);
    const carrera = plan
      ? plan.carrera ?? carrerasById.get(plan.carrera_id)
      : undefined;

    setEditing(u);
    setForm({
      nombre_completo: u.nombre_completo,
      ci: u.ci,
      email: u.email,
      password: '',
      rol_id: String(u.rol_id),
      facultad_id: carrera ? String(carrera.facultad_id) : '',
      carrera_id: plan ? String(plan.carrera_id) : '',
      plan_estudio_id: u.plan_estudio_id ? String(u.plan_estudio_id) : '',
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
      const planEstudioIdValue = isSelectedRoleEstudiante
        ? form.plan_estudio_id
          ? Number(form.plan_estudio_id)
          : null
        : null;

      if (editing) {
        const payload: UpdateUsuarioPayload = {
          nombre_completo: form.nombre_completo.trim(),
          ci: form.ci.trim(),
          email: form.email.trim(),
          activo: form.activo,
          plan_estudio_id: planEstudioIdValue,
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
          ...(isSelectedRoleEstudiante
            ? { plan_estudio_id: planEstudioIdValue }
            : {}),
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

  const toggleRoleCollapse = (roleKey: string) => {
    setCollapsedRoles((prev) => ({ ...prev, [roleKey]: !prev[roleKey] }));
  };

  const renderUserRows = (list: Usuario[]) =>
    list.map((u) => {
      const isTargetAdmin = normalizeRoleName(u.rol?.nombre) === ROLES.ADMIN;
      const isStudentRow =
        normalizeRoleName(u.rol?.nombre) === ROLES.ESTUDIANTE;
      const canEditRow =
        canWriteUsuarios && (canAssignAdminRole || !isTargetAdmin);
      const canDeleteRow =
        canDeleteUsuarios && (canAssignAdminRole || !isTargetAdmin);
      const planLabel = formatUserPlan(u);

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
            {planLabel ? (
              <span className="user-plan-label">{planLabel}</span>
            ) : isStudentRow ? (
              <span className="report-muted">Sin plan asignado</span>
            ) : (
              <span className="report-muted">—</span>
            )}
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
                  <span className="badge badge--neutral">Solo Admin</span>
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
    });

  const isRoleLockedInModal = Boolean(editing) && !canChangeUserRole;

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-header__title">Gestor de Usuarios</h1>
          <p className="page-header__subtitle">
            Administración de cuentas institucionales, asignación de roles y
            carrera/plan para estudiantes.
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

      {/* Chips de filtro rápido por rol + toggle Agrupar por rol */}
      <section className="card users-role-bar" aria-label="Filtro rápido por rol">
        <div className="malla-quick-filters__pills" role="group" aria-label="Filtrar usuarios por rol">
          <button
            type="button"
            className={`malla-filter-pill ${
              rolFilter === 'ALL' ? 'malla-filter-pill--active' : ''
            }`}
            onClick={() => setRolFilter('ALL')}
            aria-pressed={rolFilter === 'ALL'}
          >
            <span>Todos</span>
            <span className="malla-filter-pill__count">{usuarios.length}</span>
          </button>

          {roleChips.map((chip) => {
            const active = rolFilter === chip.id;
            return (
              <button
                key={chip.id}
                type="button"
                className={`malla-filter-pill ${
                  active ? 'malla-filter-pill--active' : ''
                }`}
                onClick={() => setRolFilter(chip.id)}
                aria-pressed={active}
              >
                <span>{chip.nombre}</span>
                <span className="malla-filter-pill__count">{chip.count}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          className={`btn btn--sm ${
            groupByRole ? 'btn--primary' : 'btn--secondary'
          }`}
          onClick={() => setGroupByRole((prev) => !prev)}
          aria-pressed={groupByRole}
        >
          <Layers size={14} />
          <span>Agrupar por rol</span>
        </button>
      </section>

      <div className="card">
        <div className="toolbar">
          <div className="toolbar__filters">
            <div className="search-input-wrap">
              <Search size={16} className="search-input-wrap__icon" />
              <input
                type="text"
                className="form-control"
                placeholder="Buscar por nombre, CI, correo o carrera/plan..."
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
              {roleChips.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.nombre} ({r.count})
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
        ) : groupByRole ? (
          <div className="role-groups-wrap">
            {groupedByRole.map((group) => {
              const isCollapsed = Boolean(collapsedRoles[group.roleKey]);
              return (
                <div key={group.roleKey} className="role-group-section">
                  <button
                    type="button"
                    className="role-group-section__header"
                    onClick={() => toggleRoleCollapse(group.roleKey)}
                    aria-expanded={!isCollapsed}
                  >
                    <div className="role-group-section__left">
                      {isCollapsed ? (
                        <ChevronRight size={17} />
                      ) : (
                        <ChevronDown size={17} />
                      )}
                      <span className="badge badge--primary">
                        {group.roleName}
                      </span>
                      <span className="role-group-section__count">
                        {group.items.length} usuario
                        {group.items.length === 1 ? '' : 's'}
                      </span>
                    </div>
                  </button>

                  {!isCollapsed && (
                    <div className="table-wrap">
                      <table className="data-table">
                        <thead>
                          <tr>
                            <th>Nombre Completo</th>
                            <th>C.I.</th>
                            <th>Correo Electrónico</th>
                            <th>Rol</th>
                            <th>Carrera / Plan</th>
                            <th>Estado</th>
                            {canWriteUsuarios && (
                              <th style={{ width: 120, textAlign: 'right' }}>
                                Acciones
                              </th>
                            )}
                          </tr>
                        </thead>
                        <tbody>{renderUserRows(group.items)}</tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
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
                  <th>Carrera / Plan</th>
                  <th>Estado</th>
                  {canWriteUsuarios && (
                    <th style={{ width: 120, textAlign: 'right' }}>Acciones</th>
                  )}
                </tr>
              </thead>
              <tbody>{renderUserRows(filtered)}</tbody>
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
                onChange={(e) => {
                  const nextRolId = e.target.value;
                  const nextRole = roles.find((r) => String(r.id) === nextRolId);
                  const isEst =
                    normalizeRoleName(nextRole?.nombre) === ROLES.ESTUDIANTE;
                  setForm({
                    ...form,
                    rol_id: nextRolId,
                    ...(isEst
                      ? {}
                      : {
                          facultad_id: '',
                          carrera_id: '',
                          plan_estudio_id: '',
                        }),
                  });
                }}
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

            {/* Cascada Facultad -> Carrera -> Plan de Estudio cuando el rol es ESTUDIANTE */}
            {isSelectedRoleEstudiante && (
              <div className="form-group form-group--full user-plan-cascade">
                <div className="user-plan-cascade__title">
                  Asignación Académica del Estudiante (Carrera y Plan de Estudio)
                </div>

                <div className="form-grid">
                  <div className="form-group">
                    <label className="form-label" htmlFor="u-facultad">
                      Facultad
                    </label>
                    <select
                      id="u-facultad"
                      className="form-control"
                      value={form.facultad_id}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          facultad_id: e.target.value,
                          carrera_id: '',
                          plan_estudio_id: '',
                        })
                      }
                    >
                      <option value="">Todas las facultades</option>
                      {facultades.map((f) => (
                        <option key={f.id} value={String(f.id)}>
                          {f.codigo} — {f.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label" htmlFor="u-carrera">
                      Carrera
                    </label>
                    <select
                      id="u-carrera"
                      className="form-control"
                      value={form.carrera_id}
                      onChange={(e) => {
                        const nextCarreraId = e.target.value;
                        const planesCar = planes.filter(
                          (p) => String(p.carrera_id) === nextCarreraId,
                        );
                        const vigente =
                          planesCar.find((p) => p.vigente) ?? planesCar[0];
                        setForm({
                          ...form,
                          carrera_id: nextCarreraId,
                          plan_estudio_id: vigente ? String(vigente.id) : '',
                        });
                      }}
                    >
                      <option value="">Seleccione una carrera...</option>
                      {modalCarreras.map((c) => (
                        <option key={c.id} value={String(c.id)}>
                          {c.codigo} — {c.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-group form-group--full">
                    <label className="form-label" htmlFor="u-plan">
                      Plan de Estudio
                    </label>
                    <select
                      id="u-plan"
                      className="form-control"
                      value={form.plan_estudio_id}
                      onChange={(e) =>
                        setForm({ ...form, plan_estudio_id: e.target.value })
                      }
                      disabled={!form.carrera_id}
                    >
                      <option value="">
                        {!form.carrera_id
                          ? 'Seleccione primero una carrera'
                          : modalPlanes.length === 0
                            ? 'Sin planes para esta carrera'
                            : 'Sin plan asignado'}
                      </option>
                      {modalPlanes.map((p) => (
                        <option key={p.id} value={String(p.id)}>
                          {p.nombre_plan} ({p.codigo_resolucion})
                          {p.vigente ? ' · Vigente' : ''}
                        </option>
                      ))}
                    </select>
                    <span className="form-hint">
                      Permite autoseleccionar la carrera y plan del estudiante en
                      Historial, Malla Dinámica e Informes.
                    </span>
                  </div>
                </div>
              </div>
            )}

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
