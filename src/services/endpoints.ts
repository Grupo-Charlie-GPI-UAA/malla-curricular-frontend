import { api } from './api';
import {
  normalizeInformeAvanceResponse,
  normalizeInformeMallaResponse,
  normalizeInformeResumenOfertaResponse,
  normalizeMallaDinamicaResponse,
  normalizeMisPlanesResponse,
  normalizeSimularMallaResponse,
} from '../utils/incremento3Normalizers';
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
  InformeAvanceEstudianteResponse,
  InformeMallaResponse,
  InformeResumenOfertaResponse,
  LoginPayload,
  LoginResponse,
  MallaDinamicaResponse,
  MallaEstudianteResumen,
  PlanAsignatura,
  PlanEstudio,
  RequisitoCreditos,
  Rol,
  SimularMallaPayload,
  SimularMallaResponse,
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
  async getByPlan(planEstudioId: number): Promise<PlanAsignatura[]> {
    return this.getAll(planEstudioId);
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


export type EstadoHistorial =
  | 'APROBADO'
  | 'REPROBADO'
  | 'EN_CURSO'
  | 'CONVALIDADO';

export interface HistorialAcademico {
  id: number;
  periodo: string;
  nota: number | null;
  estado: EstadoHistorial;
  intento: number;
  created_at: string;
  usuario_id: number;
  asignatura_id: number;
  plan_estudio_id: number | null;
  usuario: {
    id: number;
    nombre_completo: string;
    ci: string;
    email: string;
  };
  asignatura: {
    id: number;
    codigo: string;
    nombre: string;
    creditos: number;
  };
}

export interface CreateHistorialAcademicoPayload {
  usuario_id: number;
  asignatura_id: number;
  plan_estudio_id: number;
  periodo: string;
  nota?: number;
  estado: EstadoHistorial;
  intento?: number;
}

export type UpdateHistorialAcademicoPayload =
  Partial<CreateHistorialAcademicoPayload>;

export interface ImportarHistorialResponse {
  total: number;
  importados: number;
  rechazados: {
    fila: number;
    motivo: string;
  }[];
}

export interface FiltrosHistorial {
  usuario_id?: number;
  periodo?: string;
  estado?: EstadoHistorial;
}

export const historialAcademicoService = {
  async getAll(
    filtros?: FiltrosHistorial,
  ): Promise<HistorialAcademico[]> {
    const { data } = await api.get<HistorialAcademico[]>(
      '/historial-academico',
      { params: filtros },
    );
    return data;
  },

  async getById(id: number): Promise<HistorialAcademico> {
    const { data } = await api.get<HistorialAcademico>(
      `/historial-academico/${id}`,
    );
    return data;
  },

  async create(
    payload: CreateHistorialAcademicoPayload,
  ): Promise<HistorialAcademico> {
    const { data } = await api.post<HistorialAcademico>(
      '/historial-academico',
      payload,
    );
    return data;
  },

  async update(
    id: number,
    payload: UpdateHistorialAcademicoPayload,
  ): Promise<HistorialAcademico> {
    const { data } = await api.patch<HistorialAcademico>(
      `/historial-academico/${id}`,
      payload,
    );
    return data;
  },

  async remove(id: number): Promise<void> {
    await api.delete(`/historial-academico/${id}`);
  },

  async importar(archivo: File): Promise<ImportarHistorialResponse> {
    const formulario = new FormData();
    formulario.append('archivo', archivo);

    const { data } = await api.post<ImportarHistorialResponse>(
      '/historial-academico/importar',
      formulario,
      {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      },
    );
    return data;
  },
};

// ==========================================
// MÓDULO 6: MALLA CURRICULAR DINÁMICA
// ==========================================

export const mallaDinamicaService = {
  async getMisPlanes(
    fallbackPlan?: PlanEstudio | null,
  ): Promise<PlanEstudio[]> {
    try {
      const { data } = await api.get<unknown>('/malla-dinamica/mis-planes');
      const normalized = normalizeMisPlanesResponse(data);
      if (normalized.length > 0) {
        return normalized;
      }
      return fallbackPlan ? [fallbackPlan] : [];
    } catch {
      return fallbackPlan ? [fallbackPlan] : [];
    }
  },

  async getByPlan(
    planEstudioId: number,
    usuarioId?: number,
  ): Promise<MallaDinamicaResponse> {
    const { data } = await api.get<unknown>(
      `/malla-dinamica/plan/${planEstudioId}`,
      {
        params: usuarioId ? { usuarioId } : undefined,
      },
    );
    return normalizeMallaDinamicaResponse(data);
  },

  async simular(payload: SimularMallaPayload): Promise<SimularMallaResponse> {
    const { data } = await api.post<unknown>('/malla-dinamica/simular', payload);
    return normalizeSimularMallaResponse(data);
  },
};

// ==========================================
// MÓDULO 7: INFORMES ACADÉMICOS
// ==========================================

export const informesService = {
  async getMalla(planEstudioId: number): Promise<InformeMallaResponse> {
    const { data } = await api.get<unknown>(`/informes/malla/${planEstudioId}`);
    return normalizeInformeMallaResponse(data);
  },

  async getAvanceEstudiante(params: {
    planEstudioId: number;
    usuarioId?: number;
  }): Promise<InformeAvanceEstudianteResponse> {
    const query: Record<string, number> = {
      planEstudioId: params.planEstudioId,
    };
    if (params.usuarioId) {
      query.usuarioId = params.usuarioId;
    }
    const { data } = await api.get<unknown>('/informes/avance-estudiante', {
      params: query,
    });
    return normalizeInformeAvanceResponse(data);
  },

  async getResumenOferta(): Promise<InformeResumenOfertaResponse> {
    const { data } = await api.get<unknown>('/informes/resumen-oferta');
    return normalizeInformeResumenOfertaResponse(data);
  },

  async getEstudiantes(): Promise<MallaEstudianteResumen[]> {
    const { data } = await api.get<MallaEstudianteResumen[]>(
      '/informes/estudiantes',
    );
    return Array.isArray(data) ? data : [];
  },
};
