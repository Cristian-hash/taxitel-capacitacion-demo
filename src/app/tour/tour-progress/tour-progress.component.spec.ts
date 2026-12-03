import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { TourProgressComponent } from './tour-progress.component';

describe('TourProgressComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TourProgressComponent],
    });
  });

  it('renders segmented outcomes, progressbar ARIA values and emits restart/stepSelected', () => {
    const fixture = TestBed.createComponent(TourProgressComponent);
    const onRestart = vi.fn();
    const onSelect = vi.fn();
    fixture.componentInstance.restartClicked.subscribe(onRestart);
    fixture.componentInstance.stepSelected.subscribe(onSelect);

    fixture.componentRef.setInput('title', 'Módulo 1');
    fixture.componentRef.setInput('currentStepIndex', 2);
    fixture.componentRef.setInput('totalSteps', 4);
    fixture.componentRef.setInput('outcomes', ['completed', 'skipped', 'pending', 'pending']);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const progressBar = host.querySelector('[role="progressbar"]') as HTMLElement;
    const segments = host.querySelectorAll('.segment-item');

    expect(host.textContent).toContain('Paso 3 de 4');
    expect(host.textContent).toContain('1 completados');
    expect(host.textContent).toContain('1 omitidos');
    expect(progressBar.getAttribute('aria-valuenow')).toBe('2');
    expect(progressBar.getAttribute('aria-valuemax')).toBe('4');
    expect(segments.length).toBe(4);
    expect(segments[0].getAttribute('data-state')).toBe('completed');
    expect(segments[1].getAttribute('data-state')).toBe('skipped');
    expect(segments[2].getAttribute('data-state')).toBe('active');
    expect(segments[3].getAttribute('data-state')).toBe('pending');

    (segments[0] as HTMLButtonElement).click();
    expect(onSelect).toHaveBeenCalledWith(0);

    (host.querySelector('.restart-btn') as HTMLButtonElement).click();
    expect(onRestart).toHaveBeenCalledTimes(1);
  });

  it('blocks selecting future segments above maxSelectableIndex (DA-09)', () => {
    const fixture = TestBed.createComponent(TourProgressComponent);
    const onSelect = vi.fn();
    fixture.componentInstance.stepSelected.subscribe(onSelect);

    fixture.componentRef.setInput('currentStepIndex', 1);
    fixture.componentRef.setInput('totalSteps', 4);
    fixture.componentRef.setInput('outcomes', ['completed', 'pending', 'pending', 'pending']);
    fixture.componentRef.setInput('maxSelectableIndex', 1);
    fixture.detectChanges();

    const segments = (fixture.nativeElement as HTMLElement).querySelectorAll(
      '.segment-item'
    ) as NodeListOf<HTMLButtonElement>;
    expect(segments[1].disabled).toBe(false);
    expect(segments[2].disabled).toBe(true);
    expect(segments[3].disabled).toBe(true);

    fixture.componentInstance.onSelectSegment(3);
    expect(onSelect).not.toHaveBeenCalled();

    segments[0].click();
    expect(onSelect).toHaveBeenCalledWith(0);
  });
});
