import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { TrainingModule } from '../../../core/models';
import { ProgressService } from '../../../core/services/progress.service';
import { routes } from '../../../app.routes';
import { TourEngineService } from '../../../tour';

describe('TrainingPlayerComponent (integration & DA-09)', () => {
  const sampleModule: TrainingModule = {
    id: 'parte1',
    schemaVersion: 2,
    title: 'Módulo 1 Demo',
    description: 'Descripción módulo 1',
    source: { document: 'PARTE_1.pdf', page: 1, classification: 'DOC' },
    procedures: [
      {
        id: 'proc-1',
        order: 1,
        title: 'Procedimiento inicial',
        summary: 'Primeros pasos',
        stepIds: ['s1', 's2', 's3'],
      },
    ],
    steps: [
      {
        id: 's1',
        order: 1,
        procedureId: 'proc-1',
        modality: 'PRACTICO',
        title: 'Tocar ícono Conductor',
        instruction: 'Toca el ícono Conductor.',
        tips: ['Está en el escritorio'],
        businessRuleIds: ['RN-01'],
        source: { document: 'PARTE_1.pdf', page: 2, classification: 'DOC' },
        captures: [
          {
            imageId: 'p1-pg02-escritorio',
            src: '/content/parte1/img/p1-pg02-escritorio.webp',
            alt: 'Escritorio',
            width: 458,
            height: 894,
            annotationsBaked: true,
            source: { document: 'PARTE_1.pdf', page: 2, classification: 'DOC' },
            highlights: [
              { id: 'hl-1', kind: 'pulse-halo', rect: { x: 20, y: 40, w: 20, h: 12 } },
            ],
            hotspots: [
              {
                id: 'hs-conductor',
                rect: { x: 20, y: 40, w: 20, h: 12 },
                ariaLabel: 'Abrir Conductor',
                correct: true,
              },
            ],
          },
        ],
        practiceConfig: {
          prompt: 'Pulsa Conductor',
          targetHotspotId: 'hs-conductor',
          successMessage: '¡Bien!',
          errorMessage: 'Pulsa Conductor',
          allowSkip: true,
        },
      },
      {
        id: 's2',
        order: 2,
        procedureId: 'proc-1',
        modality: 'EXPLICATIVO',
        title: 'Pantalla NO DISPONIBLE',
        instruction: 'Lectura explicativa.',
        tips: [],
        businessRuleIds: ['RN-02'],
        source: { document: 'PARTE_1.pdf', page: 3, classification: 'DOC' },
        captures: [
          {
            imageId: 'p1-pg03-no-disponible',
            src: '/content/parte1/img/p1-pg03-no-disponible.webp',
            alt: 'NO DISPONIBLE',
            width: 464,
            height: 895,
            annotationsBaked: false,
            source: { document: 'PARTE_1.pdf', page: 3, classification: 'DOC' },
            highlights: [],
            hotspots: [],
          },
        ],
      },
      {
        id: 's3',
        order: 3,
        procedureId: 'proc-1',
        modality: 'EXPLICATIVO',
        title: 'Cierre de prueba',
        instruction: 'Último paso.',
        tips: [],
        businessRuleIds: ['RN-03'],
        source: { document: 'PARTE_1.pdf', page: 4, classification: 'DOC' },
        captures: [],
      },
    ],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
    TestBed.inject(ProgressService).reset();
  });

  afterEach(() => {
    TestBed.inject(ProgressService).reset();
  });

  it('blocks direct URL jump to future unvisited steps (DA-09), runs practice hotspot, pauses/resumes and unlocks on completion', async () => {
    const httpTesting = TestBed.inject(HttpTestingController);
    const progress = TestBed.inject(ProgressService);
    const tourEngine = TestBed.inject(TourEngineService);

    // Intento de salto directo a /paso/3 con módulo no iniciado -> DA-09 redirige a /paso/1
    const harness = await RouterTestingHarness.create('/capacitacion/parte1/paso/3');
    httpTesting.expectOne('/content/parte1/module.json').flush(sampleModule);
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    const hostEl = harness.routeNativeElement as HTMLElement;
    expect(tourEngine.currentStepIndex()).toBe(0);
    expect(hostEl.querySelector('.notice-banner')?.textContent).toContain(
      'Primero completa los pasos anteriores'
    );

    // Sin índice de procedimientos ("Ver todos los pasos"), Pausar guía, barra de progreso/reiniciar, badges ni botón ✕
    expect(hostEl.querySelector('app-procedure-index')).toBeNull();
    expect(hostEl.querySelector('.header-actions')).toBeNull();
    expect(hostEl.querySelector('app-tour-progress')).toBeNull();
    expect(hostEl.querySelector('.restart-btn')).toBeNull();
    expect(hostEl.querySelector('.tour-tooltip .close-btn')).toBeNull();
    expect(hostEl.querySelector('.tour-tooltip .modality-pill')).toBeNull();
    expect(hostEl.querySelector('.badge-free')).toBeNull();
    expect(hostEl.querySelector('.badge-seq')).toBeNull();

    // Pausar y reanudar guía mediante tecla Escape sobre el diálogo
    (hostEl.querySelector('.tour-tooltip') as HTMLElement).dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })
    );
    harness.fixture.detectChanges();
    expect(tourEngine.status()).toBe('paused');
    (hostEl.querySelector('.paused-banner .control-btn') as HTMLButtonElement).click();
    harness.fixture.detectChanges();
    expect(tourEngine.status()).toBe('running');

    // Paso 1 (PRACTICO): clic en hotspot desbloquea y registra en ProgressService
    (hostEl.querySelector('[data-hotspot-id="hs-conductor"]') as HTMLButtonElement).click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    expect(tourEngine.isCurrentStepUnlocked()).toBe(true);

    // Avanza paso 1 -> 2 -> 3 -> completar módulo
    tourEngine.next();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    expect(tourEngine.currentStepIndex()).toBe(1);

    tourEngine.next();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    expect(tourEngine.currentStepIndex()).toBe(2);

    tourEngine.next();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    expect(tourEngine.status()).toBe('completed');
    expect(progress.getModuleProgress('parte1').status).toBe('completed');

    // Al completar, la ruta /capacitacion/parte1/paso/3 queda desbloqueada sin aviso DA-09
    await harness.navigateByUrl('/capacitacion/parte1/paso/3');
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    expect(tourEngine.currentStepIndex()).toBe(2);
    expect(hostEl.querySelector('.notice-banner')).toBeNull();
    httpTesting.verify();
  });

  it('persists lastStepIndex for resume after reload, hides progress/restart bar, and shows error card on unpublished/failing modules', async () => {
    const httpTesting = TestBed.inject(HttpTestingController);
    const progress = TestBed.inject(ProgressService);

    // Simula módulo ya en progreso en paso 2 (1-based) antes de abrir ruta /paso/2
    progress.markStepCompleted('parte1', 's1', 2, 3);

    const harness = await RouterTestingHarness.create('/capacitacion/parte1/paso/2');
    httpTesting.expectOne('/content/parte1/module.json').flush(sampleModule);
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    const tourEngine = TestBed.inject(TourEngineService);
    const hostEl = harness.routeNativeElement as HTMLElement;
    expect(tourEngine.currentStepIndex()).toBe(1);
    expect(tourEngine.stepOutcomes()[0]).toBe('completed');
    expect(hostEl.querySelector('app-tour-progress')).toBeNull();
    expect(hostEl.querySelector('.restart-btn')).toBeNull();

    // Navegar a módulo no publicado (HTTP 404) muestra tarjeta de error accesible
    await harness.navigateByUrl('/capacitacion/parte3/paso/1');
    httpTesting.expectOne('/content/parte3/module.json').flush('Not Found', {
      status: 404,
      statusText: 'Not Found',
    });
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();
    expect((harness.routeNativeElement as HTMLElement).querySelector('.state-card--error')).not.toBeNull();
    httpTesting.verify();
  });

  it('enables Next from the start on practical steps, preserves visual highlights/hotspots and advances freely', async () => {
    const httpTesting = TestBed.inject(HttpTestingController);
    const progress = TestBed.inject(ProgressService);
    const tourEngine = TestBed.inject(TourEngineService);

    const harness = await RouterTestingHarness.create('/capacitacion/parte1/paso/1');
    httpTesting.expectOne('/content/parte1/module.json').flush(sampleModule);
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    const hostEl = harness.routeNativeElement as HTMLElement;
    const nextBtn = hostEl.querySelector('.tooltip-actions .btn-primary') as HTMLButtonElement;
    expect(nextBtn).toBeTruthy();
    expect(nextBtn.disabled).toBe(false);
    expect(hostEl.querySelector('[data-hotspot-id="hs-conductor"]')).toBeTruthy();
    expect(hostEl.querySelector('[data-highlight-id="hl-1"]')).toBeTruthy();

    nextBtn.click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    expect(tourEngine.currentStepIndex()).toBe(1);
    expect(progress.getModuleProgress('parte1').completedStepIds).toContain('s1');
    httpTesting.verify();
  });

  it('redirects to home (/) and persists completed module when clicking Finalizar on last step', async () => {
    const httpTesting = TestBed.inject(HttpTestingController);
    const progress = TestBed.inject(ProgressService);
    const router = TestBed.inject(Router);

    const harness = await RouterTestingHarness.create('/capacitacion/parte1/paso/1');
    httpTesting.expectOne('/content/parte1/module.json').flush(sampleModule);
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    const hostEl = harness.routeNativeElement as HTMLElement;
    const nextBtn = () => hostEl.querySelector('.tooltip-actions .btn-primary') as HTMLButtonElement;

    // Paso 1 -> 2 -> 3
    nextBtn().click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    nextBtn().click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    expect(nextBtn().textContent?.trim()).toBe('Finalizar');
    nextBtn().click();
    await harness.fixture.whenStable();

    expect(progress.getModuleProgress('parte1').status).toBe('completed');
    expect(router.url).toBe('/');
    httpTesting.expectOne('/content/modules.json').flush([]);
    httpTesting.verify();
  });

  it('prevents route-effect bounce on rapid consecutive Next clicks and omits step progress strip', async () => {
    const httpTesting = TestBed.inject(HttpTestingController);
    const progress = TestBed.inject(ProgressService);
    const tourEngine = TestBed.inject(TourEngineService);

    const harness = await RouterTestingHarness.create('/capacitacion/parte2/paso/1');
    httpTesting.expectOne('/content/parte2/module.json').flush({
      ...sampleModule,
      id: 'parte2',
    });
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    const hostEl = harness.routeNativeElement as HTMLElement;
    const nextBtn = () => hostEl.querySelector('.tooltip-actions .btn-primary') as HTMLButtonElement;

    // Toques rápidos consecutivos sin esperar al Router entre medio (1 -> 2 -> 3)
    nextBtn().click();
    nextBtn().click();
    await harness.fixture.whenStable();
    harness.fixture.detectChanges();

    expect(tourEngine.currentStepIndex()).toBe(2);
    expect(progress.getModuleProgress('parte2').completedStepIds).toEqual(['s1', 's2']);
    expect(hostEl.querySelector('.step-progress-strip')).toBeNull();
    httpTesting.verify();
  });
});
