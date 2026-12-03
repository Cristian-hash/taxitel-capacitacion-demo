import { TestBed } from '@angular/core/testing';
import { TourConfig } from '../core/models';
import { TourEngineService } from './tour-engine.service';
import { TourStepChangeEvent } from './tour.types';

describe('TourEngineService', () => {
  let service: TourEngineService;

  const tourConfig: TourConfig = {
    id: 'tour-demo',
    title: 'Recorrido de prueba',
    description: 'Cubre las 3 modalidades.',
    scope: 'simulator-live',
    steps: [
      {
        id: 's-exp',
        order: 1,
        modality: 'EXPLICATIVO',
        title: 'Paso explicativo',
        body: 'Lectura inicial',
        tips: [],
        target: { kind: 'stage-center' },
        preferredPlacement: 'auto',
        allowSkip: false,
        source: { document: 'PARTE_1.pdf', page: 3, classification: 'DOC' },
      },
      {
        id: 's-prac',
        order: 2,
        modality: 'PRACTICO',
        title: 'Paso práctico',
        body: 'Pulsa el botón correcto',
        tips: ['Toca el botón azul'],
        target: { kind: 'dom-selector', tourId: 'btn-en-sitio' },
        preferredPlacement: 'bottom',
        allowSkip: true,
        expectedAction: { targetId: 'btn-en-sitio', actionType: 'ARRIVE_AT_PICKUP_EN_SITIO' },
        successMessage: 'Correcto',
        errorMessage: 'Intenta sobre EN SITIO',
        source: { document: 'Parte_2_ok.pdf', page: 7, classification: 'DOC' },
      },
      {
        id: 's-cond',
        order: 3,
        modality: 'CONDICIONAL',
        title: 'Paso condicional',
        body: 'Agrega al menos 2 pasajeros',
        tips: [],
        target: { kind: 'dom-selector', tourId: 'voucher-passengers' },
        preferredPlacement: 'top',
        allowSkip: false,
        condition: {
          field: 'voucherForm.passengers.length',
          operator: 'gte',
          value: 2,
          description: 'Mínimo 2 pasajeros',
        },
        source: { document: 'PARTE_4_ok.pdf', page: 5, classification: 'DOC' },
      },
    ],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TourEngineService);
  });

  it('handles start, explicativo unlock, practico lock/errors/unlock and condicional completion', () => {
    const events: TourStepChangeEvent[] = [];
    const sub = service.stepChanged$.subscribe((e) => events.push(e));

    expect(service.status()).toBe('idle');
    service.start(tourConfig);

    expect(service.status()).toBe('running');
    expect(service.currentStep()?.id).toBe('s-exp');
    expect(service.isCurrentStepUnlocked()).toBe(true);
    expect(service.canGoPrev()).toBe(false);
    expect(service.canGoNext()).toBe(true);
    expect(service.canSkip()).toBe(false);

    service.next();
    expect(service.currentStepIndex()).toBe(1);
    expect(service.stepOutcomes()[0]).toBe('completed');
    expect(service.isCurrentStepUnlocked()).toBe(false);
    expect(service.canGoNext()).toBe(false);
    expect(service.canSkip()).toBe(true);

    // Acción incorrecta y clic fuera incrementan stepAttemptErrors
    expect(service.submitAction({ targetId: 'wrong-btn' })).toBe(false);
    expect(service.stepAttemptErrors()).toBe(1);
    expect(service.lastFeedback()?.kind).toBe('error');

    service.notifyOutsideClick();
    expect(service.stepAttemptErrors()).toBe(2);
    expect(service.lastFeedback()?.kind).toBe('info');

    // Acción válida desbloquea
    expect(
      service.submitAction({
        targetId: 'btn-en-sitio',
        actionType: 'ARRIVE_AT_PICKUP_EN_SITIO',
      })
    ).toBe(true);
    expect(service.isCurrentStepUnlocked()).toBe(true);
    expect(service.lastFeedback()?.kind).toBe('success');
    expect(service.canSkip()).toBe(false);

    service.next();
    expect(service.currentStepIndex()).toBe(2);
    expect(service.stepAttemptErrors()).toBe(0);
    expect(service.canSkip()).toBe(false);
    expect(service.isCurrentStepUnlocked()).toBe(false);

    // Condición incumplida vs cumplida
    expect(service.evaluateContext({ voucherForm: { passengers: ['P1'] } })).toBe(false);
    expect(service.isCurrentStepUnlocked()).toBe(false);
    expect(service.evaluateContext({ voucherForm: { passengers: ['P1', 'P2'] } })).toBe(true);
    expect(service.isCurrentStepUnlocked()).toBe(true);

    service.next();
    expect(service.status()).toBe('completed');
    expect(events.map((e) => e.step.id)).toEqual(['s-exp', 's-prac', 's-cond']);
    sub.unsubscribe();
  });

  it('supports skipStep, prev, goToStep, pause/resume, restart, empty tour and reset', () => {
    service.start({ ...tourConfig, steps: [] });
    expect(service.status()).toBe('completed');
    expect(service.currentStep()).toBeNull();

    service.start(tourConfig, 1);
    expect(service.currentStepIndex()).toBe(1);
    service.pause();
    expect(service.status()).toBe('paused');
    service.resume();
    expect(service.status()).toBe('running');

    service.skipStep();
    expect(service.stepOutcomes()[1]).toBe('skipped');
    expect(service.currentStepIndex()).toBe(2);

    service.prev();
    expect(service.currentStepIndex()).toBe(1);
    expect(service.isCurrentStepUnlocked()).toBe(true);

    service.goToStep(0);
    expect(service.currentStepIndex()).toBe(0);

    service.restart();
    expect(service.currentStepIndex()).toBe(0);
    expect(service.stepOutcomes()).toEqual(['pending', 'pending', 'pending']);

    service.reset();
    expect(service.status()).toBe('idle');
    expect(service.currentTour()).toBeNull();
  });

  it('enforces defensive guards on locked next(), disallowed skipStep(), out-of-range goToStep() and idle finish()', () => {
    const events: TourStepChangeEvent[] = [];
    const sub = service.stepChanged$.subscribe((e) => events.push(e));

    // finish() y goToStep() cuando está en idle no hacen nada
    service.finish();
    expect(service.status()).toBe('idle');
    service.goToStep(0);
    expect(service.status()).toBe('idle');

    // Inicia en paso 1 (PRACTICO, allowSkip: true) -> next() bloqueado no avanza
    service.start(tourConfig, 1);
    expect(events.length).toBe(1);
    service.next();
    expect(service.currentStepIndex()).toBe(1);
    expect(events.length).toBe(1);

    // Ir a paso 2 (CONDICIONAL, allowSkip: false) -> skipStep() no omite ni avanza
    service.goToStep(2);
    expect(events.length).toBe(2);
    service.skipStep();
    expect(service.currentStepIndex()).toBe(2);
    expect(service.stepOutcomes()[2]).toBe('pending');
    expect(service.status()).toBe('running');

    // goToStep fuera de rango o no entero es ignorado
    service.goToStep(-1);
    service.goToStep(99);
    service.goToStep(1.5);
    expect(service.currentStepIndex()).toBe(2);
    expect(events.length).toBe(2);

    sub.unsubscribe();
  });

  it('does not emit success feedback when the step has no successMessage', () => {
    const configWithoutSuccess: TourConfig = {
      ...tourConfig,
      steps: tourConfig.steps.map((s) =>
        s.id === 's-prac' ? { ...s, successMessage: undefined } : s
      ),
    };

    service.start(configWithoutSuccess, 1);
    expect(
      service.submitAction({
        targetId: 'btn-en-sitio',
        actionType: 'ARRIVE_AT_PICKUP_EN_SITIO',
      })
    ).toBe(true);
    expect(service.isCurrentStepUnlocked()).toBe(true);
    expect(service.lastFeedback()).toBeNull();
  });

  it('allows advancing from initial step without submitAction when allowFreeAdvance is true', () => {
    service.start({ ...tourConfig, allowFreeAdvance: true }, 1);
    expect(service.canGoNext()).toBe(true);
    expect(service.isCurrentStepUnlocked()).toBe(false);

    service.next();
    expect(service.stepOutcomes()[1]).toBe('completed');
    expect(service.currentStepIndex()).toBe(2);
  });
});
