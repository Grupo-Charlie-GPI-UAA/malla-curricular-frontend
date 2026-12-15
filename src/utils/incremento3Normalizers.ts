import type {
  EstadoMateriaMalla,
  InformeAvanceEstudianteResponse,
  InformeAvanceMateria,
  InformeMallaMateria,
  InformeMallaResponse,
  InformeMallaSemestre,
  InformeOfertaCarrera,
  InformeOfertaFacultad,
  InformeResumenOfertaResponse,
  MallaDinamicaResponse,
  MallaEstudianteResumen,
  MallaHistorialResumen,
  MallaMateriaNodo,
  MallaPlanResumen,
  MallaPrerrequisitoRef,
  MallaResumenKpis,
  MallaSemestreColumna,
  PlanEstudio,
  SimularMallaResponse,
  TipoPlanAsignatura,
} from '../types/models';

type RawRecord = Record<string, unknown>;

function isRecord(value: unknown): value is RawRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asNumber(value: unknown, fallback = 0): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

function asNullableNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = asNumber(value, Number.NaN);
  return Number.isFinite(parsed) ? parsed : null;
}

function asString(value: unknown, fallback = ''): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  return fallback;
}

function asBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === 'boolean') return value;
  return fallback;
}

export function normalizeEstadoMateria(raw: unknown): EstadoMateriaMalla {
  const normalized = asString(raw).trim().toUpperCase().replace(/\s+/g, '_');
  if (
    normalized === 'APROBADO' ||
    normalized === 'APROBADA' ||
    normalized === 'APROBADO_SIMULADO'
  ) {
    return 'APROBADO';
  }
  if (normalized === 'CONVALIDADO' || normalized === 'CONVALIDADA') {
    return 'CONVALIDADO';
  }
  if (normalized === 'EN_CURSO' || normalized === 'CURSANDO') return 'EN_CURSO';
  if (
    normalized === 'HABILITADA' ||
    normalized === 'HABILITADO' ||
    normalized === 'DISPONIBLE'
  ) {
    return 'HABILITADA';
  }
  if (normalized === 'REPROBADO' || normalized === 'REPROBADA') {
    return 'REPROBADO';
  }
  return 'BLOQUEADA';
}

function normalizeTipo(raw: unknown): TipoPlanAsignatura {
  return asString(raw).trim().toUpperCase() === 'OPTATIVA'
    ? 'OPTATIVA'
    : 'OBLIGATORIA';
}

function normalizePlanResumen(raw: unknown): MallaPlanResumen {
  const src = isRecord(raw) ? raw : {};
  const rawCarrera = isRecord(src.carrera) ? src.carrera : null;
  const rawFacultad =
    rawCarrera && isRecord(rawCarrera.facultad) ? rawCarrera.facultad : null;

  return {
    id: asNumber(src.id),
    nombre_plan: asString(src.nombre_plan ?? src.nombre, 'Plan de Estudio'),
    codigo_resolucion: asString(src.codigo_resolucion, '—'),
    anio_vigencia: asNumber(src.anio_vigencia),
    total_creditos: asNumber(src.total_creditos),
    vigente:
      typeof src.vigente === 'boolean' ? src.vigente : undefined,
    carrera: rawCarrera
      ? {
          id: asNumber(rawCarrera.id),
          codigo: asString(rawCarrera.codigo),
          nombre: asString(rawCarrera.nombre),
          titulo_otorgado: rawCarrera.titulo_otorgado
            ? asString(rawCarrera.titulo_otorgado)
            : undefined,
          duracion_semestres: rawCarrera.duracion_semestres
            ? asNumber(rawCarrera.duracion_semestres)
            : undefined,
          facultad: rawFacultad
            ? {
                id: asNumber(rawFacultad.id),
                codigo: asString(rawFacultad.codigo),
                nombre: asString(rawFacultad.nombre),
              }
            : undefined,
        }
      : undefined,
  };
}

function normalizeEstudianteResumen(
  raw: unknown,
): MallaEstudianteResumen | null {
  if (!isRecord(raw)) return null;
  const id = asNumber(raw.id, 0);
  const nombre = asString(raw.nombre_completo ?? raw.nombre);
  if (!id && !nombre) return null;
  return {
    id,
    nombre_completo: nombre || `Estudiante #${id}`,
    ci: asString(raw.ci, '—'),
    email: asString(raw.email, ''),
    plan_estudio_id: asNullableNumber(raw.plan_estudio_id),
  };
}

function normalizePrerrequisitoRef(raw: unknown): MallaPrerrequisitoRef | null {
  if (typeof raw === 'number') {
    return {
      plan_asignatura_id: raw,
      asignatura_id: null,
      codigo: `#${raw}`,
      nombre: `Materia #${raw}`,
    };
  }
  if (!isRecord(raw)) return null;
  const asignaturaObj = isRecord(raw.asignatura) ? raw.asignatura : null;
  const planAsigId = asNumber(
    raw.plan_asignatura_id ?? raw.requisito_plan_asignatura_id ?? raw.id,
    0,
  );
  const asignaturaId = asNullableNumber(
    raw.asignatura_id ?? asignaturaObj?.id,
  );
  const codigo = asString(raw.codigo ?? asignaturaObj?.codigo, '—');
  const nombre = asString(raw.nombre ?? asignaturaObj?.nombre, codigo);

  return {
    plan_asignatura_id: planAsigId,
    asignatura_id: asignaturaId,
    codigo,
    nombre,
    numero_semestre: raw.numero_semestre
      ? asNumber(raw.numero_semestre)
      : undefined,
    cumplido:
      typeof raw.cumplido === 'boolean'
        ? raw.cumplido
        : typeof raw.aprobada === 'boolean'
          ? raw.aprobada
          : undefined,
  };
}

