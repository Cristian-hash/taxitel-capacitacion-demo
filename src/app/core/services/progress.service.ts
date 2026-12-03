import { Injectable, InjectionToken, computed, inject, signal } from '@angular/core';
import {
  ModuleId,
  ModuleIndexEntry,
  ModuleProgressRecord,
  ModuleProgressStatus,
  ProgressStore,
  SimulatorTheme,
  UserProgressState,
} from '../models';

export const PROGRESS_STORAGE_KEY = 'taxitel.progress.v1';

const MODULE_IDS: readonly ModuleId[] = ['parte1', 'parte2', 'parte3', 'parte4'];

function createInitialModuleRecord(moduleId: ModuleId): ModuleProgressRecord {
  return {
    moduleId,
    status: 'not-started',
    lastStepIndex: 0,
    completedStepIds: [],
    skippedStepIds: [],
    completionCount: 0,
  };
}

export function createInitialProgressState(
  now: string = new Date().toISOString()
): UserProgressState {
  return {
    schemaVersion: 1,
    updatedAt: now,
    preferredTheme: 'light',
    modules: {
      parte1: createInitialModuleRecord('parte1'),
      parte2: createInitialModuleRecord('parte2'),
      parte3: createInitialModuleRecord('parte3'),
      parte4: createInitialModuleRecord('parte4'),
    },
    completedTourIds: [],
  };
}

function isStringArray(value: unknown): value is readonly string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

function isModuleProgressStatus(value: unknown): value is ModuleProgressStatus {
  return value === 'not-started' || value === 'in-progress' || value === 'completed';
}

function sanitizeModuleRecord(
  moduleId: ModuleId,
  raw: unknown
): ModuleProgressRecord | null {
  if (typeof raw !== 'object' || raw === null) {
    return null;
  }
  const candidate = raw as Record<string, unknown>;
  if (
    candidate['moduleId'] !== moduleId ||
    !isModuleProgressStatus(candidate['status']) ||
    typeof candidate['lastStepIndex'] !== 'number' ||
    !Number.isInteger(candidate['lastStepIndex']) ||
    candidate['lastStepIndex'] < 0 ||
    !isStringArray(candidate['completedStepIds']) ||
    !isStringArray(candidate['skippedStepIds']) ||
    typeof candidate['completionCount'] !== 'number' ||
    !Number.isInteger(candidate['completionCount']) ||
    candidate['completionCount'] < 0
  ) {
    return null;
  }

  const completedAt =
    typeof candidate['completedAt'] === 'string'
      ? candidate['completedAt']
      : undefined;

  return {
    moduleId,
    status: candidate['status'],
    lastStepIndex: candidate['lastStepIndex'],
    completedStepIds: [...candidate['completedStepIds']],
    skippedStepIds: [...candidate['skippedStepIds']],
    ...(completedAt ? { completedAt } : {}),
    completionCount: candidate['completionCount'],
  };
}

function parseStoredProgressState(rawJson: string): UserProgressState | null {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    if (typeof parsed !== 'object' || parsed === null) {
      return null;
    }
    const obj = parsed as Record<string, unknown>;
    if (
      obj['schemaVersion'] !== 1 ||
      typeof obj['updatedAt'] !== 'string' ||
      (obj['preferredTheme'] !== 'light' && obj['preferredTheme'] !== 'dark') ||
      !isStringArray(obj['completedTourIds']) ||
      typeof obj['modules'] !== 'object' ||
      obj['modules'] === null
    ) {
      return null;
    }

    const rawModules = obj['modules'] as Record<string, unknown>;
    const parte1 = sanitizeModuleRecord('parte1', rawModules['parte1']);
    const parte2 = sanitizeModuleRecord('parte2', rawModules['parte2']);
    const parte3 = sanitizeModuleRecord('parte3', rawModules['parte3']);
    const parte4 = sanitizeModuleRecord('parte4', rawModules['parte4']);

    if (!parte1 || !parte2 || !parte3 || !parte4) {
      return null;
    }

    return {
      schemaVersion: 1,
      updatedAt: obj['updatedAt'],
      preferredTheme: obj['preferredTheme'],
      modules: { parte1, parte2, parte3, parte4 },
      completedTourIds: [...obj['completedTourIds']],
    };
  } catch {
    return null;
  }
}

function getSafeLocalStorage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !('localStorage' in window)) {
      return null;
    }
    return window.localStorage;
  } catch {
    return null;
  }
}

export class LocalStorageProgressStore implements ProgressStore {
  private memoryFallback: UserProgressState = createInitialProgressState();

  load(): UserProgressState {
    const storage = getSafeLocalStorage();
    if (!storage) {
      return this.memoryFallback;
    }

    try {
      const raw = storage.getItem(PROGRESS_STORAGE_KEY);
      if (!raw) {
        this.memoryFallback = createInitialProgressState();
        return this.memoryFallback;
      }

      const parsed = parseStoredProgressState(raw);
      if (!parsed) {
        this.memoryFallback = createInitialProgressState();
        return this.memoryFallback;
      }

      this.memoryFallback = parsed;
      return parsed;
    } catch {
      return this.memoryFallback;
    }
  }

  save(state: UserProgressState): void {
    this.memoryFallback = state;
    const storage = getSafeLocalStorage();
    if (!storage) {
      return;
    }

    try {
      storage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Mantiene el estado en memoria si QuotaExceededError o privacidad bloquean localStorage.
    }
  }

  reset(): UserProgressState {
    const fresh = createInitialProgressState();
    this.memoryFallback = fresh;
    const storage = getSafeLocalStorage();
    if (storage) {
      try {
        storage.removeItem(PROGRESS_STORAGE_KEY);
      } catch {
        // Fallback silencioso en memoria.
      }
    }
    return fresh;
  }
}

