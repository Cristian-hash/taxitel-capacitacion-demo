import { TestBed } from '@angular/core/testing';
import { ModuleIndexEntry, ProgressStore, UserProgressState } from '../models';
import {
  LocalStorageProgressStore,
  PROGRESS_STORAGE_KEY,
  PROGRESS_STORE,
  ProgressService,
  createInitialProgressState,
} from './progress.service';

describe('LocalStorageProgressStore & ProgressService', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    window.localStorage.clear();
  });

  it('loads default initial state when localStorage is empty', () => {
    const service = TestBed.inject(ProgressService);
    const state = service.state();

    expect(state.schemaVersion).toBe(1);
    expect(state.preferredTheme).toBe('light');
    expect(state.completedTourIds).toEqual([]);
    expect(state.modules.parte1.status).toBe('not-started');
    expect(state.modules.parte4.status).toBe('not-started');
  });

  it('persists step progress, tours and theme to taxitel.progress.v1 and reloads cleanly', () => {
    const service = TestBed.inject(ProgressService);

    service.markStepCompleted('parte1', 'p1-s01', 1, 2);
    service.markStepSkipped('parte1', 'p1-s02', 2);
    service.markStepCompleted('parte1', 'p1-s02', 2, 2);
    service.markTourCompleted('sim-mission-calle');
    service.setTheme('dark');

    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    expect(raw).not.toBeNull();

    TestBed.resetTestingModule();
    const reloadedService = TestBed.inject(ProgressService);

    expect(reloadedService.preferredTheme()).toBe('dark');
    expect(reloadedService.completedTourIds()).toEqual(['sim-mission-calle']);
    const p1 = reloadedService.getModuleProgress('parte1');
    expect(p1.status).toBe('completed');
    expect(p1.completedStepIds).toEqual(['p1-s01', 'p1-s02']);
    expect(p1.skippedStepIds).toEqual([]);
    expect(p1.completionCount).toBe(1);
  });

  it('falls back safely when localStorage contains corrupt JSON or invalid schema', () => {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, '{corrupt-json');
    const store = new LocalStorageProgressStore();
    const fromCorrupt = store.load();
    expect(fromCorrupt.schemaVersion).toBe(1);
    expect(fromCorrupt.modules.parte1.status).toBe('not-started');

    window.localStorage.setItem(
      PROGRESS_STORAGE_KEY,
      JSON.stringify({ schemaVersion: 99, bad: true })
    );
    const fromInvalidSchema = store.load();
    expect(fromInvalidSchema.schemaVersion).toBe(1);
    expect(fromInvalidSchema.preferredTheme).toBe('light');
  });

  it('keeps working in memory without throwing when QuotaExceededError occurs on save', () => {
    const setItemSpy = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new DOMException('Quota exceeded', 'QuotaExceededError');
      });

    const service = TestBed.inject(ProgressService);
    expect(() => {
      service.markStepCompleted('parte2', 'p2-s01', 1);
      service.setTheme('dark');
    }).not.toThrow();

    expect(setItemSpy).toHaveBeenCalled();
    expect(service.getModuleProgress('parte2').completedStepIds).toEqual(['p2-s01']);
    expect(service.preferredTheme()).toBe('dark');
  });

  it('computes module and overall completion percentages and resets cleanly', () => {
    const service = TestBed.inject(ProgressService);
    const catalog: readonly ModuleIndexEntry[] = [
      {
        id: 'parte1',
        order: 1,
        title: 'M1',
        summary: 'S1',
        icon: 'i1',
        sourceDocument: 'PARTE_1.pdf',
        pageRange: [1, 13],
        totalProcedures: 6,
        totalSteps: 10,
        estimatedMinutes: 8,
        contentUrl: '/content/parte1/module.json',
        relatedTourId: 't1',
        status: 'published',
      },
      {
        id: 'parte2',
        order: 2,
        title: 'M2',
        summary: 'S2',
        icon: 'i2',
        sourceDocument: 'Parte_2_ok.pdf',
        pageRange: [1, 12],
        totalProcedures: 5,
        totalSteps: 10,
        estimatedMinutes: 10,
        contentUrl: '/content/parte2/module.json',
        relatedTourId: 't2',
        status: 'published',
      },
    ];

    service.markStepCompleted('parte1', 'p1-s01', 1, 10);
    service.markStepCompleted('parte1', 'p1-s02', 2, 10);
    service.markModuleCompleted('parte2');

    expect(service.getModuleCompletionPercent('parte1', 10)).toBe(20);
    expect(service.getModuleCompletionPercent('parte2', 10)).toBe(100);
    expect(service.getOverallCompletionPercent(catalog)).toBe(60);

    service.reset();
    expect(service.getModuleProgress('parte1').status).toBe('not-started');
    expect(service.getOverallCompletionPercent(catalog)).toBe(0);
    expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toBeNull();
  });

  it('supports swapping the backend store via PROGRESS_STORE injection token', () => {
    let stored: UserProgressState = createInitialProgressState('2026-11-26T00:00:00.000Z');
    const customStore: ProgressStore = {
      load: () => stored,
      save: (next) => {
        stored = next;
      },
      reset: () => {
        stored = createInitialProgressState('2026-11-26T00:00:00.000Z');
        return stored;
      },
    };

    TestBed.configureTestingModule({
      providers: [{ provide: PROGRESS_STORE, useValue: customStore }],
    });

    const service = TestBed.inject(ProgressService);
    service.markTourCompleted('sim-mission-vales');

    expect(stored.completedTourIds).toEqual(['sim-mission-vales']);
    expect(window.localStorage.getItem(PROGRESS_STORAGE_KEY)).toBeNull();
  });
});
