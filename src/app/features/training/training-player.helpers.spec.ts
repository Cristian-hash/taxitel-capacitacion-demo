import { ModuleProgressRecord, Step, TrainingModule } from '../../core/models';
import {
  computeMaxAllowedStepIndex,
  isStepAccessible,
  mapTrainingModuleToTourConfig,
} from './training-player.helpers';

describe('training-player.helpers (DA-09 & TourConfig mapper)', () => {
  const makeStep = (id: string, order: number, hotspotId?: string): Step => ({
    id,
    order,
    procedureId: 'proc-1',
    modality: hotspotId ? 'PRACTICO' : 'EXPLICATIVO',
    title: `Paso ${order}`,
    instruction: `Instrucción ${order}`,
    tips: [],
    businessRuleIds: ['RN-01'],
    source: { document: 'PARTE_1.pdf', page: order, classification: 'DOC' },
    captures: [
      {
        imageId: `img-${order}`,
        src: `/content/parte1/img/img-${order}.webp`,
        alt: `Captura ${order}`,
        width: 400,
        height: 800,
        annotationsBaked: true,
        source: { document: 'PARTE_1.pdf', page: order, classification: 'DOC' },
        highlights: [
          { id: `hl-${order}`, kind: 'box', rect: { x: 10, y: 20, w: 30, h: 15 } },
        ],
        hotspots: hotspotId
          ? [
              {
                id: hotspotId,
                rect: { x: 15, y: 75, w: 70, h: 12 },
                ariaLabel: 'Acción',
                correct: true,
              },
            ]
          : [],
      },
    ],
    ...(hotspotId
      ? {
          practiceConfig: {
            prompt: 'Pulsa',
            targetHotspotId: hotspotId,
            successMessage: 'Bien',
            errorMessage: 'Intenta otra vez',
            allowSkip: true,
          },
        }
      : {}),
  });

  const sampleModule: TrainingModule = {
    id: 'parte1',
    schemaVersion: 2,
    title: 'Módulo 1',
    description: 'Descripción',
    source: { document: 'PARTE_1.pdf', page: 1, classification: 'DOC' },
    procedures: [
      {
        id: 'proc-1',
        order: 1,
        title: 'Procedimiento 1',
        summary: 'Resumen',
        stepIds: ['p1-s01', 'p1-s02', 'p1-s03', 'p1-s04'],
      },
    ],
    steps: [
      makeStep('p1-s01', 1, 'hs-1'),
      makeStep('p1-s02', 2),
      makeStep('p1-s03', 3, 'hs-3'),
      makeStep('p1-s04', 4),
    ],
  };

  it('maps TrainingModule steps to TourConfig targeting hotspot or highlight rects', () => {
    const tour = mapTrainingModuleToTourConfig(sampleModule);
    expect(tour.id).toBe('training-parte1');
    expect(tour.scope).toBe('training-captures');
    expect(tour.allowFreeAdvance).toBe(true);
    expect(tour.steps.length).toBe(4);
    expect(tour.steps[0].target).toEqual({
      kind: 'capture-rect',
      captureId: 'img-1',
      rect: { x: 15, y: 75, w: 70, h: 12 },
    });
    expect(tour.steps[0].allowSkip).toBe(false);
    expect(tour.steps[0].expectedAction).toEqual({ targetId: 'hs-1' });
    expect(tour.steps[0].successMessage).toBeUndefined();
    expect(tour.steps[1].target).toEqual({
      kind: 'capture-rect',
      captureId: 'img-2',
      rect: { x: 10, y: 20, w: 30, h: 15 },
    });
  });

  it('enforces DA-09 progressive unlocking and full unlock after completion', () => {
    const initialRecord: ModuleProgressRecord = {
      moduleId: 'parte1',
      status: 'not-started',
      lastStepIndex: 0,
      completedStepIds: [],
      skippedStepIds: [],
      completionCount: 0,
    };

    expect(computeMaxAllowedStepIndex(sampleModule.steps, initialRecord)).toBe(0);
    expect(isStepAccessible(0, 0, false)).toBe(true);
    expect(isStepAccessible(1, 0, false)).toBe(false);

    const midRecord: ModuleProgressRecord = {
      moduleId: 'parte1',
      status: 'in-progress',
      lastStepIndex: 2,
      completedStepIds: ['p1-s01'],
      skippedStepIds: [],
      completionCount: 0,
    };
    expect(computeMaxAllowedStepIndex(sampleModule.steps, midRecord)).toBe(1);
    expect(isStepAccessible(1, 1, false)).toBe(true);
    expect(isStepAccessible(3, 1, false)).toBe(false);

    const completedRecord: ModuleProgressRecord = {
      ...midRecord,
      status: 'completed',
      completionCount: 1,
    };
    expect(computeMaxAllowedStepIndex(sampleModule.steps, completedRecord)).toBe(3);
    expect(isStepAccessible(3, 3, true)).toBe(true);
  });
});
