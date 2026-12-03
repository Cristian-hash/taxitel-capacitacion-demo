import { PercentageRect } from './capture.model';
import { SimulationActionType, SimulationScreenId } from './simulation.model';
import { SourceReference } from './source-reference.model';
import { StepModality } from './step.model';

export type TourScope = 'training-captures' | 'simulator-live';
export type TooltipPlacement = 'auto' | 'top' | 'bottom' | 'left' | 'right';
export type TourConditionOperator = 'eq' | 'neq' | 'gt' | 'gte' | 'contains';

export interface TourCondition {
  readonly field: string;
  readonly operator: TourConditionOperator;
  readonly value: string | number | boolean;
  readonly description: string;
}

export interface TourExpectedAction {
  readonly targetId: string;
  readonly actionType?: SimulationActionType;
}

export type TourTarget =
  | {
      readonly kind: 'capture-rect';
      readonly captureId: string;
      readonly rect: PercentageRect;
    }
  | {
      readonly kind: 'dom-selector';
      readonly tourId: string;
      readonly requiredScreenId?: SimulationScreenId;
    }
  | {
      readonly kind: 'stage-center';
    };

export interface TourStep {
  readonly id: string;
  readonly order: number;
  readonly procedureId?: string;
  readonly modality: StepModality;
  readonly title: string;
  readonly body: string;
  readonly tips: readonly string[];
  readonly target: TourTarget;
  readonly preferredPlacement: TooltipPlacement;
  readonly allowSkip: boolean;
  readonly expectedAction?: TourExpectedAction;
  readonly condition?: TourCondition;
  readonly successMessage?: string;
  readonly errorMessage?: string;
  readonly source: SourceReference;
}

export interface TourConfig {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly scope: TourScope;
  readonly initialSimulatorScenarioId?: string;
  readonly allowFreeAdvance?: boolean;
  readonly steps: readonly TourStep[];
}
