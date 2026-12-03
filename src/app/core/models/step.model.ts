import { Capture } from './capture.model';
import { SimulationScreenId } from './simulation.model';
import { SourceReference } from './source-reference.model';

export type StepModality = 'EXPLICATIVO' | 'PRACTICO' | 'CONDICIONAL';

export interface StepPracticeConfig {
  readonly prompt: string;
  readonly targetHotspotId: string;
  readonly successMessage: string;
  readonly errorMessage: string;
  readonly allowSkip: boolean;
}

export interface Step {
  readonly id: string;
  readonly order: number;
  readonly procedureId: string;
  readonly modality: StepModality;
  readonly title: string;
  readonly instruction: string;
  readonly tips: readonly string[];
  readonly businessRuleIds: readonly string[];
  readonly source: SourceReference;
  readonly captures: readonly Capture[];
  readonly practiceConfig?: StepPracticeConfig;
  readonly simulatorScreenId?: SimulationScreenId;
}
