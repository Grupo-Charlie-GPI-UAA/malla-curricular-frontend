export interface Rol {
  id: number;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
}

export interface CreateRolPayload {
  nombre: string;
  descripcion?: string;
  activo?: boolean;
}

export type UpdateRolPayload = Partial<CreateRolPayload>;

export interface Usuario {
  id: number;
  nombre_completo: string;
  ci: string;
  email: string;
  activo: boolean;
  created_at: string;
  rol_id: number;
  rol?: Rol;
}

export interface CreateUsuarioPayload {
  nombre_completo: string;
  ci: string;
  email: string;
  password: string;
  activo?: boolean;
  rol_id: number;
}

export type UpdateUsuarioPayload = Partial<CreateUsuarioPayload>;

export interface Facultad {
  id: number;
  codigo: string;
  nombre: string;
  activo: boolean;
}

export interface CreateFacultadPayload {
  codigo: string;
  nombre: string;
  activo?: boolean;
}

export type UpdateFacultadPayload = Partial<CreateFacultadPayload>;

export interface Carrera {
  id: number;
  codigo: string;
  nombre: string;
  titulo_otorgado: string;
  duracion_semestres: number;
  activo: boolean;
  facultad_id: number;
  facultad?: Facultad;
}

export interface CreateCarreraPayload {
  codigo: string;
  nombre: string;
  titulo_otorgado: string;
  duracion_semestres: number;
  activo?: boolean;
  facultad_id: number;
}

export type UpdateCarreraPayload = Partial<CreateCarreraPayload>;

export interface PlanEstudio {
  id: number;
  codigo_resolucion: string;
  anio_vigencia: number;
  nombre_plan: string;
  total_creditos: number;
  vigente: boolean;
  carrera_id: number;
  carrera?: Carrera;
}

export interface CreatePlanEstudioPayload {
  codigo_resolucion: string;
  anio_vigencia: number;
  nombre_plan: string;
  total_creditos: number;
  vigente?: boolean;
  carrera_id: number;
}

export type UpdatePlanEstudioPayload = Partial<CreatePlanEstudioPayload>;

export interface Asignatura {
  id: number;
  codigo: string;
  nombre: string;
  creditos: number;
  horas_teoricas: number;
  horas_practicas: number;
  activo: boolean;
}

export interface CreateAsignaturaPayload {
  codigo: string;
  nombre: string;
  creditos: number;
  horas_teoricas: number;
  horas_practicas: number;
  activo?: boolean;
}

export type UpdateAsignaturaPayload = Partial<CreateAsignaturaPayload>;

export type TipoPlanAsignatura = 'OBLIGATORIA' | 'OPTATIVA';

export interface PlanAsignatura {
  id: number;
  numero_semestre: number;
  tipo: TipoPlanAsignatura;
  orden: number;
  plan_estudio_id: number;
  plan_estudio?: PlanEstudio;
  asignatura_id: number | null;
  asignatura: Asignatura | null;
}

export interface CreatePlanAsignaturaPayload {
  numero_semestre: number;
  tipo: TipoPlanAsignatura;
  orden?: number;
  plan_estudio_id: number;
  asignatura_id?: number | null;
}

export type UpdatePlanAsignaturaPayload = Partial<CreatePlanAsignaturaPayload>;

export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  access_token: string;
  usuario: Usuario;
}

// ==========================================
// MÓDULO 4: PRERREQUISITOS
// ==========================================

export interface Prerrequisito {
  id: number;
  asignaturaCodigo: string;
  asignaturaNombre: string;
  prerrequisitoCodigo: string;
  prerrequisitoNombre: string;
}

export interface PrerrequisitoForm {
  asignaturaCodigo: string;
  prerrequisitoCodigo: string;
}

// ==========================================
// MÓDULO 5: HISTORIAL ACADÉMICO
// ==========================================

export type EstadoAsignatura =
  | 'APROBADA'
  | 'REPROBADA'
  | 'EN CURSO';

export interface AsignaturaHistorial {
  codigo: string;
  nombre: string;
  periodo: string;
  creditos: number;
  calificacion: number | null;
  estado: EstadoAsignatura;
}

export interface HistorialEstudiante {
  id: number;
  matricula: string;
  ci: string;
  nombre: string;
  carrera: string;
  plan: string;
  asignaturas: AsignaturaHistorial[];
}


