import { useCallback, useEffect, useState } from 'react';
import { useToast } from '../context/toastContextStore';
import { getErrorMessage } from '../services/api';

interface Cargado<T> {
  planId: string;
  version: number;
  records: T[];
}

/**
 * Carga los registros de un plan de estudio (correlativas, requisitos de
 * créditos, etc.) cada vez que cambia el plan. `reload` vuelve a pedirlos
 * después de un alta, modificación o baja; mientras tanto se siguen mostrando
 * los registros anteriores.
 */
export function usePlanRecords<T>(
  planId: string,
  fetcher: (planEstudioId: number) => Promise<T[]>,
  errorMessage: string,
) {
  const toast = useToast();
  const [version, setVersion] = useState(0);
  const [cargado, setCargado] = useState<Cargado<T> | null>(null);

  useEffect(() => {
    if (!planId) return;
    let mounted = true;
    fetcher(Number(planId))
      .then((records) => mounted && setCargado({ planId, version, records }))
      .catch((err: unknown) => {
        if (!mounted) return;
        toast.error(getErrorMessage(err, errorMessage));
        setCargado({ planId, version, records: [] });
      });
    return () => {
      mounted = false;
    };
  }, [planId, version, fetcher, errorMessage, toast]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);

  const mismoPlan = cargado?.planId === planId;
  return {
    records: mismoPlan && cargado ? cargado.records : [],
    loading: Boolean(planId) && (!mismoPlan || cargado?.version !== version),
    reload,
  };
}
