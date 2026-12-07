import { api } from './api';
import type {
  Asignatura,
  Carrera,
  Correlativa,
  CreateAsignaturaPayload,
  CreateCarreraPayload,
  CreateCorrelativaPayload,
  CreateRequisitoCreditosPayload,
  CreateFacultadPayload,
  CreatePlanAsignaturaPayload,
  CreatePlanEstudioPayload,
  CreateRolPayload,
  CreateUsuarioPayload,
  Facultad,
  LoginPayload,
  LoginResponse,
  PlanAsignatura,
  PlanEstudio,
  RequisitoCreditos,
  Rol,
  UpdateAsignaturaPayload,
  UpdateCarreraPayload,
  UpdateCorrelativaPayload,
  UpdateRequisitoCreditosPayload,
  UpdateFacultadPayload,
  UpdatePlanAsignaturaPayload,
  UpdatePlanEstudioPayload,
  UpdateRolPayload,
  UpdateUsuarioPayload,
  Usuario,
} from '../types/models';

export const authService = {
  async login(payload: LoginPayload): Promise<LoginResponse> {
    const { data } = await api.post<LoginResponse>('/auth/login', payload);
    return data;
  },
  async getProfile(): Promise<Usuario> {
    const { data } = await api.get<Usuario>('/auth/profile');
    return data;
  },
};

export const rolesService = {
  async getAll(): Promise<Rol[]> {
    const { data } = await api.get<Rol[]>('/roles');
    return data;
  },
  async create(payload: CreateRolPayload): Promise<Rol> {
    const { data } = await api.post<Rol>('/roles', payload);
    return data;
  },
  async update(id: number, payload: UpdateRolPayload): Promise<Rol> {
    const { data } = await api.patch<Rol>(`/roles/${id}`, payload);
    return data;
  },
  async remove(id: number): Promise<void> {
    await api.delete(`/roles/${id}`);
  },
};

export const usuariosService = {
  async getAll(): Promise<Usuario[]> {
    const { data } = await api.get<Usuario[]>('/usuarios');
    return data;
  },
  async create(payload: CreateUsuarioPayload): Promise<Usuario> {
    const { data } = await api.post<Usuario>('/usuarios', payload);
    return data;
  },
  async update(id: number, payload: UpdateUsuarioPayload): Promise<Usuario> {
    const { data } = await api.patch<Usuario>(`/usuarios/${id}`, payload);
    return data;
  },
  async remove(id: number): Promise<void> {
    await api.delete(`/usuarios/${id}`);
  },
};

export const facultadesService = {
  async getAll(): Promise<Facultad[]> {
    const { data } = await api.get<Facultad[]>('/facultades');
    return data;
  },
  async create(payload: CreateFacultadPayload): Promise<Facultad> {
    const { data } = await api.post<Facultad>('/facultades', payload);
    return data;
  },
  async update(id: number, payload: UpdateFacultadPayload): Promise<Facultad> {
    const { data } = await api.patch<Facultad>(`/facultades/${id}`, payload);
    return data;
  },
  async remove(id: number): Promise<void> {
    await api.delete(`/facultades/${id}`);
  },
};

export const carrerasService = {
  async getAll(facultadId?: number): Promise<Carrera[]> {
    const { data } = await api.get<Carrera[]>('/carreras', {
      params: facultadId ? { facultadId } : undefined,
    });
    return data;
  },
  async create(payload: CreateCarreraPayload): Promise<Carrera> {
    const { data } = await api.post<Carrera>('/carreras', payload);
    return data;
  },
  async update(id: number, payload: UpdateCarreraPayload): Promise<Carrera> {
    const { data } = await api.patch<Carrera>(`/carreras/${id}`, payload);
    return data;
  },
  async remove(id: number): Promise<void> {
    await api.delete(`/carreras/${id}`);
  },
};

