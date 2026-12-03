import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ModuleIndexEntry } from '../../core/models';
import { ProgressService } from '../../core/services/progress.service';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  const catalog: readonly ModuleIndexEntry[] = [
    {
      id: 'parte1',
      order: 1,
      title: 'Uso Básico y Servicio de Calle',
      summary: 'Módulo 1',
      icon: 'street-service',
      sourceDocument: 'PARTE_1.pdf',
      pageRange: [1, 13],
      totalProcedures: 6,
      totalSteps: 12,
      estimatedMinutes: 8,
      contentUrl: '/content/parte1/module.json',
      relatedTourId: 'sim-mission-calle',
      status: 'draft',
    },
    {
      id: 'parte2',
      order: 2,
      title: 'Viaje por Aplicativo',
      summary: 'Módulo 2',
      icon: 'app-trip',
      sourceDocument: 'Parte_2_ok.pdf',
      pageRange: [1, 12],
      totalProcedures: 5,
      totalSteps: 11,
      estimatedMinutes: 10,
      contentUrl: '/content/parte2/module.json',
      relatedTourId: 'sim-mission-app',
      status: 'draft',
    },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    TestBed.inject(ProgressService).reset();
  });

  afterEach(() => {
    TestBed.inject(ProgressService).reset();
  });

  it('displays coverage metrics and overall progress percentage', async () => {
    const progress = TestBed.inject(ProgressService);
    progress.markModuleCompleted('parte1');

    const fixture = TestBed.createComponent(HomeComponent);
    const httpTesting = TestBed.inject(HttpTestingController);
    httpTesting.expectOne('/content/modules.json').flush(catalog);

    await fixture.whenStable();
    fixture.detectChanges();

    const text = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(text).toContain('Aprende a usar la app Taxitel paso a paso');
    expect(text).toContain('52% completado');
    expect(text).toContain('23');
    httpTesting.verify();
  });

  it('resumes completed modules from step 1 and in-progress modules from lastStepIndex', async () => {
    const progress = TestBed.inject(ProgressService);
    progress.markStepCompleted('parte1', 'p1-s12', 12, 12);
    progress.markModuleCompleted('parte1');
    progress.markStepCompleted('parte2', 'p2-s04', 4, 11);

    const fixture = TestBed.createComponent(HomeComponent);
    const httpTesting = TestBed.inject(HttpTestingController);
    httpTesting.expectOne('/content/modules.json').flush(catalog);

    await fixture.whenStable();
    fixture.detectChanges();

    expect(fixture.componentInstance.resumeStep(catalog[0])).toBe(1);
    expect(fixture.componentInstance.resumeStep(catalog[1])).toBe(4);
    httpTesting.verify();
  });
});
