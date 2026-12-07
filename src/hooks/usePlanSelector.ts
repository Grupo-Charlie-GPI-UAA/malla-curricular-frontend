import { useCallback, useEffect, useMemo, useState } from 'react';
import { useToast } from '../context/toastContextStore';
import { getErrorMessage } from '../services/api';
import {
  carrerasService,
  planAsignaturasService,
  planesEstudioService,
} from '../services/endpoints';
import type { Carrera, PlanAsignatura, PlanEstudio } from '../types/models';

interface Cargado<T> {
  /** Clave (id de carrera o de plan) para la que se cargaron los datos. */
  key: string;
  data: T[];
}

/**
 * Selección encadenada Carrera → Plan de Estudio y carga de las materias del
 * plan (plan-asignaturas). Al cambiar de carrera se elige el plan vigente.
 * "Cargando" se deriva comparando la selección actual con lo último cargado.
 */
export function usePlanSelector() {
  const toast = useToast();

  const [carreras, setCarreras] = useState<Carrera[]>([]);
  const [loadingCarreras, setLoadingCarreras] = useState(true);
  const [carreraId, setCarreraIdState] = useState('');
  const [planId, setPlanId] = useState('');
  const [planesCargados, setPlanesCargados] = useState<Cargado<PlanEstudio> | null>(null);
  const [itemsCargados, setItemsCargados] = useState<Cargado<PlanAsignatura> | null>(null);

  useEffect(() => {
    let mounted = true;
    carrerasService
      .getAll()
      .then((data) => {
        if (!mounted) return;
        setCarreras(data);
        if (data.length > 0) setCarreraIdState(String(data[0].id));
      })
      .catch((err: unknown) => {
        if (mounted) {
          toast.error(getErrorMessage(err, 'No se pudieron cargar las carreras.'));
        }
      })
      .finally(() => mounted && setLoadingCarreras(false));
    return () => {
      mounted = false;
    };
  }, [toast]);

  useEffect(() => {
    if (!carreraId) return;
    let mounted = true;
    planesEstudioService
      .getAll(Number(carreraId))
      .then((data) => {
        if (!mounted) return;
        setPlanesCargados({ key: carreraId, data });
        const vigente = data.find((p) => p.vigente) ?? data[0];
        setPlanId(vigente ? String(vigente.id) : '');
      })
      .catch((err: unknown) => {
        if (!mounted) return;
        toast.error(
          getErrorMessage(err, 'No se pudieron cargar los planes de la carrera.'),
        );
        setPlanesCargados({ key: carreraId, data: [] });
      });
    return () => {
      mounted = false;
    };
  }, [carreraId, toast]);

  useEffect(() => {
    if (!planId) return;
    let mounted = true;
    planAsignaturasService
      .getAll(Number(planId))
      .then((data) => mounted && setItemsCargados({ key: planId, data }))
      .catch((err: unknown) => {
        if (!mounted) return;
        toast.error(
          getErrorMessage(err, 'No se pudieron cargar las materias del plan.'),
        );
        setItemsCargados({ key: planId, data: [] });
      });
    return () => {
      mounted = false;
    };
  }, [planId, toast]);

  /** Cambiar de carrera limpia el plan hasta que lleguen los planes nuevos. */
  const setCarreraId = useCallback((id: string) => {
    setCarreraIdState(id);
    setPlanId('');
  }, []);

  const planes = useMemo(
    () => (planesCargados?.key === carreraId ? planesCargados.data : []),
    [planesCargados, carreraId],
  );
  const planItems = useMemo(
    () => (itemsCargados?.key === planId ? itemsCargados.data : []),
    [itemsCargados, planId],
  );
  const loadingPlanes = Boolean(carreraId) && planesCargados?.key !== carreraId;
  const loadingItems = Boolean(planId) && itemsCargados?.key !== planId;

  const selectedCarrera = useMemo(
    () => carreras.find((c) => String(c.id) === carreraId) ?? null,
    [carreras, carreraId],
  );
  const selectedPlan = useMemo(
    () => planes.find((p) => String(p.id) === planId) ?? null,
    [planes, planId],
  );

  return {
    carreras,
    planes,
    planItems,
    carreraId,
    planId,
    setCarreraId,
    setPlanId,
    selectedCarrera,
    selectedPlan,
    loading: loadingCarreras || loadingPlanes || loadingItems,
    loadingCarreras,
    loadingPlanes,
  };
}

export type PlanSelectorState = ReturnType<typeof usePlanSelector>;