function normalizeMotivos(raw: unknown): string[] {
  if (Array.isArray(raw)) {
    return raw
      .map((item) => {
        if (typeof item === 'string') return item.trim();
        if (isRecord(item)) {
          return asString(item.motivo ?? item.mensaje ?? item.descripcion).trim();
        }
        return '';
      })
      .filter(Boolean);
  }
  if (typeof raw === 'string' && raw.trim()) {
    return [raw.trim()];
  }
  return [];
}

function normalizeHistorialResumen(raw: unknown, nodeSrc: RawRecord): MallaHistorialResumen | null {
  if (isRecord(raw)) {
    return {
      id: raw.id ? asNumber(raw.id) : undefined,
      periodo: raw.periodo ? asString(raw.periodo) : null,
      nota: asNullableNumber(raw.nota ?? raw.calificacion),
      estado: asString(raw.estado),
      intento: asNullableNumber(raw.intento),
    };
  }
  const nota = asNullableNumber(nodeSrc.nota ?? nodeSrc.calificacion);
  const periodo = nodeSrc.periodo ? asString(nodeSrc.periodo) : null;
  const intento = asNullableNumber(nodeSrc.intento);
  if (nota !== null || periodo !== null || intento !== null) {
    return {
      periodo,
      nota,
      estado: asString(nodeSrc.estado),
      intento,
    };
  }
  return null;
}

function normalizeMateriaNodo(
  raw: unknown,
  fallbackSemestre = 1,
  fallbackOrden = 1,
): MallaMateriaNodo {
  const src = isRecord(raw) ? raw : {};
  const asigObj = isRecord(src.asignatura) ? src.asignatura : null;
  const planAsigId = asNumber(src.plan_asignatura_id ?? src.id, 0);
  const asignaturaId = asNullableNumber(src.asignatura_id ?? asigObj?.id);
  const esSlot =
    typeof src.es_slot_optativa === 'boolean'
      ? src.es_slot_optativa
      : asignaturaId === null && !asigObj;
  const codigo = asString(
    src.codigo ?? asigObj?.codigo,
    esSlot ? 'OPTATIVA' : '—',
  );
  const nombre = asString(
    src.nombre ?? asigObj?.nombre,
    esSlot ? 'Espacio reservado — Asignatura Optativa' : 'Asignatura sin nombre',
  );

  const rawPrereqs =
    src.prerrequisitos ??
    src.correlativas ??
    src.requisitos ??
    src.correlativas_requeridas ??
    [];
  const prerrequisitos = Array.isArray(rawPrereqs)
    ? rawPrereqs
        .map(normalizePrerrequisitoRef)
        .filter((x): x is MallaPrerrequisitoRef => x !== null)
    : [];

  const rawDesbloquea =
    src.desbloquea ?? src.dependientes ?? src.habilita ?? [];
  const desbloquea = Array.isArray(rawDesbloquea)
    ? rawDesbloquea
        .map(normalizePrerrequisitoRef)
        .filter((x): x is MallaPrerrequisitoRef => x !== null)
    : [];

  const creditosMinimos = asNullableNumber(
    src.creditos_minimos_requeridos ??
      src.creditos_minimos ??
      src.requisito_creditos,
  );

  const motivos = normalizeMotivos(
    src.motivos_bloqueo ?? src.motivo_bloqueo ?? src.razones_bloqueo,
  );

  return {
    plan_asignatura_id: planAsigId,
    asignatura_id: asignaturaId,
    codigo,
    nombre,
    creditos: asNumber(src.creditos ?? asigObj?.creditos, 0),
    horas_teoricas:
      src.horas_teoricas !== undefined || asigObj?.horas_teoricas !== undefined
        ? asNumber(src.horas_teoricas ?? asigObj?.horas_teoricas, 0)
        : undefined,
    horas_practicas:
      src.horas_practicas !== undefined || asigObj?.horas_practicas !== undefined
        ? asNumber(src.horas_practicas ?? asigObj?.horas_practicas, 0)
        : undefined,
    numero_semestre: asNumber(src.numero_semestre ?? src.semestre, fallbackSemestre),
    orden: asNumber(src.orden, fallbackOrden),
    tipo: normalizeTipo(src.tipo),
    es_slot_optativa: esSlot,
    estado: normalizeEstadoMateria(src.estado),
    creditos_minimos_requeridos: creditosMinimos,
    cumple_creditos_minimos:
      typeof src.cumple_creditos_minimos === 'boolean'
        ? src.cumple_creditos_minimos
        : undefined,
    prerrequisitos,
    desbloquea,
    motivos_bloqueo: motivos,
    historial: normalizeHistorialResumen(src.historial ?? src.ultimo_historial, src),
  };
}

