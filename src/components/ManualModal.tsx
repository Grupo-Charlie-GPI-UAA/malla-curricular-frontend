import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Keyboard,
  Lightbulb,
  X,
} from 'lucide-react';
import { useAuth } from '../context/authContextStore';
import {
  getManualForPath,
  MANUAL_ROUTES_ORDER,
  MANUAL_USUARIO,
} from '../data/manualUsuario';
import { getPermissions, type UserPermissions } from '../utils/permissions';

interface ManualModalProps {
  onClose: () => void;
}

function canSeeManualRoute(
  ruta: string,
  permissions: UserPermissions,
  isAuthenticated: boolean,
): boolean {
  if (ruta === '/login' || ruta === '/') return true;
  if (!isAuthenticated) return false;

  switch (ruta) {
    case '/roles':
      return permissions.canManageRoles;
    case '/usuarios':
      return permissions.canAccessUsuarios;
    case '/facultades':
    case '/carreras':
    case '/planes-estudio':
      return permissions.canSeeEstructura;
    case '/asignaturas':
    case '/estructura-semestral':
      return permissions.canSeeAsignaturas;
    case '/correlativas':
    case '/creditos-minimos':
      return permissions.canSeePrerrequisitos;
    case '/historial-academico':
      return permissions.canSeeHistorial;
    case '/malla-dinamica':
      return permissions.canSeeMallaDinamica;
    case '/informes':
      return permissions.canSeeInformes;
    default:
      return true;
  }
}

export function ManualModal({ onClose }: ManualModalProps) {
  const { usuario, isAuthenticated } = useAuth();
  const location = useLocation();
  const permissions = useMemo(() => getPermissions(usuario), [usuario]);

  const visibleRoutes = useMemo(
    () =>
      MANUAL_ROUTES_ORDER.filter((ruta) =>
        canSeeManualRoute(ruta, permissions, isAuthenticated),
      ),
    [isAuthenticated, permissions],
  );

  const currentManual = getManualForPath(location.pathname);
  const [overrideRoute, setOverrideRoute] = useState<string | null>(null);

  const candidateRoute = overrideRoute ?? currentManual.ruta;
  const selectedRoute = (visibleRoutes as readonly string[]).includes(
    candidateRoute,
  )
    ? candidateRoute
    : (visibleRoutes[0] ?? '/');
  const manual = MANUAL_USUARIO[selectedRoute] ?? currentManual;

  return (
    <div
      className="modal-backdrop modal-backdrop--manual"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="manual-modal">
        <div className="manual-modal__header">
          <div className="manual-modal__header-left">
            <div className="manual-modal__icon-badge">
              <BookOpen size={22} />
            </div>
            <div>
              <div className="manual-modal__eyebrow">
                <span>Manual de Usuario Contextual</span>
                <span className="manual-modal__kbd">
                  <Keyboard size={13} /> F1
                </span>
              </div>
              <h2 id="manual-modal-title" className="manual-modal__title">
                {manual.titulo}
              </h2>
            </div>
          </div>
          <button
            type="button"
            className="manual-modal__close"
            onClick={onClose}
            aria-label="Cerrar manual de usuario"
          >
            <X size={20} />
          </button>
        </div>

        <div className="manual-modal__layout">
          <aside className="manual-modal__sidebar" aria-label="Índice del manual">
            <div className="manual-modal__sidebar-title">Guías por Pantalla</div>
            <ul className="manual-modal__nav">
              {visibleRoutes.map((ruta) => {
                const entry = MANUAL_USUARIO[ruta];
                const isSelected = selectedRoute === ruta;
                const isCurrent = currentManual.ruta === ruta;
                return (
                  <li key={ruta}>
                    <button
                      type="button"
                      className={`manual-modal__nav-btn ${
                        isSelected ? 'manual-modal__nav-btn--active' : ''
                      }`}
                      onClick={() => setOverrideRoute(ruta)}
                    >
                      <span>{entry.titulo}</span>
                      {isCurrent && (
                        <span className="manual-modal__current-pill">
                          Actual
                        </span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          <div className="manual-modal__content">
            <div className="manual-modal__meta">
              <span className="badge badge--primary">{manual.modulo}</span>
              <span className="manual-modal__route-code">
                Ruta: <code>{manual.ruta}</code>
              </span>
            </div>

            <div className="manual-modal__summary">
              <h3>¿Qué hace esta pantalla?</h3>
              <p>{manual.resumen}</p>
            </div>

            <div className="manual-modal__sections">
              {manual.secciones.map((seccion, idx) => (
                <section key={seccion.titulo} className="manual-section">
                  <h4 className="manual-section__title">
                    <span className="manual-section__num">{idx + 1}</span>
                    {seccion.titulo}
                  </h4>
                  <ol className="manual-section__list">
                    {seccion.pasos.map((paso, pIdx) => (
                      <li key={pIdx} className="manual-section__item">
                        <CheckCircle2
                          size={16}
                          className="manual-section__check"
                        />
                        <span>{paso}</span>
                      </li>
                    ))}
                  </ol>
                </section>
              ))}
            </div>

            {manual.consejos.length > 0 && (
              <div className="manual-tips">
                <div className="manual-tips__header">
                  <Lightbulb size={18} />
                  <span>Recomendaciones y Buenas Prácticas</span>
                </div>
                <ul>
                  {manual.consejos.map((tip, idx) => (
                    <li key={idx}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>

        <div className="manual-modal__footer">
          <span className="manual-modal__hint">
            Presione <kbd>F1</kbd> en cualquier momento para abrir esta ayuda o{' '}
            <kbd>Esc</kbd> para cerrarla.
          </span>
          <button type="button" className="btn btn--primary" onClick={onClose}>
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
