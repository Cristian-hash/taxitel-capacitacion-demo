import { ModuleId } from './module.model';
import { SimulatorTheme } from './simulation.model';

export type ModuleProgressStatus = 'not-started' | 'in-progress' | 'completed';

export interface ModuleProgressRecord {
  readonly moduleId: ModuleId;
  readonly status: ModuleProgressStatus;
  readonly lastStepIndex: number;
  readonly completedStepIds: readonly string[];
  readonly skippedStepIds: readonly string[];
  readonly completedAt?: string;
  readonly completionCount: number;
}

export interface UserProgressState {
  readonly schemaVersion: 1;
  readonly updatedAt: string;
  readonly preferredTheme: SimulatorTheme;
  readonly modules: Readonly<Record<ModuleId, ModuleProgressRecord>>;
  readonly completedTourIds: readonly string[];
}

export interface ProgressStore {
  load(): UserProgressState;
  save(state: UserProgressState): void;
  reset(): UserProgressState;
}
