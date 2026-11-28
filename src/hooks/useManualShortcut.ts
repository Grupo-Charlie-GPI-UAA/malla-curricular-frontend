import { useEffect } from 'react';

interface UseManualShortcutOptions {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
}

/**
 * Escucha globalmente la tecla F1 bloqueando la ayuda nativa del navegador
 * para abrir/cerrar el Manual de Usuario Contextual.
 */
export function useManualShortcut({
  isOpen,
  onToggle,
  onClose,
}: UseManualShortcutOptions): void {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F1') {
        e.preventDefault();
        e.stopPropagation();
        onToggle();
        return;
      }

      if (e.key === 'Escape' && isOpen) {
        e.preventDefault();
        onClose();
      }
    };

    const handleHelp = (e: Event) => {
      e.preventDefault();
    };

    window.addEventListener('keydown', handleKeyDown, { capture: true });
    window.addEventListener('help', handleHelp);

    return () => {
      window.removeEventListener('keydown', handleKeyDown, { capture: true });
      window.removeEventListener('help', handleHelp);
    };
  }, [isOpen, onToggle, onClose]);
}
