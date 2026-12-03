import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Procedure, Step } from '../../../core/models';
import { ProcedureIndexComponent } from './procedure-index.component';

describe('ProcedureIndexComponent (DA-09)', () => {
  const procedures: readonly Procedure[] = [
    {
      id: 'proc-1',
      order: 1,
      title: 'Ingreso',
      summary: 'Ingreso inicial',
      stepIds: ['s1', 's2', 's3'],
    },
  ];

  const makeStep = (id: string, order: number): Step => ({
    id,
    order,
    procedureId: 'proc-1',
    modality: 'EXPLICATIVO',
    title: `Paso ${order}`,
    instruction: 'Inst',
    tips: [],
    businessRuleIds: ['RN-01'],
    source: { document: 'PARTE_1.pdf', page: order, classification: 'DOC' },
    captures: [],
  });

  const steps = [makeStep('s1', 1), makeStep('s2', 2), makeStep('s3', 3)];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ProcedureIndexComponent],
    });
  });

  it('disables future unvisited steps while module is incomplete and unlocks all on completion', () => {
    const fixture = TestBed.createComponent(ProcedureIndexComponent);
    const spy = vi.fn();
    fixture.componentInstance.stepSelected.subscribe(spy);

    fixture.componentRef.setInput('procedures', procedures);
    fixture.componentRef.setInput('steps', steps);
    fixture.componentRef.setInput('currentStepId', 's2');
    fixture.componentRef.setInput('completedStepIds', new Set(['s1']));
    fixture.componentRef.setInput('maxAllowedStepIndex', 1);
    fixture.componentRef.setInput('moduleCompleted', false);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const btn1 = host.querySelector('[data-step-id="s1"]') as HTMLButtonElement;
    const btn2 = host.querySelector('[data-step-id="s2"]') as HTMLButtonElement;
    const btn3 = host.querySelector('[data-step-id="s3"]') as HTMLButtonElement;

    expect(btn1.disabled).toBe(false);
    expect(btn2.getAttribute('aria-current')).toBe('step');
    expect(btn3.disabled).toBe(true);
    expect(btn3.getAttribute('aria-disabled')).toBe('true');

    btn3.click();
    expect(spy).not.toHaveBeenCalled();

    btn1.click();
    expect(spy).toHaveBeenCalledWith(0);

    fixture.componentRef.setInput('moduleCompleted', true);
    fixture.detectChanges();
    expect(btn3.disabled).toBe(false);
    btn3.click();
    expect(spy).toHaveBeenCalledWith(2);
  });
});
