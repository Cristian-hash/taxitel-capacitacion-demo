import { SimulationActionType, TourStep, TourTarget } from '../core/models';

export type TourStatus = 'idle' | 'running' | 'paused' | 'completed';

export type TourFeedbackKind = 'success' | 'error' | 'info';

export interface TourFeedback {
  readonly kind: TourFeedbackKind;
  readonly message: string;
  readonly timestamp: number;
}

export type TourStepOutcome = 'pending' | 'completed' | 'skipped';

export interface TargetRectPx {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly right: number;
  readonly bottom: number;
}

export interface ViewportRect {
  readonly width: number;
  readonly height: number;
}

export interface ResolvedTarget {
  readonly found: boolean;
  readonly targetKind: TourTarget['kind'];
  readonly element: HTMLElement | null;
  readonly rectPx: TargetRectPx;
  readonly scrollNeeded: boolean;
}

export interface TourActionEvent {
  readonly targetId: string;
  readonly actionType?: SimulationActionType;
}

export interface TourStepChangeEvent {
  readonly tourId: string;
  readonly stepIndex: number;
  readonly totalSteps: number;
  readonly step: TourStep;
  readonly status: TourStatus;
}

export type TourConditionContext = Readonly<Record<string, unknown>>;