export const planesEstudioService = {
  async getAll(carreraId?: number): Promise<PlanEstudio[]> {
    const { data } = await api.get<PlanEstudio[]>('/planes-estudio', {
      params: carreraId ? { carreraId } : undefined,
    });
    return data;
  },
  async create(payload: CreatePlanEstudioPayload): Promise<PlanEstudio> {
    const { data } = await api.post<PlanEstudio>('/planes-estudio', payload);
    return data;
  },
  async update(
    id: number,
    payload: UpdatePlanEstudioPayload,
  ): Promise<PlanEstudio> {
    const { data } = await api.patch<PlanEstudio>(
      `/planes-estudio/${id}`,
      payload,
    );
    return data;
  },
  async remove(id: number): Promise<void> {
    await api.delete(`/planes-estudio/${id}`);
  },
};

export const asignaturasService = {
  async getAll(): Promise<Asignatura[]> {
    const { data } = await api.get<Asignatura[]>('/asignaturas');
    return data;
  },
  async create(payload: CreateAsignaturaPayload): Promise<Asignatura> {
    const { data } = await api.post<Asignatura>('/asignaturas', payload);
    return data;
  },
  async update(
    id: number,
    payload: UpdateAsignaturaPayload,
  ): Promise<Asignatura> {
    const { data } = await api.patch<Asignatura>(`/asignaturas/${id}`, payload);
    return data;
  },
  async remove(id: number): Promise<void> {
    await api.delete(`/asignaturas/${id}`);
  },
};

export const planAsignaturasService = {
  async getAll(planEstudioId?: number): Promise<PlanAsignatura[]> {
    const { data } = await api.get<PlanAsignatura[]>('/plan-asignaturas', {
      params: planEstudioId ? { planEstudioId } : undefined,
    });
    return data;
  },
  async create(payload: CreatePlanAsignaturaPayload): Promise<PlanAsignatura> {
    const { data } = await api.post<PlanAsignatura>(
      '/plan-asignaturas',
      payload,
    );
    return data;
  },
  async update(
    id: number,
    payload: UpdatePlanAsignaturaPayload,
  ): Promise<PlanAsignatura> {
    const { data } = await api.patch<PlanAsignatura>(
      `/plan-asignaturas/${id}`,
      payload,
    );
    return data;
  },
  async remove(id: number): Promise<void> {
    await api.delete(`/plan-asignaturas/${id}`);
  },
};

export const correlativasService = {
  async getAll(planEstudioId?: number): Promise<Correlativa[]> {
    const { data } = await api.get<Correlativa[]>('/correlativas', {
      params: planEstudioId ? { planEstudioId } : undefined,
    });
    return data;
  },
  async create(payload: CreateCorrelativaPayload): Promise<Correlativa> {
    const { data } = await api.post<Correlativa>('/correlativas', payload);
    return data;
  },
  async update(
    id: number,
    payload: UpdateCorrelativaPayload,
  ): Promise<Correlativa> {
    const { data } = await api.patch<Correlativa>(
      `/correlativas/${id}`,
      payload,
    );
    return data;
  },
  async remove(id: number): Promise<void> {
    await api.delete(`/correlativas/${id}`);
  },
};

export const requisitosCreditosService = {
  async getAll(planEstudioId?: number): Promise<RequisitoCreditos[]> {
    const { data } = await api.get<RequisitoCreditos[]>(
      '/requisitos-creditos',
      { params: planEstudioId ? { planEstudioId } : undefined },
    );
    return data;
  },
  async create(
    payload: CreateRequisitoCreditosPayload,
  ): Promise<RequisitoCreditos> {
    const { data } = await api.post<RequisitoCreditos>(
      '/requisitos-creditos',
      payload,
    );
    return data;
  },
  async update(
    id: number,
    payload: UpdateRequisitoCreditosPayload,
  ): Promise<RequisitoCreditos> {
    const { data } = await api.patch<RequisitoCreditos>(
      `/requisitos-creditos/${id}`,
      payload,
    );
    return data;
  },
  async remove(id: number): Promise<void> {
    await api.delete(`/requisitos-creditos/${id}`);
  },
};