export const PROGRESS_STORE = new InjectionToken<ProgressStore>('PROGRESS_STORE', {
  providedIn: 'root',
  factory: () => new LocalStorageProgressStore(),
});

@Injectable({ providedIn: 'root' })
export class ProgressService {
  private readonly store = inject(PROGRESS_STORE);
  private readonly _state = signal<UserProgressState>(this.store.load());

  readonly state = this._state.asReadonly();
  readonly preferredTheme = computed(() => this._state().preferredTheme);
  readonly completedTourIds = computed(() => this._state().completedTourIds);

  getModuleProgress(moduleId: ModuleId): ModuleProgressRecord {
    return this._state().modules[moduleId];
  }

  getModuleCompletionPercent(moduleId: ModuleId, totalSteps: number): number {
    if (totalSteps <= 0) {
      return 0;
    }
    const record = this._state().modules[moduleId];
    if (record.status === 'completed') {
      return 100;
    }
    const percent = Math.round((record.completedStepIds.length / totalSteps) * 100);
    return Math.min(100, Math.max(0, percent));
  }

  getOverallCompletionPercent(modules: readonly ModuleIndexEntry[]): number {
    const totalSteps = modules.reduce((acc, mod) => acc + Math.max(0, mod.totalSteps), 0);
    if (totalSteps <= 0) {
      return 0;
    }
    const stateModules = this._state().modules;
    const completedCount = MODULE_IDS.reduce((acc, id) => {
      const entry = modules.find((item) => item.id === id);
      if (!entry) {
        return acc;
      }
      const record = stateModules[id];
      const count =
        record.status === 'completed'
          ? entry.totalSteps
          : Math.min(record.completedStepIds.length, entry.totalSteps);
      return acc + count;
    }, 0);
    return Math.min(100, Math.round((completedCount / totalSteps) * 100));
  }

  markStepCompleted(
    moduleId: ModuleId,
    stepId: string,
    stepIndex: number,
    totalSteps?: number
  ): void {
    const now = new Date().toISOString();
    const current = this._state();
    const prevRecord = current.modules[moduleId];

    const completedStepIds = prevRecord.completedStepIds.includes(stepId)
      ? prevRecord.completedStepIds
      : [...prevRecord.completedStepIds, stepId];
    const skippedStepIds = prevRecord.skippedStepIds.filter((id) => id !== stepId);

    const reachedEnd =
      typeof totalSteps === 'number' &&
      totalSteps > 0 &&
      completedStepIds.length >= totalSteps;

    const status: ModuleProgressStatus =
      reachedEnd || prevRecord.status === 'completed' ? 'completed' : 'in-progress';
    const newlyCompleted = reachedEnd && prevRecord.status !== 'completed';

    const updatedRecord: ModuleProgressRecord = {
      ...prevRecord,
      status,
      lastStepIndex: Math.max(0, stepIndex),
      completedStepIds,
      skippedStepIds,
      ...(status === 'completed'
        ? { completedAt: prevRecord.completedAt ?? now }
        : {}),
      completionCount: newlyCompleted
        ? prevRecord.completionCount + 1
        : prevRecord.completionCount,
    };

    this.commit({
      ...current,
      updatedAt: now,
      modules: {
        ...current.modules,
        [moduleId]: updatedRecord,
      },
    });
  }

  markStepSkipped(moduleId: ModuleId, stepId: string, stepIndex: number): void {
    const now = new Date().toISOString();
    const current = this._state();
    const prevRecord = current.modules[moduleId];

    const isAlreadyCompleted = prevRecord.completedStepIds.includes(stepId);
    const skippedStepIds =
      isAlreadyCompleted || prevRecord.skippedStepIds.includes(stepId)
        ? prevRecord.skippedStepIds
        : [...prevRecord.skippedStepIds, stepId];

    const updatedRecord: ModuleProgressRecord = {
      ...prevRecord,
      status: prevRecord.status === 'not-started' ? 'in-progress' : prevRecord.status,
      lastStepIndex: Math.max(0, stepIndex),
      skippedStepIds,
    };

    this.commit({
      ...current,
      updatedAt: now,
      modules: {
        ...current.modules,
        [moduleId]: updatedRecord,
      },
    });
  }

  markModuleCompleted(moduleId: ModuleId): void {
    const now = new Date().toISOString();
    const current = this._state();
    const prevRecord = current.modules[moduleId];

    const updatedRecord: ModuleProgressRecord = {
      ...prevRecord,
      status: 'completed',
      completedAt: now,
      completionCount: prevRecord.completionCount + 1,
    };

    this.commit({
      ...current,
      updatedAt: now,
      modules: {
        ...current.modules,
        [moduleId]: updatedRecord,
      },
    });
  }

  markTourCompleted(tourId: string): void {
    const current = this._state();
    if (current.completedTourIds.includes(tourId)) {
      return;
    }
    this.commit({
      ...current,
      updatedAt: new Date().toISOString(),
      completedTourIds: [...current.completedTourIds, tourId],
    });
  }

  setTheme(theme: SimulatorTheme): void {
    const current = this._state();
    if (current.preferredTheme === theme) {
      return;
    }
    this.commit({
      ...current,
      updatedAt: new Date().toISOString(),
      preferredTheme: theme,
    });
  }

  reset(): void {
    const fresh = this.store.reset();
    this._state.set(fresh);
  }

  private commit(nextState: UserProgressState): void {
    this._state.set(nextState);
    this.store.save(nextState);
  }
}
