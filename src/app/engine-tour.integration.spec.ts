import { ChangeDetectionStrategy, Component, effect, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Capture, TourConfig } from './core/models';
import { PhoneFrameComponent, ScreenCaptureComponent } from './engine';
import {
  ResolvedTarget,
  TourEngineService,
  TourOverlayComponent,
  TourProgressComponent,
  TourTargetResolverService,
  TourTooltipComponent,
} from './tour';

@Component({
  standalone: true,
  imports: [
    PhoneFrameComponent,
    ScreenCaptureComponent,
    TourOverlayComponent,
    TourTooltipComponent,
    TourProgressComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-tour-progress
      [title]="tourEngine.currentTour()?.title ?? ''"
      [currentStepIndex]="tourEngine.currentStepIndex()"
      [totalSteps]="tourEngine.totalSteps()"
      [outcomes]="tourEngine.stepOutcomes()"
      (restartClicked)="tourEngine.restart()"
      (stepSelected)="tourEngine.goToStep($event)"
    />

    <app-phone-frame theme="dark" label="Integración Fase 3">
      <app-screen-capture
        [capture]="capture()"
        [interactive]="true"
        (hotspotClicked)="onHotspotClicked($event)"
      />
    </app-phone-frame>

    @if (tourEngine.status() === 'running' && tourEngine.currentStep(); as step) {
      <app-tour-overlay
        [active]="true"
        [targetRect]="resolvedTarget()?.found ? resolvedTarget()!.rectPx : null"
        [allowTargetInteraction]="step.modality !== 'EXPLICATIVO'"
        (outsideClick)="tourEngine.notifyOutsideClick()"
      />

      <app-tour-tooltip
        [step]="step"
        [stepIndex]="tourEngine.currentStepIndex()"
        [totalSteps]="tourEngine.totalSteps()"
        [targetRect]="resolvedTarget()?.found ? resolvedTarget()!.rectPx : null"
        [canGoPrev]="tourEngine.canGoPrev()"
        [canGoNext]="tourEngine.canGoNext()"
        [canSkip]="tourEngine.canSkip()"
        [feedback]="tourEngine.lastFeedback()"
        (prevClicked)="tourEngine.prev()"
        (nextClicked)="tourEngine.next()"
        (skipClicked)="tourEngine.skipStep()"
        (closeClicked)="tourEngine.pause()"
      />
    }
  `,
})
class IntegrationHostComponent {
  readonly tourEngine = inject(TourEngineService);
  private readonly resolver = inject(TourTargetResolverService);

  readonly resolvedTarget = signal<ResolvedTarget | null>(null);

  readonly capture = signal<Capture>({
    imageId: 'p2-pg07-en-sitio',
    src: '/content/parte2/img/p2-pg07-en-sitio.webp',
    alt: 'Captura de prueba',
    width: 300,
    height: 600,
    annotationsBaked: true,
    source: { document: 'Parte_2_ok.pdf', page: 7, classification: 'DOC' },
    highlights: [
      { id: 'hl-btn', kind: 'box', rect: { x: 10, y: 80, w: 80, h: 12 }, color: 'blue' },
    ],
    hotspots: [
      {
        id: 'hs-en-sitio',
        rect: { x: 10, y: 80, w: 80, h: 12 },
        ariaLabel: 'Pulsar EN SITIO',
        correct: true,
      },
    ],
  });

  constructor() {
    effect((onCleanup) => {
      const step = this.tourEngine.currentStep();
      if (!step || this.tourEngine.status() !== 'running') {
        this.resolvedTarget.set(null);
        return;
      }
      const stop = this.resolver.observeTarget(step.target, (res) => {
        this.resolvedTarget.set(res);
      });
      onCleanup(stop);
    });
  }

  onHotspotClicked(hotspotId: string): void {
    this.tourEngine.submitAction({ targetId: hotspotId });
  }
}

describe('Engine + Tour integration (in-memory TestBed)', () => {
  const integrationTour: TourConfig = {
    id: 'integration-tour',
    title: 'Tour integrado P3',
    description: 'Prueba conjunta de engine/ y tour/',
    scope: 'training-captures',
    steps: [
      {
        id: 'int-1',
        order: 1,
        modality: 'EXPLICATIVO',
        title: 'Bienvenida',
        body: 'Paso inicial explicativo',
        tips: ['Pulsa Enter o Siguiente'],
        target: { kind: 'stage-center' },
        preferredPlacement: 'auto',
        allowSkip: false,
        source: { document: 'Parte_2_ok.pdf', page: 7, classification: 'DOC' },
      },
      {
        id: 'int-2',
        order: 2,
        modality: 'PRACTICO',
        title: 'Marcar EN SITIO',
        body: 'Pulsa el hotspot sobre EN SITIO',
        tips: [],
        target: {
          kind: 'capture-rect',
          captureId: 'p2-pg07-en-sitio',
          rect: { x: 10, y: 80, w: 80, h: 12 },
        },
        preferredPlacement: 'top',
        allowSkip: true,
        expectedAction: { targetId: 'hs-en-sitio' },
        errorMessage: 'Pulsa el recuadro de EN SITIO',
        source: { document: 'Parte_2_ok.pdf', page: 7, classification: 'DOC' },
      },
      {
        id: 'int-3',
        order: 3,
        modality: 'CONDICIONAL',
        title: 'Confirmación condicional',
        body: 'Espera cambio de estado',
        tips: [],
        target: { kind: 'stage-center' },
        preferredPlacement: 'auto',
        allowSkip: false,
        condition: {
          field: 'confirmed',
          operator: 'eq',
          value: true,
          description: 'Confirmado',
        },
        source: { document: 'Parte_2_ok.pdf', page: 7, classification: 'DOC' },
      },
    ],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [IntegrationHostComponent],
    });
  });

  it('integrates PhoneFrame, ScreenCapture, HighlightOverlay, HotspotLayer, TourEngine, Resolver, Overlay, Tooltip and Progress', async () => {
    const fixture = TestBed.createComponent(IntegrationHostComponent);
    const engine = TestBed.inject(TourEngineService);

    engine.start(integrationTour);
    await fixture.whenStable();
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;
    expect(hostEl.querySelector('.sim-phone-viewport')?.getAttribute('data-sim-theme')).toBe('dark');
    expect(hostEl.querySelector('[data-highlight-id="hl-btn"]')?.getAttribute('data-kind')).toBe('pulse-halo');

    // Paso 1 (EXPLICATIVO): avanza mediante tecla Enter en el tooltip
    const tooltip = hostEl.querySelector('.tour-tooltip') as HTMLElement;
    tooltip.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();
    fixture.detectChanges();

    expect(engine.currentStepIndex()).toBe(1);
    expect(hostEl.querySelector('.outside-shield')).not.toBeNull();

    // Clic en el escudo exterior del overlay incrementa errores y muestra feedback
    (hostEl.querySelector('.outside-shield') as HTMLElement).click();
    fixture.detectChanges();
    expect(engine.stepAttemptErrors()).toBe(1);
    expect(hostEl.querySelector('[aria-live="assertive"]')?.textContent).toContain('EN SITIO');

    // Clic real en HotspotLayer dentro de ScreenCapture desbloquea Paso 2
    const hotspotBtn = hostEl.querySelector('[data-hotspot-id="hs-en-sitio"]') as HTMLButtonElement;
    hotspotBtn.click();
    fixture.detectChanges();
    expect(engine.isCurrentStepUnlocked()).toBe(true);

    // Avanza a Paso 3 (CONDICIONAL)
    (hostEl.querySelector('.tooltip-actions .btn-primary') as HTMLButtonElement).click();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(engine.currentStepIndex()).toBe(2);

    // Condición cumplida desbloquea y finaliza recorrido
    expect(engine.evaluateContext({ confirmed: true })).toBe(true);
    fixture.detectChanges();
    (hostEl.querySelector('.tooltip-actions .btn-primary') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(engine.status()).toBe('completed');

    // Reinicio desde TourProgressComponent
    (hostEl.querySelector('.restart-btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(engine.status()).toBe('running');
    expect(engine.currentStepIndex()).toBe(0);
  });
});
