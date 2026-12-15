import type { EstadoHistorial } from '../services/endpoints';

export type CicloAcademico = 'Otoño' | 'Primavera';

export const CICLOS_ACADEMICOS: readonly CicloAcademico[] = [
  'Otoño',
  'Primavera',
];

export const ANIOS_PERIODO: readonly number[] = [2024, 2025, 2026, 2027, 2028];

export interface PeriodoParts {
  anio: number;
  ciclo: CicloAcademico;
}

/**
 * Devuelve el período por defecto:
 * - Otoño: febrero a julio (y enero como ciclo entrante)
 * - Primavera: agosto a diciembre
 */
export function getDefaultPeriodoParts(): PeriodoParts {
  const now = new Date();
  const month = now.getMonth() + 1; // 1..12
  const ciclo: CicloAcademico = month >= 2 && month <= 7 ? 'Otoño' : 'Primavera';
  return {
    anio: now.getFullYear(),
    ciclo,
  };
}

export function buildPeriodoString(anio: number, ciclo: CicloAcademico): string {
  return `${anio}/${ciclo}`;
}

export function getDefaultPeriodoString(): string {
  const { anio, ciclo } = getDefaultPeriodoParts();
  return buildPeriodoString(anio, ciclo);
}

/**
 * Parsea un período existente ("2026/Otoño", "2026/Primavera", "2026-1", "2026-2")
 * en sus componentes { anio, ciclo }.
 */
export function parsePeriodo(raw?: string | null): PeriodoParts {
  if (!raw) return getDefaultPeriodoParts();
  const trimmed = raw.trim();

  const slashMatch = /^(\d{4})\/(Otoño|Primavera)$/i.exec(trimmed);
  if (slashMatch) {
    const anio = Number(slashMatch[1]);
    const ciclo: CicloAcademico =
      slashMatch[2].toLowerCase().startsWith('oto') ? 'Otoño' : 'Primavera';
    return { anio, ciclo };
  }

  const dashMatch = /^(\d{4})-([12])$/.exec(trimmed);
  if (dashMatch) {
    return {
      anio: Number(dashMatch[1]),
      ciclo: dashMatch[2] === '1' ? 'Otoño' : 'Primavera',
    };
  }

  return getDefaultPeriodoParts();
}

export function isValidPeriodo(raw: string): boolean {
  const trimmed = raw.trim();
  return (
    /^\d{4}\/(Otoño|Primavera)$/.test(trimmed) || /^\d{4}-[12]$/.test(trimmed)
  );
}

export function getAnioOptions(currentAnio?: number): number[] {
  const set = new Set<number>(ANIOS_PERIODO);
  const nowYear = new Date().getFullYear();
  set.add(nowYear);
  if (currentAnio && Number.isInteger(currentAnio)) {
    set.add(currentAnio);
  }
  return Array.from(set).sort((a, b) => a - b);
}

export function formatPeriodoDisplay(periodo: string): string {
  const slashMatch = /^(\d{4})\/(Otoño|Primavera)$/i.exec(periodo.trim());
  if (slashMatch) {
    return `${slashMatch[1]} / ${slashMatch[2]}`;
  }
  const [anio, semestre] = periodo.split('-');
  if (anio && semestre) {
    return `${anio} - ${semestre}° semestre`;
  }
  return periodo;
}

/**
 * Regla automática Nota <-> Estado:
 * - Si ingresa nota >= 2 (2..5) y estado !== CONVALIDADO -> APROBADO
 * - Si ingresa nota >= 0 y < 2 (0 o 1) y estado !== CONVALIDADO -> REPROBADO
 */
export function computeEstadoFromNota(
  notaStr: string,
  currentEstado: EstadoHistorial,
): EstadoHistorial {
  if (currentEstado === 'CONVALIDADO') {
    return 'CONVALIDADO';
  }
  const trimmed = notaStr.trim();
  if (trimmed === '') {
    return currentEstado;
  }
  const value = Number(trimmed);
  if (!Number.isFinite(value)) {
    return currentEstado;
  }
  if (value >= 2) {
    return 'APROBADO';
  }
  if (value >= 0) {
    return 'REPROBADO';
  }
  return currentEstado;
}
