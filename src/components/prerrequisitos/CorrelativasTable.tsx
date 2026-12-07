import { AlertTriangle, Pencil, Trash2 } from 'lucide-react';
import type { Correlativa } from '../../types/models';
import { correlativaFueraDeOrden } from '../../utils/prerrequisitos';
import { MateriaCell } from './MateriaCell';

interface CorrelativasTableProps {
  correlativas: Correlativa[];
  canWrite: boolean;
  onEdit: (correlativa: Correlativa) => void;
  onDelete: (correlativa: Correlativa) => void;
}

export function CorrelativasTable({
  correlativas,
  canWrite,
  onEdit,
  onDelete,
}: CorrelativasTableProps) {
  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th style={{ width: 70 }}>Sem.</th>
            <th>Materia</th>
            <th>Exige tener aprobada</th>
            <th style={{ width: 90 }}>Sem. req.</th>
            <th>Observación</th>
            {canWrite && (
              <th style={{ width: 110, textAlign: 'right' }}>Acciones</th>
            )}
          </tr>
        </thead>
        <tbody>
          {correlativas.map((c) => {
            const fueraDeOrden = correlativaFueraDeOrden(c);
            return (
              <tr key={c.id}>
                <td>
                  <span className="badge badge--neutral">
                    {c.plan_asignatura.numero_semestre}
                  </span>
                </td>
                <td>
                  <MateriaCell item={c.plan_asignatura} />
                </td>
                <td>
                  <MateriaCell item={c.requisito} />
                </td>
                <td>
                  <span className="badge badge--neutral">
                    {c.requisito.numero_semestre}
                  </span>
                </td>
                <td>
                  {fueraDeOrden ? (
                    <span
                      className="badge badge--warning"
                      title="Lo habitual es que el requisito esté en un semestre anterior"
                    >
                      <AlertTriangle size={12} />
                      <span>Requisito en semestre igual o posterior</span>
                    </span>
                  ) : (
                    <span className="badge badge--success">Correcta</span>
                  )}
                </td>
                {canWrite && (
                  <td style={{ textAlign: 'right' }}>
                    <div className="table-actions">
                      <button
                        type="button"
                        className="btn-icon btn-icon--edit"
                        onClick={() => onEdit(c)}
                        title="Editar correlativa"
                        aria-label="Editar correlativa"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn-icon btn-icon--delete"
                        onClick={() => onDelete(c)}
                        title="Eliminar correlativa"
                        aria-label="Eliminar correlativa"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
