import { Pencil, Trash2 } from 'lucide-react';
import type { RequisitoCreditos } from '../../types/models';
import { MateriaCell } from './MateriaCell';

interface RequisitosCreditosTableProps {
  requisitos: RequisitoCreditos[];
  totalCreditosPlan: number;
  canWrite: boolean;
  onEdit: (requisito: RequisitoCreditos) => void;
  onDelete: (requisito: RequisitoCreditos) => void;
}

export function RequisitosCreditosTable({
  requisitos,
  totalCreditosPlan,
  canWrite,
  onEdit,
  onDelete,
}: RequisitosCreditosTableProps) {
  const porcentaje = (creditos: number) =>
    totalCreditosPlan > 0
      ? `${Math.round((creditos / totalCreditosPlan) * 100)}%`
      : '—';

  return (
    <div className="table-wrap">
      <table className="data-table">
        <thead>
          <tr>
            <th style={{ width: 70 }}>Sem.</th>
            <th>Materia</th>
            <th>Créditos mínimos aprobados</th>
            <th>% del total del plan</th>
            {canWrite && (
              <th style={{ width: 110, textAlign: 'right' }}>Acciones</th>
            )}
          </tr>
        </thead>
        <tbody>
          {requisitos.map((r) => (
            <tr key={r.id}>
              <td>
                <span className="badge badge--neutral">
                  {r.plan_asignatura.numero_semestre}
                </span>
              </td>
              <td>
                <MateriaCell item={r.plan_asignatura} />
              </td>
              <td>
                <span className="badge badge--primary">
                  {r.creditos_minimos} créditos
                </span>
              </td>
              <td>{porcentaje(r.creditos_minimos)}</td>
              {canWrite && (
                <td style={{ textAlign: 'right' }}>
                  <div className="table-actions">
                    <button
                      type="button"
                      className="btn-icon btn-icon--edit"
                      onClick={() => onEdit(r)}
                      title="Editar créditos mínimos"
                      aria-label="Editar créditos mínimos"
                    >
                      <Pencil size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn-icon btn-icon--delete"
                      onClick={() => onDelete(r)}
                      title="Eliminar condición de créditos"
                      aria-label="Eliminar condición de créditos"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
