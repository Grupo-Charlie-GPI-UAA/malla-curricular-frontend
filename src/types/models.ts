export type PermissionLevel = 'NONE' | 'READ' | 'WRITE';

export type PermissionModuleKey =
  | 'usuarios'
  | 'estructura'
  | 'asignaturas'
  | 'prerrequisitos'
  | 'historial'
  | 'malla_dinamica'
  | 'informes';

export type RolePermissionsMap = Record<PermissionModuleKey, PermissionLevel>;

export interface Rol {
  id: number;
  nombre: string;
  descripcion: string | null;
  activo: boolean;
  es_sistema?: boolean;
  permisos?: Partial<RolePermissionsMap> | null;
}

export interface CreateRolPayload {
  nombre: string;
  descripcion?: string;
  activo?: boolean;
  permisos?: RolePermissionsMap;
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
  plan_estudio_id?: number | null;
  plan_estudio?: PlanEstudio | null;
}

export interface CreateUsuarioPayload {
  nombre_completo: string;
  ci: string;
  email: string;
  password: string;
  activo?: boolean;
  rol_id: number;
  plan_estudio_id?: number | null;
}

export type UpdateUsuarioPayload = Partial<CreateUsuarioPayload>;

export interface Facultad {
  id: number;
  codigo: string;
  nombre: string;
  activo: boolean;
  alumnos_cursando?: number;
  inscriptos?: number;
  cursando?: number;
  finalizados?: number;
  inactivos?: number;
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
  alumnos_cursando?: number;
  inscriptos?: number;
  cursando?: number;
  finalizados?: number;
  inactivos?: number;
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
  alumnos_cursando?: number;
  inscriptos?: number;
  cursando?: number;
  finalizados?: number;
  inactivos?: number;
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
  alumnos_cursando?: number;
  alumnos_aprobados?: number;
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

/** Módulo 4 — Correlativa directa: `plan_asignatura` exige aprobar `requisito`. */
export interface Correlativa {
  id: number;
  plan_asignatura_id: number;
  plan_asignatura: PlanAsignatura;
  requisito_plan_asignatura_id: number;
  requisito: PlanAsignatura;
}

export interface CreateCorrelativaPayload {
  plan_asignatura_id: number;
  requisito_plan_asignatura_id: number;
}

export type UpdateCorrelativaPayload = Partial<CreateCorrelativaPayload>;

/** Módulo 4 — Créditos aprobados necesarios para habilitar una materia. */
export interface RequisitoCreditos {
  id: number;
  plan_asignatura_id: number;
  plan_asignatura: PlanAsignatura;
  creditos_minimos: number;
}

export interface CreateRequisitoCreditosPayload {
  plan_asignatura_id: number;
  creditos_minimos: number;
}

export type UpdateRequisitoCreditosPayload =
  Partial<CreateRequisitoCreditosPayload>;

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

// ==========================================
// MÓDULO 6: MALLA CURRICULAR DINÁMICA
// ==========================================

export type EstadoMateriaMalla =
  | 'APROBADO'
  | 'CONVALIDADO'
  | 'EN_CURSO'
  | 'HABILITADA'
  | 'REPROBADO'
  | 'BLOQUEADA';

export interface MallaPrerrequisitoRef {
  plan_asignatura_id: number;
  asignatura_id: number | null;
  codigo: string;
  nombre: string;
  numero_semestre?: number;
  cumplido?: boolean;
}

export interface MallaHistorialResumen {
  id?: number;
  periodo: string | null;
  nota: number | null;
  estado: string;
  intento?: number | null;
}

export interface MallaMateriaNodo {
  plan_asignatura_id: number;
  asignatura_id: number | null;
  codigo: string;
  nombre: string;
  creditos: number;
  horas_teoricas?: number;
  horas_practicas?: number;
  numero_semestre: number;
  orden: number;
  tipo: TipoPlanAsignatura;
  es_slot_optativa?: boolean;
  estado: EstadoMateriaMalla;
  creditos_minimos_requeridos: number | null;
  cumple_creditos_minimos?: boolean;
  prerrequisitos: MallaPrerrequisitoRef[];
  desbloquea: MallaPrerrequisitoRef[];
  motivos_bloqueo: string[];
  historial: MallaHistorialResumen | null;
}

export interface MallaSemestreColumna {
  numero_semestre: number;
  total_creditos: number;
  materias: MallaMateriaNodo[];
}

export interface MallaResumenKpis {
  creditos_aprobados: number;
  creditos_totales: number;
  porcentaje_avance: number;
  materias_totales: number;
  materias_aprobadas: number;
  materias_convalidadas: number;
  materias_en_curso: number;
  materias_habilitadas: number;
  materias_reprobadas: number;
  materias_bloqueadas: number;
}

export interface MallaEstudianteResumen {
  id: number;
  nombre_completo: string;
  ci: string;
  email: string;
  plan_estudio_id?: number | null;
  plan_estudio?: PlanEstudio | null;
}

export interface MallaPlanResumen {
  id: number;
  nombre_plan: string;
  codigo_resolucion: string;
  anio_vigencia: number;
  total_creditos: number;
  vigente?: boolean;
  carrera?: {
    id: number;
    codigo: string;
    nombre: string;
    titulo_otorgado?: string;
    duracion_semestres?: number;
    facultad?: {
      id: number;
      codigo: string;
      nombre: string;
    };
  };
}

export interface MallaDinamicaResponse {
  plan_estudio: MallaPlanResumen;
  estudiante: MallaEstudianteResumen | null;
  es_simulacion?: boolean;
  resumen: MallaResumenKpis;
  semestres: MallaSemestreColumna[];
}

export interface SimularMallaPayload {
  plan_estudio_id: number;
  asignaturas_aprobadas_ids: number[];
}

export interface SimularMallaResponse extends MallaDinamicaResponse {
  asignaturas_simuladas_ids?: number[];
}

// ==========================================
// MÓDULO 7: INFORMES ACADÉMICOS
// ==========================================

export interface InformeMallaMateria {
  plan_asignatura_id: number;
  asignatura_id: number | null;
  numero_semestre: number;
  orden: number;
  codigo: string;
  nombre: string;
  tipo: TipoPlanAsignatura;
  creditos: number;
  horas_teoricas: number;
  horas_practicas: number;
  prerrequisitos: string[];
  creditos_minimos: number | null;
  alumnos_cursando?: number;
  alumnos_aprobados?: number;
}

export interface InformeMallaSemestre {
  numero_semestre: number;
  total_materias: number;
  total_creditos: number;
  materias: InformeMallaMateria[];
}

export interface InformeMallaResponse {
  fecha_emision: string;
  plan_estudio: MallaPlanResumen;
  resumen: {
    total_semestres: number;
    total_materias: number;
    total_obligatorias: number;
    total_optativas: number;
    creditos_cargados: number;
    total_correlativas: number;
    total_requisitos_creditos: number;
    alumnos_cursando?: number;
    alumnos_aprobados?: number;
  };
  semestres: InformeMallaSemestre[];
}

export interface InformeAvanceMateria {
  plan_asignatura_id: number;
  asignatura_id: number | null;
  numero_semestre: number;
  codigo: string;
  nombre: string;
  tipo: TipoPlanAsignatura;
  creditos: number;
  estado: EstadoMateriaMalla;
  periodo: string | null;
  nota: number | null;
  intento: number | null;
  motivos_bloqueo: string[];
}

export interface InformeAvanceEstudianteResponse {
  fecha_emision: string;
  estudiante: MallaEstudianteResumen | null;
  plan_estudio: MallaPlanResumen;
  resumen: {
    creditos_aprobados: number;
    creditos_totales: number;
    creditos_pendientes: number;
    porcentaje_avance: number;
    promedio_general: number | null;
    materias_totales: number;
    materias_aprobadas: number;
    materias_convalidadas: number;
    materias_en_curso: number;
    materias_habilitadas: number;
    materias_reprobadas: number;
    materias_bloqueadas: number;
  };
  detalle: InformeAvanceMateria[];
}

export interface InformeOfertaCarrera {
  id: number;
  codigo: string;
  nombre: string;
  titulo_otorgado: string;
  duracion_semestres: number;
  activo: boolean;
  total_planes: number;
  planes_vigentes: number;
}

export interface InformeOfertaFacultad {
  id: number;
  codigo: string;
  nombre: string;
  activo: boolean;
  total_carreras: number;
  carreras_activas: number;
  total_planes: number;
  planes_vigentes: number;
  total_asignaturas_plan: number;
  alumnos_cursando?: number;
  inscriptos?: number;
  cursando?: number;
  finalizados?: number;
  inactivos?: number;
  carreras: InformeOfertaCarrera[];
}

export interface InformeResumenOfertaResponse {
  fecha_emision: string;
  resumen: {
    total_facultades: number;
    facultades_activas: number;
    total_carreras: number;
    carreras_activas: number;
    total_planes: number;
    planes_vigentes: number;
    total_asignaturas_catalogo: number;
    asignaturas_activas: number;
    alumnos_cursando?: number;
    inscriptos?: number;
    cursando?: number;
    finalizados?: number;
    inactivos?: number;
  };
  facultades: InformeOfertaFacultad[];
}