function hydrateDesbloquea(semestres: MallaSemestreColumna[]): void {
  const allNodes = semestres.flatMap((s) => s.materias);
  const byPlanAsigId = new Map<number, MallaMateriaNodo>();
  const byAsigId = new Map<number, MallaMateriaNodo>();

  for (const node of allNodes) {
    if (node.plan_asignatura_id) {
      byPlanAsigId.set(node.plan_asignatura_id, node);
    }
    if (node.asignatura_id) {
      byAsigId.set(node.asignatura_id, node);
    }
  }

  // Enrich prereq refs with known node metadata and compute reverse `desbloquea` if missing
  for (const node of allNodes) {
    node.prerrequisitos = node.prerrequisitos.map((ref) => {
      const target =
        byPlanAsigId.get(ref.plan_asignatura_id) ??
        (ref.asignatura_id ? byAsigId.get(ref.asignatura_id) : undefined);
      if (!target) return ref;
      return {
        ...ref,
        plan_asignatura_id: target.plan_asignatura_id,
        asignatura_id: target.asignatura_id,
        codigo: ref.codigo === '—' || ref.codigo.startsWith('#') ? target.codigo : ref.codigo,
        nombre:
          !ref.nombre || ref.nombre.startsWith('Materia #')
            ? target.nombre
            : ref.nombre,
        numero_semestre: ref.numero_semestre ?? target.numero_semestre,
        cumplido:
          ref.cumplido !== undefined
            ? ref.cumplido
            : target.estado === 'APROBADO' || target.estado === 'CONVALIDADO',
      };
    });
  }

  for (const node of allNodes) {
    for (const req of node.prerrequisitos) {
      const reqNode =
        byPlanAsigId.get(req.plan_asignatura_id) ??
        (req.asignatura_id ? byAsigId.get(req.asignatura_id) : undefined);
      if (!reqNode) continue;
      const alreadyExists = reqNode.desbloquea.some(
        (d) =>
          (d.plan_asignatura_id &&
            d.plan_asignatura_id === node.plan_asignatura_id) ||
          (d.asignatura_id &&
            node.asignatura_id &&
            d.asignatura_id === node.asignatura_id),
      );
      if (!alreadyExists) {
        reqNode.desbloquea.push({
          plan_asignatura_id: node.plan_asignatura_id,
          asignatura_id: node.asignatura_id,
          codigo: node.codigo,
          nombre: node.nombre,
          numero_semestre: node.numero_semestre,
        });
      }
    }
  }
}

function buildResumenFromSemestres(
  semestres: MallaSemestreColumna[],
  planTotalCreditos: number,
  rawResumen?: unknown,
): MallaResumenKpis {
  const src = isRecord(rawResumen) ? rawResumen : {};
  const all = semestres.flatMap((s) => s.materias);

  let aprobadas = 0;
  let convalidadas = 0;
  let enCurso = 0;
  let habilitadas = 0;
  let reprobadas = 0;
  let bloqueadas = 0;
  let creditosAprobados = 0;
  let creditosSumados = 0;

  for (const m of all) {
    creditosSumados += m.creditos;
    if (m.estado === 'APROBADO') {
      aprobadas += 1;
      creditosAprobados += m.creditos;
    } else if (m.estado === 'CONVALIDADO') {
      convalidadas += 1;
      creditosAprobados += m.creditos;
    } else if (m.estado === 'EN_CURSO') {
      enCurso += 1;
    } else if (m.estado === 'HABILITADA') {
      habilitadas += 1;
    } else if (m.estado === 'REPROBADO') {
      reprobadas += 1;
    } else {
      bloqueadas += 1;
    }
  }

  const totalCreditos =
    asNumber(src.creditos_totales ?? src.total_creditos, 0) ||
    planTotalCreditos ||
    creditosSumados;

  const rawCreditosAprob =
    src.creditos_aprobados_simulados ?? src.creditos_aprobados;
  const finalCreditosAprobados =
    rawCreditosAprob !== undefined
      ? asNumber(rawCreditosAprob, creditosAprobados)
      : creditosAprobados;

  const computedPct =
    totalCreditos > 0
      ? Math.min(100, Math.round((finalCreditosAprobados / totalCreditos) * 1000) / 10)
      : 0;

  return {
    creditos_aprobados: finalCreditosAprobados,
    creditos_totales: totalCreditos,
    porcentaje_avance:
      src.porcentaje_avance !== undefined
        ? asNumber(src.porcentaje_avance, computedPct)
        : computedPct,
    materias_totales:
      src.materias_totales !== undefined || src.total_materias !== undefined
        ? asNumber(src.materias_totales ?? src.total_materias, all.length)
        : all.length,
    materias_aprobadas:
      src.materias_aprobadas !== undefined ||
      src.aprobadas_simuladas !== undefined
        ? asNumber(
            src.materias_aprobadas ?? src.aprobadas_simuladas,
            aprobadas + convalidadas,
          )
        : aprobadas + convalidadas,
    materias_convalidadas:
      src.materias_convalidadas !== undefined
        ? asNumber(src.materias_convalidadas, convalidadas)
        : convalidadas,
    materias_en_curso:
      src.materias_en_curso !== undefined
        ? asNumber(src.materias_en_curso, enCurso)
        : enCurso,
    materias_habilitadas:
      src.materias_habilitadas !== undefined || src.habilitadas !== undefined
        ? asNumber(src.materias_habilitadas ?? src.habilitadas, habilitadas)
        : habilitadas,
    materias_reprobadas:
      src.materias_reprobadas !== undefined
        ? asNumber(src.materias_reprobadas, reprobadas)
        : reprobadas,
    materias_bloqueadas:
      src.materias_bloqueadas !== undefined || src.bloqueadas !== undefined
        ? asNumber(src.materias_bloqueadas ?? src.bloqueadas, bloqueadas)
        : bloqueadas,
  };
}

