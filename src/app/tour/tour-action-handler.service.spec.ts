import { TestBed } from '@angular/core/testing';
import { TourStep } from '../core/models';
import { TourActionHandlerService } from './tour-action-handler.service';

describe('TourActionHandlerService', () => {
  let service: TourActionHandlerService;

  const practicalStep: TourStep = {
    id: 'step-1',
    order: 1,
    modality: 'PRACTICO',
    title: 'Aceptar servicio',
    body: 'Pulsa ACEPTAR.',
    tips: [],
    target: { kind: 'dom-selector', tourId: 'btn-aceptar' },
    preferredPlacement: 'bottom',
    allowSkip: true,
    expectedAction: { targetId: 'btn-aceptar', actionType: 'SUBMIT_QUOTE' },
    source: { document: 'Parte_2_ok.pdf', page: 5, classification: 'DOC' },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TourActionHandlerService);
  });

  it('validates practical actions by targetId and optional actionType', () => {
    expect(
      service.validatePracticalAction(practicalStep, {
        targetId: 'btn-aceptar',
        actionType: 'SUBMIT_QUOTE',
      })
    ).toBe(true);

    expect(
      service.validatePracticalAction(practicalStep, {
        targetId: 'btn-otro',
        actionType: 'SUBMIT_QUOTE',
      })
    ).toBe(false);

    expect(
      service.validatePracticalAction(practicalStep, {
        targetId: 'btn-aceptar',
        actionType: 'CANCEL_ACTIVE_TRIP',
      })
    ).toBe(false);
  });

  it('evaluates nested context paths safely across all 5 operators', () => {
    const context = {
      currentStateId: 'S17',
      quotedFare: 23.5,
      voucherForm: {
        passengers: ['P1', 'P2'],
        companyName: 'EMPRESA DEMO',
      },
    };

    expect(
      service.evaluateCondition(
        { field: 'currentStateId', operator: 'eq', value: 'S17', description: 'Estado S17' },
        context
      )
    ).toBe(true);

    expect(
      service.evaluateCondition(
        { field: 'currentStateId', operator: 'neq', value: 'S01', description: 'Distinto a S01' },
        context
      )
    ).toBe(true);

    expect(
      service.evaluateCondition(
        { field: 'quotedFare', operator: 'gt', value: 21.5, description: 'Tarifa mayor a 21.5' },
        context
      )
    ).toBe(true);

    expect(
      service.evaluateCondition(
        { field: 'voucherForm.passengers.length', operator: 'gte', value: 2, description: '>= 2' },
        context
      )
    ).toBe(true);

    expect(
      service.evaluateCondition(
        { field: 'voucherForm.passengers', operator: 'contains', value: 'P2', description: 'Incluye P2' },
        context
      )
    ).toBe(true);

    expect(
      service.evaluateCondition(
        { field: 'voucherForm.companyName', operator: 'contains', value: 'DEMO', description: 'Texto' },
        context
      )
    ).toBe(true);

    expect(service.resolveFieldPath(context, '__proto__.polluted')).toBeUndefined();
    expect(service.resolveFieldPath(context, 'missing.path')).toBeUndefined();
  });
});
