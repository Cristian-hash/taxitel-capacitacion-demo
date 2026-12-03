import {
  ModuleProgressRecord,
  Step,
  TourConfig,
  TourStep,
  TourTarget,
  TrainingModule,
} from '../../core/models';

function resolveStepTarget(step: Step): TourTarget {
  if (step.modality === 'PRACTICO' && step.practiceConfig?.targetHotspotId) {
    const targetId = step.practiceConfig.targetHotspotId;
    for (const capture of step.captures) {
      const hotspot = capture.hotspots.find((hs) => hs.id === targetId);
      if (hotspot) {
        return {
          kind: 'capture-rect',
          captureId: capture.imageId,
          rect: hotspot.rect,
        };
      }
    }
  }

  for (const capture of step.captures) {
    if (step.modality === 'EXPLICATIVO' && capture.width > capture.height) {
      return {
        kind: 'capture-rect',
        captureId: capture.imageId,
        rect: { x: 0, y: 0, w: 100, h: 100 },
      };
    }
    if (capture.highlights.length > 0) {
      return {
        kind: 'capture-rect',
        captureId: capture.imageId,
        rect: capture.highlights[0].rect,
      };
    }
  }

  return { kind: 'stage-center' };
}

/**
 * Convierte un TrainingModule cargado de JSON en una configuración declarativa TourConfig
 * consumible por el motor reutilizable TourEngineService.
 */
export function mapTrainingModuleToTourConfig(module: TrainingModule): TourConfig {
  const steps: TourStep[] = module.steps.map((step) => ({
    id: step.id,
    order: step.order,
    procedureId: step.procedureId,
    modality: step.modality,
    title: step.title,
    body: step.instruction,
    tips: step.tips,
    target: resolveStepTarget(step),
    preferredPlacement: 'auto',
    allowSkip: false,
    expectedAction:
      step.modality === 'PRACTICO' && step.practiceConfig
        ? { targetId: step.practiceConfig.targetHotspotId }
        : undefined,
    errorMessage: step.practiceConfig?.errorMessage,
    source: step.source,
  }));

  return {
    id: `training-${module.id}`,
    title: module.title,
    description: module.description,
    scope: 'training-captures',
    allowFreeAdvance: true,
    steps,
  };
}

/**
 * Regla DA-09: calcula el índice máximo 0-based accesible en el módulo.
 * - Si el módulo está completado, todos los pasos (0..N-1) son accesibles.
 * - Si está incompleto, solo se habilitan los pasos ya visitados y el siguiente inmediato.
 */
export function computeMaxAllowedStepIndex(
  steps: readonly Step[],
  record: ModuleProgressRecord
): number {
  if (steps.length === 0) {
    return -1;
  }

  if (record.status === 'completed') {
    return steps.length - 1;
  }

  const resolvedIds = new Set<string>([
    ...record.completedStepIds,
    ...record.skippedStepIds,
  ]);

  let highestResolvedIdx = -1;
  for (let i = 0; i < steps.length; i += 1) {
    if (resolvedIds.has(steps[i].id)) {
      highestResolvedIdx = i;
    }
  }

  const fromLastStep = record.lastStepIndex > 0 ? record.lastStepIndex - 1 : 0;
  const nextSequential = highestResolvedIdx >= 0 ? highestResolvedIdx + 1 : 0;
  const maxAllowed = Math.max(0, fromLastStep, nextSequential);

  return Math.min(steps.length - 1, maxAllowed);
}

/**
 * Determina si el usuario puede saltar al paso indicado respetando DA-09.
 */
export function isStepAccessible(
  targetZeroBasedIndex: number,
  maxAllowedIndex: number,
  moduleCompleted: boolean
): boolean {
  if (targetZeroBasedIndex < 0) {
    return false;
  }
  if (moduleCompleted) {
    return true;
  }
  return targetZeroBasedIndex <= maxAllowedIndex;
}