export function normalizeMallaDinamicaResponse(
  raw: unknown,
): MallaDinamicaResponse {
  const src = isRecord(raw) ? raw : {};
  const rawPlan = isRecord(src.plan_estudio)
    ? src.plan_estudio
    : isRecord(src.plan)
      ? src.plan
      : {};
  const planWithCarrera =
    !rawPlan.carrera && isRecord(src.carrera)
      ? { ...rawPlan, carrera: src.carrera }
      : rawPlan;
  const planEstudio = normalizePlanResumen(planWithCarrera);
  const estudiante = normalizeEstudianteResumen(src.estudiante ?? src.usuario);

  let semestres: MallaSemestreColumna[] = [];

  if (Array.isArray(src.semestres)) {
    semestres = src.semestres
      .map((rawSem, idx) => {
        const semObj = isRecord(rawSem) ? rawSem : {};
        const numero = asNumber(
          semObj.numero_semestre ?? semObj.semestre ?? semObj.numero,
          idx + 1,
        );
        const rawMaterias = Array.isArray(semObj.materias)
          ? semObj.materias
          : Array.isArray(semObj.asignaturas)
            ? semObj.asignaturas
            : [];
        const materias = rawMaterias
          .map((m, mIdx) => normalizeMateriaNodo(m, numero, mIdx + 1))
          .sort((a, b) => a.orden - b.orden || a.plan_asignatura_id - b.plan_asignatura_id);
        const totalCreditos =
          semObj.total_creditos !== undefined
            ? asNumber(semObj.total_creditos)
            : materias.reduce((acc, m) => acc + m.creditos, 0);
        return {
          numero_semestre: numero,
          total_creditos: totalCreditos,
          materias,
        };
      })
      .sort((a, b) => a.numero_semestre - b.numero_semestre);
  } else if (Array.isArray(src.materias ?? src.asignaturas)) {
    const rawList = (src.materias ?? src.asignaturas) as unknown[];
    const grouped = new Map<number, MallaMateriaNodo[]>();
    rawList.forEach((rawItem, idx) => {
      const node = normalizeMateriaNodo(rawItem, 1, idx + 1);
      const list = grouped.get(node.numero_semestre) ?? [];
      list.push(node);
      grouped.set(node.numero_semestre, list);
    });
    semestres = Array.from(grouped.entries())
      .sort(([a], [b]) => a - b)
      .map(([numero, list]) => {
        const sorted = [...list].sort(
          (a, b) => a.orden - b.orden || a.plan_asignatura_id - b.plan_asignatura_id,
        );
        return {
          numero_semestre: numero,
          total_creditos: sorted.reduce((acc, m) => acc + m.creditos, 0),
          materias: sorted,
        };
      });
  }

  hydrateDesbloquea(semestres);

  const mergedResumenSrc: RawRecord = {
    ...(isRecord(src.resumen)
      ? src.resumen
      : isRecord(src.kpis)
        ? src.kpis
        : isRecord(src.estadisticas)
          ? src.estadisticas
          : {}),
    ...(src.creditos_totales !== undefined
      ? { creditos_totales: src.creditos_totales }
      : {}),
    ...(src.creditos_aprobados !== undefined
      ? { creditos_aprobados: src.creditos_aprobados }
      : {}),
    ...(src.creditos_aprobados_simulados !== undefined
      ? { creditos_aprobados_simulados: src.creditos_aprobados_simulados }
      : {}),
    ...(src.porcentaje_avance !== undefined
      ? { porcentaje_avance: src.porcentaje_avance }
      : {}),
  };

  const resumen = buildResumenFromSemestres(
    semestres,
    planEstudio.total_creditos,
    mergedResumenSrc,
  );

  return {
    plan_estudio: planEstudio,
    estudiante,
    es_simulacion:
      typeof src.es_simulacion === 'boolean' ? src.es_simulacion : undefined,
    resumen,
    semestres,
  };
}

export function normalizeSimularMallaResponse(
  raw: unknown,
): SimularMallaResponse {
  const base = normalizeMallaDinamicaResponse(raw);
  const src = isRecord(raw) ? raw : {};
  const simuladas = Array.isArray(src.asignaturas_simuladas_ids)
    ? src.asignaturas_simuladas_ids.map((id) => asNumber(id)).filter(Boolean)
    : Array.isArray(src.asignaturas_aprobadas_ids)
      ? src.asignaturas_aprobadas_ids.map((id) => asNumber(id)).filter(Boolean)
      : undefined;

  return {
    ...base,
    es_simulacion: true,
    asignaturas_simuladas_ids: simuladas,
  };
}

