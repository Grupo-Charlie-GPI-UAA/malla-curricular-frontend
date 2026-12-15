interface StudentMetricsBadgesProps {
  inscriptos?: number;
  cursando?: number;
  alumnos_cursando?: number;
  finalizados?: number;
  inactivos?: number;
}

export function StudentMetricsBadges({
  inscriptos,
  cursando,
  alumnos_cursando,
  finalizados,
  inactivos,
}: StudentMetricsBadgesProps) {
  const nInscriptos = inscriptos ?? 0;
  const nCursando = cursando ?? alumnos_cursando ?? 0;
  const nFinalizados = finalizados ?? 0;
  const nInactivos = inactivos ?? 0;

  return (
    <div
      className="student-metrics-grid"
      aria-label={`Inscriptos: ${nInscriptos}, Cursando: ${nCursando}, Finalizados: ${nFinalizados}, Inactivos: ${nInactivos}`}
    >
      <span
        className={`badge ${nInscriptos > 0 ? 'badge--primary' : 'badge--neutral'}`}
        title={`Inscriptos: ${nInscriptos}`}
      >
        <span>Inscriptos:</span>
        <strong>{nInscriptos}</strong>
      </span>
      <span
        className={`badge ${nCursando > 0 ? 'badge--info' : 'badge--neutral'}`}
        title={`Cursando: ${nCursando}`}
      >
        <span>Cursando:</span>
        <strong>{nCursando}</strong>
      </span>
      <span
        className={`badge ${nFinalizados > 0 ? 'badge--success' : 'badge--neutral'}`}
        title={`Finalizados: ${nFinalizados}`}
      >
        <span>Finalizados:</span>
        <strong>{nFinalizados}</strong>
      </span>
      <span
        className={`badge ${nInactivos > 0 ? 'badge--warning' : 'badge--neutral'}`}
        title={`Inactivos: ${nInactivos}`}
      >
        <span>Inactivos:</span>
        <strong>{nInactivos}</strong>
      </span>
    </div>
  );
}
