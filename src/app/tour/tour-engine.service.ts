import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { TourConfig, TourStep } from '../core/models';
import { TourActionHandlerService } from './tour-action-handler.service';
import {
  TourActionEvent,
  TourConditionContext,
  TourFeedback,
  TourStatus,
  TourStepChangeEvent,
  TourStepOutcome,
} from './tour.types';

@Injectable({ providedIn: 'root' })
export class TourEngineService {
  private readonly actionHandler = inject(TourActionHandlerService);

  private readonly _status = signal<TourStatus>('idle');
  private readonly _currentTour = signal<TourConfig | null>(null);
  private readonly _currentStepIndex = signal<number>(0);
  private readonly _stepAttemptErrors = signal<number>(0);
  private readonly _lastFeedback = signal<TourFeedback | null>(null);
  private readonly _stepOutcomes = signal<readonly TourStepOutcome[]>([]);
  private readonly stepChangedSubject = new Subject<TourStepChangeEvent>();

  readonly status = this._status.asReadonly();
  readonly currentTour = this._currentTour.asReadonly();
  readonly currentStepIndex = this._currentStepIndex.asReadonly();
  readonly stepAttemptErrors = this._stepAttemptErrors.asReadonly();
  readonly lastFeedback = this._lastFeedback.asReadonly();
  readonly stepOutcomes = this._stepOutcomes.asReadonly();
  readonly stepChanged$: Observable<TourStepChangeEvent> = this.stepChangedSubject.asObservable();

  readonly totalSteps = computed(() => this._currentTour()?.steps.length ?? 0);

  readonly currentStep = computed<TourStep | null>(() => {
    const tour = this._currentTour();
    const index = this._currentStepIndex();
    if (!tour || index < 0 || index >= tour.steps.length) {
      return null;
    }
    return tour.steps[index];
  });

  readonly isCurrentStepUnlocked = computed<boolean>(() => {
    const step = this.currentStep();
    if (!step) {
      return false;
    }
    if (step.modality === 'EXPLICATIVO') {
      return true;
    }
    const outcome = this._stepOutcomes()[this._currentStepIndex()];
    return outcome === 'completed' || outcome === 'skipped';
  });

  readonly canGoPrev = computed<boolean>(
    () => this._status() === 'running' && this._currentStepIndex() > 0
  );

  readonly canGoNext = computed<boolean>(() => {
    if (this._status() !== 'running' || this.currentStep() === null) {
      return false;
    }
    if (this._currentTour()?.allowFreeAdvance) {
      return true;
    }
    return this.isCurrentStepUnlocked();
  });

  readonly canSkip = computed<boolean>(() => {
    const step = this.currentStep();
    return (
      this._status() === 'running' &&
      step !== null &&
      step.modality !== 'EXPLICATIVO' &&
      step.allowSkip &&
      !this.isCurrentStepUnlocked()
    );
  });

  start(
    config: TourConfig,
    startAt = 0,
    initialOutcomes?: readonly TourStepOutcome[]
  ): void {
    this._currentTour.set(config);
    this._stepAttemptErrors.set(0);
    this._lastFeedback.set(null);

    if (config.steps.length === 0) {
      this._currentStepIndex.set(0);
      this._stepOutcomes.set([]);
      this._status.set('completed');
      return;
    }

    const clampedIndex = Math.max(0, Math.min(startAt, config.steps.length - 1));
    const outcomes = config.steps.map((_, idx) => initialOutcomes?.[idx] ?? 'pending');
    this._stepOutcomes.set(outcomes);
    this._currentStepIndex.set(clampedIndex);
    this._status.set('running');
    this.emitStepChanged();
  }

  next(): void {
    if (!this.canGoNext()) {
      return;
    }

    const index = this._currentStepIndex();
    if (this._stepOutcomes()[index] === 'pending') {
      this.setOutcomeAt(index, 'completed');
    }

    if (index + 1 < this.totalSteps()) {
      this.moveToIndex(index + 1);
      return;
    }

    this.finish();
  }