export function normalizeInformeMallaResponse(
  raw: unknown,
): InformeMallaResponse {
  const src = isRecord(raw) ? raw : {};
  const rawPlan = isRecord(src.plan_estudio)
    ? src.plan_estudio
    : isRecord(src.plan)
      ? src.plan
      : {};
  const rawCarrera = isRecord(src.carrera) ? src.carrera : null;
  const planWithCarrera =
    !rawPlan.carrera && rawCarrera
      ? {
          ...rawPlan,
          carrera: {
            ...rawCarrera,
            ...(isRecord(src.facultad) && !rawCarrera.facultad
              ? { facultad: src.facultad }
              : {}),
          },
        }
      : rawPlan;
  const planEstudio = normalizePlanResumen(planWithCarrera);
  const fechaEmision = asString(
    src.fecha_emision ?? src.generado_en,
    new Date().toISOString(),
  );

  const mapMateria = (
    rawItem: unknown,
    fallbackSem = 1,
    fallbackOrden = 1,
  ): InformeMallaMateria => {
    const item = isRecord(rawItem) ? rawItem : {};
    const asig = isRecord(item.asignatura) ? item.asignatura : null;
    const rawPrereqs =
      item.prerrequisitos ?? item.correlativas ?? item.requisitos ?? [];
    const prerrequisitos: string[] = Array.isArray(rawPrereqs)
      ? rawPrereqs
          .map((p) => {
            if (typeof p === 'string') return p;
            if (isRecord(p)) {
              const cod = asString(p.codigo);
              const nom = asString(p.nombre);
              return cod && nom ? `${cod} — ${nom}` : cod || nom;
            }
            return '';
          })
          .filter(Boolean)
      : typeof rawPrereqs === 'string' && rawPrereqs.trim()
        ? [rawPrereqs.trim()]
        : [];

    return {
      plan_asignatura_id: asNumber(item.plan_asignatura_id ?? item.id),
      asignatura_id: asNullableNumber(item.asignatura_id ?? asig?.id),
      numero_semestre: asNumber(item.numero_semestre ?? item.semestre, fallbackSem),
      orden: asNumber(item.orden, fallbackOrden),
      codigo: asString(item.codigo ?? asig?.codigo, 'OPTATIVA'),
      nombre: asString(
        item.nombre ?? asig?.nombre,
        'Espacio reservado — Asignatura Optativa',
      ),
      tipo: normalizeTipo(item.tipo),
      creditos: asNumber(item.creditos ?? asig?.creditos, 0),
      horas_teoricas: asNumber(item.horas_teoricas ?? asig?.horas_teoricas, 0),
      horas_practicas: asNumber(item.horas_practicas ?? asig?.horas_practicas, 0),
      prerrequisitos,
      creditos_minimos: asNullableNumber(
        item.creditos_minimos ?? item.creditos_minimos_requeridos,
      ),
      alumnos_cursando: asNumber(
        item.alumnos_cursando ?? asig?.alumnos_cursando,
        0,
      ),
      alumnos_aprobados: asNumber(
        item.alumnos_aprobados ?? asig?.alumnos_aprobados,
        0,
      ),
    };
  };

  let semestres: InformeMallaSemestre[] = [];
  if (Array.isArray(src.semestres)) {
    semestres = src.semestres
      .map((rawSem, idx) => {
        const sObj = isRecord(rawSem) ? rawSem : {};
        const numero = asNumber(sObj.numero_semestre ?? sObj.semestre, idx + 1);
        const list = Array.isArray(sObj.materias)
          ? sObj.materias
          : Array.isArray(sObj.asignaturas)
            ? sObj.asignaturas
            : [];
        const materias = list
          .map((m, mIdx) => mapMateria(m, numero, mIdx + 1))
          .sort((a, b) => a.orden - b.orden || a.plan_asignatura_id - b.plan_asignatura_id);
        return {
          numero_semestre: numero,
          total_materias: asNumber(sObj.total_materias, materias.length),
          total_creditos: asNumber(
            sObj.total_creditos ?? sObj.creditos_semestre,
            materias.reduce((acc, m) => acc + m.creditos, 0),
          ),
          materias,
        };
      })
      .sort((a, b) => a.numero_semestre - b.numero_semestre);
  } else if (Array.isArray(src.materias ?? src.detalle)) {
    const rawList = (src.materias ?? src.detalle) as unknown[];
    const grouped = new Map<number, InformeMallaMateria[]>();
    rawList.forEach((rawItem, idx) => {
      const m = mapMateria(rawItem, 1, idx + 1);
      const list = grouped.get(m.numero_semestre) ?? [];
      list.push(m);
      grouped.set(m.numero_semestre, list);
    });
    semestres = Array.from(grouped.entries())
      .sort(([a], [b]) => a - b)
      .map(([numero, list]) => ({
        numero_semestre: numero,
        total_materias: list.length,
        total_creditos: list.reduce((acc, m) => acc + m.creditos, 0),
        materias: list.sort((a, b) => a.orden - b.orden),
      }));
  }

  const allMaterias = semestres.flatMap((s) => s.materias);
  const rawRes = isRecord(src.resumen)
    ? src.resumen
    : isRecord(src.totales)
      ? src.totales
      : {};

  return {
    fecha_emision: fechaEmision,
    plan_estudio: planEstudio,
    resumen: {
      total_semestres: asNumber(rawRes.total_semestres, semestres.length),
      total_materias: asNumber(rawRes.total_materias, allMaterias.length),
      total_obligatorias: asNumber(
        rawRes.total_obligatorias ?? rawRes.materias_obligatorias,
        allMaterias.filter((m) => m.tipo === 'OBLIGATORIA').length,
      ),
      total_optativas: asNumber(
        rawRes.total_optativas ?? rawRes.materias_optativas,
        allMaterias.filter((m) => m.tipo === 'OPTATIVA').length,
      ),
      creditos_cargados: asNumber(
        rawRes.creditos_cargados ??
          rawRes.creditos_sumados_materias ??
          rawRes.total_creditos,
        allMaterias.reduce((acc, m) => acc + m.creditos, 0),
      ),
      total_correlativas: asNumber(
        rawRes.total_correlativas,
        allMaterias.reduce((acc, m) => acc + m.prerrequisitos.length, 0),
      ),
      total_requisitos_creditos: asNumber(
        rawRes.total_requisitos_creditos ??
          rawRes.materias_con_requisito_creditos,
        allMaterias.filter((m) => m.creditos_minimos !== null).length,
      ),
      alumnos_cursando: asNumber(
        rawRes.alumnos_cursando ??
          rawRes.total_alumnos_cursando ??
          src.alumnos_cursando,
        0,
      ),
      alumnos_aprobados: asNumber(
        rawRes.alumnos_aprobados ??
          rawRes.total_alumnos_aprobados ??
          src.alumnos_aprobados,
        0,
      ),
    },
    semestres,
  };
}

