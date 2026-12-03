import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { TourStep } from '../../core/models';
import { computeTooltipPosition } from './tooltip-position';
import { TourTooltipComponent } from './tour-tooltip.component';

describe('TourTooltipComponent & computeTooltipPosition', () => {
  const sampleStep: TourStep = {
    id: 'step-quote',
    order: 2,
    modality: 'PRACTICO',
    title: 'Ajustar tarifa',
    body: 'Usa los botones - y + para cotizar.',
    tips: ['Revisa la distancia', 'Pulsa ACEPTAR al finalizar'],
    target: { kind: 'dom-selector', tourId: 'btn-plus' },
    preferredPlacement: 'bottom',
    allowSkip: true,
    source: { document: 'Parte_2_ok.pdf', page: 5, classification: 'DOC' },
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TourTooltipComponent],
    });
  });

  it('computes placements across 4 directions, collision flip and mobile bottom-sheet fallback', () => {
    const size = { width: 320, height: 200 };
    const desktop = { width: 1200, height: 800 };

    const bottomPos = computeTooltipPosition(
      { left: 400, top: 100, width: 120, height: 50, right: 520, bottom: 150 },
      size,
      desktop,
      'bottom'
    );
    expect(bottomPos.placement).toBe('bottom');
    expect(bottomPos.isSheet).toBe(false);

    // Target cerca del borde inferior -> rota hacia 'top'
    const flippedTop = computeTooltipPosition(
      { left: 400, top: 680, width: 120, height: 50, right: 520, bottom: 730 },
      size,
      desktop,
      'bottom'
    );
    expect(flippedTop.placement).toBe('top');

    // Direcciones explícitas right y left
    const rightPos = computeTooltipPosition(
      { left: 100, top: 300, width: 100, height: 60, right: 200, bottom: 360 },
      size,
      desktop,
      'right'
    );
    expect(rightPos.placement).toBe('right');

    const leftPos = computeTooltipPosition(
      { left: 900, top: 300, width: 100, height: 60, right: 1000, bottom: 360 },
      size,
      desktop,
      'left'
    );
    expect(leftPos.placement).toBe('left');

    // Fallback móvil cuando objetivo ocupa > 55% de alto
    const mobileSheet = computeTooltipPosition(
      { left: 20, top: 40, width: 320, height: 480, right: 340, bottom: 520 },
      size,
      { width: 375, height: 700 },
      'right'
    );
    expect(mobileSheet.isSheet).toBe(true);
    expect(mobileSheet.placement).toBe('bottom-sheet');
  });

  it('renders ARIA attributes, source reference, feedback and handles keyboard shortcuts', () => {
    const fixture = TestBed.createComponent(TourTooltipComponent);
    const onNext = vi.fn();
    const onPrev = vi.fn();
    const onSkip = vi.fn();
    const onClose = vi.fn();

    fixture.componentInstance.nextClicked.subscribe(onNext);
    fixture.componentInstance.prevClicked.subscribe(onPrev);
    fixture.componentInstance.skipClicked.subscribe(onSkip);
    fixture.componentInstance.closeClicked.subscribe(onClose);

    fixture.componentRef.setInput('step', sampleStep);
    fixture.componentRef.setInput('stepIndex', 1);
    fixture.componentRef.setInput('totalSteps', 3);
    fixture.componentRef.setInput('canGoPrev', true);
    fixture.componentRef.setInput('canGoNext', true);
    fixture.componentRef.setInput('canSkip', true);
    fixture.componentRef.setInput('viewport', { width: 1200, height: 800 });
    fixture.componentRef.setInput('targetRect', {
      left: 400,
      top: 100,
      width: 120,
      height: 50,
      right: 520,
      bottom: 150,
    });
    fixture.componentRef.setInput('feedback', {
      kind: 'error',
      message: 'Pulsa el botón +',
      timestamp: 1,
    });
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const dialog = host.querySelector('[role="dialog"]') as HTMLElement;
    expect(dialog.getAttribute('aria-labelledby')).toBe('tour-step-title-step-quote');
    expect(host.querySelector('.modality-pill')).toBeNull();
    expect(host.querySelector('.close-btn')).toBeNull();
    expect(host.querySelector('.tooltip-head .tooltip-title')?.textContent?.trim()).toBe('Ajustar tarifa');
    expect(host.querySelector('.tooltip-head .step-counter')?.textContent?.trim()).toBe('Paso 2 de 3');
    expect(host.textContent).toContain('Fuente: Parte_2_ok.pdf, pág. 5');
    expect(host.querySelector('[aria-live="assertive"]')?.textContent).toContain('Pulsa el botón +');

    host.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    host.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    host.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(onNext).toHaveBeenCalledTimes(1);
    expect(onPrev).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(1);

    (host.querySelector('.btn-ghost') as HTMLButtonElement).click();
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it('sets adaptive max-height, focuses dialog on step change, handles Enter on EXPLICATIVO without conflicting with buttons', async () => {
    const doc = TestBed.inject(DOCUMENT);
    const fixture = TestBed.createComponent(TourTooltipComponent);
    const onNext = vi.fn();
    const onPrev = vi.fn();
    fixture.componentInstance.nextClicked.subscribe(onNext);
    fixture.componentInstance.prevClicked.subscribe(onPrev);

    const explanatoryStep: TourStep = {
      ...sampleStep,
      id: 'step-exp',
      modality: 'EXPLICATIVO',
    };

    fixture.componentRef.setInput('step', explanatoryStep);
    fixture.componentRef.setInput('canGoPrev', true);
    fixture.componentRef.setInput('canGoNext', true);
    fixture.componentRef.setInput('viewport', { width: 1024, height: 420 });
    fixture.detectChanges();
    await Promise.resolve();

    const host = fixture.nativeElement as HTMLElement;
    const dialog = host.querySelector('.tour-tooltip') as HTMLElement;
    const topPx = Number.parseFloat(dialog.style.top);
    const maxHeightPx = Number.parseFloat(dialog.style.maxHeight);
    expect(topPx).toBeGreaterThanOrEqual(12);
    expect(maxHeightPx).toBeLessThanOrEqual(396);
    expect(topPx + maxHeightPx).toBeLessThanOrEqual(420 - 12);
    expect(doc.activeElement).toBe(dialog);

    // Enter sobre el diálogo en paso EXPLICATIVO avanza
    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(onNext).toHaveBeenCalledTimes(1);

    // Enter sobre un botón interno ("Anterior") NO dispara nextClicked
    const prevBtn = host.querySelector('.btn-secondary') as HTMLButtonElement;
    prevBtn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(onNext).toHaveBeenCalledTimes(1);

    // Cambio a paso PRACTICO vuelve a enfocar el diálogo y desactiva Enter para avanzar
    fixture.componentRef.setInput('step', { ...sampleStep, id: 'step-prac-2', modality: 'PRACTICO' });
    fixture.detectChanges();
    await Promise.resolve();
    expect(doc.activeElement).toBe(dialog);

    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('uses real DOM dimensions when getBoundingClientRect reports rendered size to avoid viewport overflow', async () => {
    const fixture = TestBed.createComponent(TourTooltipComponent);
    fixture.componentRef.setInput('step', { ...sampleStep, id: 'step-measured', preferredPlacement: 'bottom' });
    fixture.componentRef.setInput('viewport', { width: 1024, height: 500 });
    fixture.componentRef.setInput('targetRect', {
      left: 300,
      top: 120,
      width: 120,
      height: 40,
      right: 420,
      bottom: 160,
    });
    fixture.detectChanges();

    const dialog = (fixture.nativeElement as HTMLElement).querySelector('.tour-tooltip') as HTMLElement;
    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({
      left: 0,
      top: 0,
      width: 340,
      height: 360,
      right: 340,
      bottom: 360,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    // Fuerza medición del DOM con el nuevo step id
    fixture.componentRef.setInput('step', { ...sampleStep, id: 'step-measured-2', preferredPlacement: 'bottom' });
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();

    const topPx = Number.parseFloat(dialog.style.top);
    expect(topPx + 360).toBeLessThanOrEqual(500);
  });

  it('never clamps horizontally onto the hotspot and caps bottom within narrow phone viewports (422x729 and 360x740)', () => {
    const narrow422 = computeTooltipPosition(
      { left: 34.69, top: 308.88, width: 99.22, height: 96.83, right: 133.91, bottom: 405.71 },
      { width: 398, height: 396 },
      { width: 422, height: 729 },
      'auto'
    );

    expect(narrow422.placement).toBe('bottom-sheet');
    expect(narrow422.isSheet).toBe(true);
    expect(narrow422.top).toBeGreaterThanOrEqual(417);
    expect(narrow422.maxHeightPx).toBeGreaterThanOrEqual(160);
    expect(narrow422.top + (narrow422.maxHeightPx ?? 0)).toBeLessThanOrEqual(729 - 12);

    const narrow360 = computeTooltipPosition(
      { left: 33.69, top: 322.79, width: 85.34, height: 83.29, right: 119.03, bottom: 406.08 },
      { width: 336, height: 396 },
      { width: 360, height: 740 },
      'auto'
    );

    expect(narrow360.placement).toBe('bottom-sheet');
    expect(narrow360.isSheet).toBe(true);
    expect(narrow360.top).toBeGreaterThan(406.08);
    expect(narrow360.maxHeightPx).toBeDefined();
    expect(narrow360.top + (narrow360.maxHeightPx ?? 0)).toBeLessThanOrEqual(740 - 12);
  });

  it('uses compact bottom-sheet or top-sheet without overlapping target on small phones (360x640)', () => {
    // Objetivo arriba/centro -> panel inferior debajo sin solapamiento
    const topTarget = computeTooltipPosition(
      { left: 20, top: 80, width: 320, height: 260, right: 340, bottom: 340 },
      { width: 336, height: 240 },
      { width: 360, height: 640 },
      'auto'
    );
    expect(topTarget.isSheet).toBe(true);
    expect(topTarget.placement).toBe('bottom-sheet');
    expect(topTarget.top).toBeGreaterThanOrEqual(352);
    expect(topTarget.top + (topTarget.maxHeightPx ?? 0)).toBeLessThanOrEqual(640 - 12);

    // Objetivo en el borde inferior -> permanece fijo abajo como bottom-sheet
    const bottomTarget = computeTooltipPosition(
      { left: 100, top: 460, width: 160, height: 120, right: 260, bottom: 580 },
      { width: 336, height: 240 },
      { width: 360, height: 640 },
      'auto'
    );
    expect(bottomTarget.isSheet).toBe(true);
    expect(bottomTarget.placement).toBe('bottom-sheet');
    expect(bottomTarget.top).toBeGreaterThanOrEqual(12);
    expect(bottomTarget.top + (bottomTarget.maxHeightPx ?? 0)).toBeLessThanOrEqual(640 - 12);
  });

  it('keeps actions pinned outside scrollable .tooltip-content and respects prefers-reduced-motion on feedback', async () => {
    const doc = TestBed.inject(DOCUMENT);
    const win = doc.defaultView as (Window & { matchMedia?: typeof window.matchMedia }) | null;
    const originalMatchMedia = win?.matchMedia;
    if (win) {
      win.matchMedia = vi.fn().mockReturnValue({
        matches: true,
        media: '(prefers-reduced-motion: reduce)',
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(),
      } as unknown as MediaQueryList);
    }

    try {
      const fixture = TestBed.createComponent(TourTooltipComponent);
      fixture.componentRef.setInput('step', sampleStep);
      fixture.componentRef.setInput('canGoNext', true);
      fixture.componentRef.setInput('viewport', { width: 360, height: 740 });
      fixture.detectChanges();

      const host = fixture.nativeElement as HTMLElement;
      const content = host.querySelector('.tooltip-content') as HTMLElement;
      const actions = host.querySelector('.tooltip-actions') as HTMLElement;
      const nextBtn = host.querySelector('.tooltip-actions .btn-primary') as HTMLButtonElement;

      expect(content).toBeTruthy();
      expect(actions).toBeTruthy();
      expect(content.contains(nextBtn)).toBe(false);

      Object.defineProperty(content, 'scrollHeight', { value: 320, configurable: true });
      Object.defineProperty(content, 'clientHeight', { value: 180, configurable: true });
      const scrollToSpy = vi.fn();
      content.scrollTo = scrollToSpy;

      fixture.componentRef.setInput('feedback', {
        kind: 'success',
        message: '¡Correcto! Muy bien.',
        timestamp: 2,
      });
      fixture.detectChanges();
      await Promise.resolve();

      expect(scrollToSpy).toHaveBeenCalledWith({ top: 320, behavior: 'auto' });
    } finally {
      if (win) {
        win.matchMedia = originalMatchMedia as typeof window.matchMedia;
      }
    }
  });

  it('keeps bottom-sheet anchored at the bottom across 320px, 430px and shrunk virtual keyboard viewports', () => {
    for (const vp of [
      { width: 320, height: 568 },
      { width: 430, height: 932 },
      { width: 360, height: 420 },
    ]) {
      const bottomRect = {
        left: 16,
        top: vp.height - 96,
        width: 96,
        height: 76,
        right: 112,
        bottom: vp.height - 20,
      };
      const pos = computeTooltipPosition(
        bottomRect,
        { width: vp.width - 24, height: 220 },
        vp,
        'auto'
      );
      expect(pos.isSheet).toBe(true);
      expect(pos.placement).toBe('bottom-sheet');
      expect(pos.top).toBeGreaterThanOrEqual(12);
      expect(pos.top + (pos.maxHeightPx ?? 0)).toBeLessThanOrEqual(vp.height - 12);
    }
  });

  it('applies .is-docked-bottom and bottom-sheet placement even on desktop when dockBottom is true', () => {
    const fixture = TestBed.createComponent(TourTooltipComponent);
    fixture.componentRef.setInput('step', sampleStep);
    fixture.componentRef.setInput('dockBottom', true);
    fixture.componentRef.setInput('viewport', { width: 1280, height: 800 });
    fixture.componentRef.setInput('targetRect', {
      left: 500,
      top: 200,
      width: 120,
      height: 50,
      right: 620,
      bottom: 250,
    });
    fixture.detectChanges();

    const section = (fixture.nativeElement as HTMLElement).querySelector('.tour-tooltip') as HTMLElement;
    expect(section.classList.contains('is-docked-bottom')).toBe(true);
    expect(section.classList.contains('is-sheet')).toBe(true);
    expect(section.getAttribute('data-placement')).toBe('bottom-sheet');
    expect(section.style.top).toBe('');
    expect(section.style.left).toBe('');
  });
});