  prev(): void {
    if (!this.canGoPrev()) {
      return;
    }
    this.moveToIndex(this._currentStepIndex() - 1);
  }

  skipStep(): void {
    if (!this.canSkip()) {
      return;
    }

    const index = this._currentStepIndex();
    this.setOutcomeAt(index, 'skipped');

    if (index + 1 < this.totalSteps()) {
      this.moveToIndex(index + 1);
      return;
    }

    this.finish();
  }

  goToStep(index: number): void {
    const tour = this._currentTour();
    const status = this._status();
    if (!tour || (status !== 'running' && status !== 'paused')) {
      return;
    }
    if (!Number.isInteger(index) || index < 0 || index >= tour.steps.length) {
      return;
    }

    this._status.set('running');
    this.moveToIndex(index);
  }

  pause(): void {
    if (this._status() === 'running') {
      this._status.set('paused');
    }
  }

  resume(): void {
    if (this._status() === 'paused') {
      this._status.set('running');
    }
  }

  restart(): void {
    const tour = this._currentTour();
    if (!tour) {
      return;
    }
    this.start(tour, 0);
  }

  finish(): void {
    if (this._status() === 'idle') {
      return;
    }
    this._status.set('completed');
    this._lastFeedback.set(null);
  }

  reset(): void {
    this._status.set('idle');
    this._currentTour.set(null);
    this._currentStepIndex.set(0);
    this._stepOutcomes.set([]);
    this._stepAttemptErrors.set(0);
    this._lastFeedback.set(null);
  }

  submitAction(action: TourActionEvent): boolean {
    const step = this.currentStep();
    if (this._status() !== 'running' || !step || step.modality !== 'PRACTICO') {
      return false;
    }

    if (this.actionHandler.validatePracticalAction(step, action)) {
      this.setOutcomeAt(this._currentStepIndex(), 'completed');
      this._lastFeedback.set(
        step.successMessage
          ? {
              kind: 'success',
              message: step.successMessage,
              timestamp: Date.now(),
            }
          : null
      );
      return true;
    }

    this._stepAttemptErrors.update((count) => count + 1);
    this._lastFeedback.set({
      kind: 'error',
      message: step.errorMessage ?? 'Ese no es el control indicado. Inténtalo nuevamente.',
      timestamp: Date.now(),
    });
    return false;
  }

  evaluateContext(context: TourConditionContext): boolean {
    const step = this.currentStep();
    if (
      this._status() !== 'running' ||
      !step ||
      step.modality !== 'CONDICIONAL' ||
      !step.condition
    ) {
      return false;
    }

    if (this.actionHandler.evaluateCondition(step.condition, context)) {
      this.setOutcomeAt(this._currentStepIndex(), 'completed');
      this._lastFeedback.set(
        step.successMessage
          ? {
              kind: 'success',
              message: step.successMessage,
              timestamp: Date.now(),
            }
          : null
      );
      return true;
    }

    return false;
  }

  notifyOutsideClick(): void {
    const step = this.currentStep();
    if (this._status() !== 'running' || !step || this.isCurrentStepUnlocked()) {
      return;
    }

    this._stepAttemptErrors.update((count) => count + 1);
    this._lastFeedback.set({
      kind: 'info',
      message: step.errorMessage ?? 'Toca el elemento resaltado para continuar.',
      timestamp: Date.now(),
    });
  }

  private moveToIndex(index: number): void {
    this._currentStepIndex.set(index);
    this._stepAttemptErrors.set(0);
    this._lastFeedback.set(null);
    this.emitStepChanged();
  }

  private setOutcomeAt(index: number, outcome: TourStepOutcome): void {
    this._stepOutcomes.update((items) =>
      items.map((item, idx) => (idx === index ? outcome : item))
    );
  }

  private emitStepChanged(): void {
    const tour = this._currentTour();
    const step = this.currentStep();
    if (!tour || !step) {
      return;
    }
    this.stepChangedSubject.next({
      tourId: tour.id,
      stepIndex: this._currentStepIndex(),
      totalSteps: tour.steps.length,
      step,
      status: this._status(),
    });
  }
}