export function normalizeInformeAvanceResponse(
  raw: unknown,
): InformeAvanceEstudianteResponse {
  const src = isRecord(raw) ? raw : {};
  const rawPlan = isRecord(src.plan_estudio)
    ? src.plan_estudio
    : isRecord(src.plan)
      ? src.plan
      : {};
  const planWithCarrera =
    !rawPlan.carrera && isRecord(src.carrera)
      ? { ...rawPlan, carrera: src.carrera }
      : rawPlan;
  const planEstudio = normalizePlanResumen(planWithCarrera);
  const estudiante = normalizeEstudianteResumen(src.estudiante ?? src.usuario);
  const fechaEmision = asString(
    src.fecha_emision ?? src.generado_en,
    new Date().toISOString(),
  );

  const mapItem = (rawItem: unknown, fallbackSem = 1): InformeAvanceMateria => {
    const item = isRecord(rawItem) ? rawItem : {};
    const asig = isRecord(item.asignatura) ? item.asignatura : null;
    const hist = isRecord(item.historial) ? item.historial : null;
    return {
      plan_asignatura_id: asNumber(item.plan_asignatura_id ?? item.id),
      asignatura_id: asNullableNumber(item.asignatura_id ?? asig?.id),
      numero_semestre: asNumber(item.numero_semestre ?? item.semestre, fallbackSem),
      codigo: asString(item.codigo ?? asig?.codigo, 'OPTATIVA'),
      nombre: asString(
        item.nombre ?? asig?.nombre,
        'Espacio reservado — Asignatura Optativa',
      ),
      tipo: normalizeTipo(item.tipo),
      creditos: asNumber(item.creditos ?? asig?.creditos, 0),
      estado: normalizeEstadoMateria(item.estado),
      periodo:
        item.periodo || hist?.periodo
          ? asString(item.periodo ?? hist?.periodo)
          : null,
      nota: asNullableNumber(item.nota ?? item.calificacion ?? hist?.nota),
      intento: asNullableNumber(item.intento ?? hist?.intento),
      motivos_bloqueo: normalizeMotivos(
        item.motivos_bloqueo ?? item.motivo_bloqueo,
      ),
    };
  };

  let detalle: InformeAvanceMateria[] = [];
  if (Array.isArray(src.detalle ?? src.materias ?? src.asignaturas)) {
    const list = (src.detalle ?? src.materias ?? src.asignaturas) as unknown[];
    detalle = list.map((item) => mapItem(item));
  } else if (Array.isArray(src.semestres)) {
    detalle = src.semestres.flatMap((rawSem, idx) => {
      const sObj = isRecord(rawSem) ? rawSem : {};
      const semNum = asNumber(sObj.numero_semestre ?? sObj.semestre, idx + 1);
      const list = Array.isArray(sObj.materias) ? sObj.materias : [];
      return list.map((m) => mapItem(m, semNum));
    });
  }

  detalle.sort(
    (a, b) =>
      a.numero_semestre - b.numero_semestre ||
      a.codigo.localeCompare(b.codigo),
  );

  const rawRes = isRecord(src.resumen)
    ? src.resumen
    : isRecord(src.resumen_kpi)
      ? src.resumen_kpi
      : {};
  const aprobadas = detalle.filter((d) => d.estado === 'APROBADO').length;
  const convalidadas = detalle.filter((d) => d.estado === 'CONVALIDADO').length;
  const enCurso = detalle.filter((d) => d.estado === 'EN_CURSO').length;
  const habilitadas = detalle.filter((d) => d.estado === 'HABILITADA').length;
  const reprobadas = detalle.filter((d) => d.estado === 'REPROBADO').length;
  const bloqueadas = detalle.filter((d) => d.estado === 'BLOQUEADA').length;

  const creditosAprobadosCalc = detalle
    .filter((d) => d.estado === 'APROBADO' || d.estado === 'CONVALIDADO')
    .reduce((acc, d) => acc + d.creditos, 0);
  const creditosTotalesCalc =
    planEstudio.total_creditos ||
    detalle.reduce((acc, d) => acc + d.creditos, 0);

  const notas = detalle
    .map((d) => d.nota)
    .filter((n): n is number => n !== null && n > 0);
  const promedioCalc =
    notas.length > 0
      ? Math.round((notas.reduce((a, b) => a + b, 0) / notas.length) * 100) / 100
      : null;

  const creditosAprobados = asNumber(
    rawRes.creditos_aprobados ?? rawRes.creditos_acumulados,
    creditosAprobadosCalc,
  );
  const creditosTotales = asNumber(
    rawRes.creditos_totales ?? rawRes.total_creditos,
    creditosTotalesCalc,
  );
  const pctCalc =
    creditosTotales > 0
      ? Math.min(100, Math.round((creditosAprobados / creditosTotales) * 1000) / 10)
      : 0;

  const rawAprob =
    rawRes.materias_aprobadas !== undefined
      ? asNumber(rawRes.materias_aprobadas, aprobadas + convalidadas)
      : rawRes.aprobadas !== undefined
        ? asNumber(rawRes.aprobadas, aprobadas) +
          asNumber(rawRes.convalidadas, convalidadas)
        : aprobadas + convalidadas;

  return {
    fecha_emision: fechaEmision,
    estudiante,
    plan_estudio: planEstudio,
    resumen: {
      creditos_aprobados: creditosAprobados,
      creditos_totales: creditosTotales,
      creditos_pendientes: asNumber(
        rawRes.creditos_pendientes,
        Math.max(0, creditosTotales - creditosAprobados),
      ),
      porcentaje_avance: asNumber(rawRes.porcentaje_avance, pctCalc),
      promedio_general:
        rawRes.promedio_general !== undefined
          ? asNullableNumber(rawRes.promedio_general)
          : promedioCalc,
      materias_totales: asNumber(
        rawRes.materias_totales ?? rawRes.total_materias,
        detalle.length,
      ),
      materias_aprobadas: rawAprob,
      materias_convalidadas: asNumber(
        rawRes.materias_convalidadas ?? rawRes.convalidadas,
        convalidadas,
      ),
      materias_en_curso: asNumber(
        rawRes.materias_en_curso ?? rawRes.en_curso,
        enCurso,
      ),
      materias_habilitadas: asNumber(
        rawRes.materias_habilitadas ?? rawRes.habilitadas,
        habilitadas,
      ),
      materias_reprobadas: asNumber(
        rawRes.materias_reprobadas ?? rawRes.reprobadas,
        reprobadas,
      ),
      materias_bloqueadas: asNumber(
        rawRes.materias_bloqueadas ?? rawRes.bloqueadas,
        bloqueadas,
      ),
    },
    detalle,
  };
}

