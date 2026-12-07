import type { ReactNode } from 'react';

interface PrerrequisitosStateBoxProps {
  loading?: boolean;
  icon?: ReactNode;
  title?: string;
  message: string;
}

/** Caja de estado (cargando / vacío / sin plan) de las pantallas del Módulo 4. */
export function PrerrequisitosStateBox({
  loading = false,
  icon,
  title,
  message,
}: PrerrequisitosStateBoxProps) {
  if (loading) {
    return (
      <div className="state-box">
        <div className="spinner" />
        <span>{message}</span>
      </div>
    );
  }
  return (
    <div className="state-box">
      {icon && <div className="state-box__icon">{icon}</div>}
      {title && <div className="state-box__title">{title}</div>}
      <p className="state-box__desc">{message}</p>
    </div>
  );
}