export function normalizeInformeResumenOfertaResponse(
  raw: unknown,
): InformeResumenOfertaResponse {
  const src = isRecord(raw) ? raw : {};
  const fechaEmision = asString(
    src.fecha_emision ?? src.generado_en,
    new Date().toISOString(),
  );

  const rawFacultades = Array.isArray(src.por_facultad)
    ? src.por_facultad
    : Array.isArray(src.facultades)
      ? src.facultades
      : Array.isArray(src.detalle)
        ? src.detalle
        : [];

  const facultades: InformeOfertaFacultad[] = rawFacultades.map((rawFac) => {
    const f = isRecord(rawFac) ? rawFac : {};
    const rawCarreras = Array.isArray(f.carreras) ? f.carreras : [];
    const carreras: InformeOfertaCarrera[] = rawCarreras.map((rawCar) => {
      const c = isRecord(rawCar) ? rawCar : {};
      return {
        id: asNumber(c.id),
        codigo: asString(c.codigo),
        nombre: asString(c.nombre),
        titulo_otorgado: asString(c.titulo_otorgado, '—'),
        duracion_semestres: asNumber(c.duracion_semestres, 0),
        activo: asBoolean(c.activo ?? c.activa, true),
        total_planes: asNumber(c.total_planes ?? c.planes_count, 0),
        planes_vigentes: asNumber(c.planes_vigentes, 0),
      };
    });

    const totalCarreras = asNumber(
      f.total_carreras ?? f.carreras_count,
      carreras.length,
    );
    const carrerasActivas = asNumber(
      f.carreras_activas,
      carreras.length > 0
        ? carreras.filter((c) => c.activo).length
        : totalCarreras,
    );
    const totalPlanes = asNumber(
      f.total_planes ?? f.planes_count,
      carreras.reduce((acc, c) => acc + c.total_planes, 0),
    );
    const planesVigentes = asNumber(
      f.planes_vigentes,
      carreras.reduce((acc, c) => acc + c.planes_vigentes, 0),
    );
    const cursando = asNumber(f.cursando ?? f.alumnos_cursando, 0);

    return {
      id: asNumber(f.facultad_id ?? f.id),
      codigo: asString(f.codigo),
      nombre: asString(f.nombre),
      activo: asBoolean(f.activa ?? f.activo, true),
      total_carreras: totalCarreras,
      carreras_activas: carrerasActivas,
      total_planes: totalPlanes,
      planes_vigentes: planesVigentes,
      total_asignaturas_plan: asNumber(
        f.total_asignaturas_plan ??
          f.total_asignaturas ??
          f.total_espacios_malla,
        0,
      ),
      alumnos_cursando: cursando,
      inscriptos: asNumber(f.inscriptos ?? f.alumnos_inscriptos, 0),
      cursando,
      finalizados: asNumber(f.finalizados ?? f.alumnos_finalizados, 0),
      inactivos: asNumber(f.inactivos ?? f.alumnos_inactivos, 0),
      carreras,
    };
  });

  const rawRes = isRecord(src.totales_generales)
    ? src.totales_generales
    : isRecord(src.resumen)
      ? src.resumen
      : {};

  const totalCursando = asNumber(
    rawRes.cursando ?? rawRes.alumnos_cursando ?? rawRes.total_alumnos_cursando,
    facultades.reduce((acc, f) => acc + (f.cursando ?? f.alumnos_cursando ?? 0), 0),
  );

  return {
    fecha_emision: fechaEmision,
    resumen: {
      total_facultades: asNumber(rawRes.total_facultades, facultades.length),
      facultades_activas: asNumber(
        rawRes.facultades_activas,
        facultades.filter((f) => f.activo).length,
      ),
      total_carreras: asNumber(
        rawRes.total_carreras,
        facultades.reduce((acc, f) => acc + f.total_carreras, 0),
      ),
      carreras_activas: asNumber(
        rawRes.carreras_activas,
        facultades.reduce((acc, f) => acc + f.carreras_activas, 0),
      ),
      total_planes: asNumber(
        rawRes.total_planes,
        facultades.reduce((acc, f) => acc + f.total_planes, 0),
      ),
      planes_vigentes: asNumber(
        rawRes.planes_vigentes,
        facultades.reduce((acc, f) => acc + f.planes_vigentes, 0),
      ),
      total_asignaturas_catalogo: asNumber(
        rawRes.total_asignaturas_catalogo ?? rawRes.total_asignaturas,
        0,
      ),
      asignaturas_activas: asNumber(
        rawRes.asignaturas_activas,
        asNumber(
          rawRes.total_asignaturas_catalogo ?? rawRes.total_asignaturas,
          0,
        ),
      ),
      alumnos_cursando: totalCursando,
      inscriptos: asNumber(
        rawRes.inscriptos ?? rawRes.total_inscriptos ?? rawRes.alumnos_inscriptos,
        facultades.reduce((acc, f) => acc + (f.inscriptos ?? 0), 0),
      ),
      cursando: totalCursando,
      finalizados: asNumber(
        rawRes.finalizados ?? rawRes.total_finalizados ?? rawRes.alumnos_finalizados,
        facultades.reduce((acc, f) => acc + (f.finalizados ?? 0), 0),
      ),
      inactivos: asNumber(
        rawRes.inactivos ?? rawRes.total_inactivos ?? rawRes.alumnos_inactivos,
        facultades.reduce((acc, f) => acc + (f.inactivos ?? 0), 0),
      ),
    },
    facultades,
  };
}

export function normalizeMisPlanesResponse(raw: unknown): PlanEstudio[] {
  const list = Array.isArray(raw)
    ? raw
    : isRecord(raw) && Array.isArray(raw.planes)
      ? raw.planes
      : isRecord(raw) && Array.isArray(raw.data)
        ? raw.data
        : isRecord(raw) && Array.isArray(raw.items)
          ? raw.items
          : [];

  const map = new Map<number, PlanEstudio>();

  for (const item of list) {
    if (!isRecord(item)) continue;
    const rawPlan = isRecord(item.plan_estudio) ? item.plan_estudio : item;
    const id = asNumber(rawPlan.id ?? item.plan_estudio_id);
    if (!id || map.has(id)) continue;

    const rawCarrera = isRecord(rawPlan.carrera)
      ? rawPlan.carrera
      : isRecord(item.carrera)
        ? item.carrera
        : null;
    const carreraId = asNumber(
      rawPlan.carrera_id ?? rawCarrera?.id ?? item.carrera_id,
      0,
    );

    const carrera = rawCarrera
      ? {
          id: asNumber(rawCarrera.id, carreraId),
          codigo: asString(rawCarrera.codigo, 'CAR'),
          nombre: asString(rawCarrera.nombre, `Carrera #${carreraId || id}`),
          titulo_otorgado: asString(rawCarrera.titulo_otorgado, '—'),
          duracion_semestres: asNumber(rawCarrera.duracion_semestres, 0),
          activo: asBoolean(rawCarrera.activo, true),
          facultad_id: asNumber(rawCarrera.facultad_id, 0),
        }
      : carreraId || item.carrera_nombre || item.carrera_codigo
        ? {
            id: carreraId || id,
            codigo: asString(item.carrera_codigo, 'CAR'),
            nombre: asString(
              item.carrera_nombre,
              `Carrera #${carreraId || id}`,
            ),
            titulo_otorgado: '—',
            duracion_semestres: 0,
            activo: true,
            facultad_id: 0,
          }
        : undefined;

    map.set(id, {
      id,
      codigo_resolucion: asString(rawPlan.codigo_resolucion, '—'),
      anio_vigencia: asNumber(rawPlan.anio_vigencia, 0),
      nombre_plan: asString(rawPlan.nombre_plan ?? rawPlan.nombre, `Plan #${id}`),
      total_creditos: asNumber(rawPlan.total_creditos, 0),
      vigente: asBoolean(rawPlan.vigente, true),
      carrera_id: carrera?.id ?? carreraId,
      carrera,
    });
  }

  return Array.from(map.values());
}
