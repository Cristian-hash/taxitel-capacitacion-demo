import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import {
  ModuleIndexEntry,
  SimulationSeedData,
  TourConfig,
  TrainingModule,
} from '../models';
import { ContentService } from './content.service';

describe('ContentService', () => {
  let service: ContentService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ContentService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('loads and caches getModules() without issuing duplicate HTTP calls', () => {
    const mockModules: readonly ModuleIndexEntry[] = [
      {
        id: 'parte1',
        order: 1,
        title: 'Uso Básico y Servicio de Calle',
        summary: 'Resumen',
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
    ];

    let firstResult: readonly ModuleIndexEntry[] | undefined;
    let secondResult: readonly ModuleIndexEntry[] | undefined;

    service.getModules().subscribe((data) => (firstResult = data));
    const req = httpTesting.expectOne('/content/modules.json');
    expect(req.request.method).toBe('GET');
    req.flush(mockModules);

    service.getModules().subscribe((data) => (secondResult = data));
    httpTesting.expectNone('/content/modules.json');

    expect(firstResult).toEqual(mockModules);
    expect(secondResult).toEqual(mockModules);
  });

  it('caches getModule(id) independently per ModuleId', () => {
    const mockModule1: TrainingModule = {
      id: 'parte1',
      schemaVersion: 2,
      title: 'Módulo 1',
      description: 'Descripción 1',
      source: { document: 'PARTE_1.pdf', page: 1, classification: 'DOC' },
      procedures: [],
      steps: [],
    };
    const mockModule2: TrainingModule = {
      id: 'parte2',
      schemaVersion: 2,
      title: 'Módulo 2',
      description: 'Descripción 2',
      source: { document: 'Parte_2_ok.pdf', page: 1, classification: 'DOC' },
      procedures: [],
      steps: [],
    };

    let m1A: TrainingModule | undefined;
    let m1B: TrainingModule | undefined;
    let m2: TrainingModule | undefined;

    service.getModule('parte1').subscribe((data) => (m1A = data));
    httpTesting.expectOne('/content/parte1/module.json').flush(mockModule1);

    service.getModule('parte1').subscribe((data) => (m1B = data));
    httpTesting.expectNone('/content/parte1/module.json');

    service.getModule('parte2').subscribe((data) => (m2 = data));
    httpTesting.expectOne('/content/parte2/module.json').flush(mockModule2);

    expect(m1A?.id).toBe('parte1');
    expect(m1B?.id).toBe('parte1');
    expect(m2?.id).toBe('parte2');
  });

  it('loads and caches getSimulatorTours() and getSimulationSeedData()', () => {
    const mockTours: readonly TourConfig[] = [
      {
        id: 'sim-mission-calle',
        title: 'Misión 1',
        description: 'Servicio de calle',
        scope: 'simulator-live',
        initialSimulatorScenarioId: 'idle',
        steps: [],
      },
    ];
    const mockSeed: SimulationSeedData = {
      schemaVersion: 1,
      useAnonymizedNamesInSimulator: false,
    };

    let tours: readonly TourConfig[] | undefined;
    let seed: SimulationSeedData | undefined;

    service.getSimulatorTours().subscribe((data) => (tours = data));
    httpTesting.expectOne('/content/tours/simulator-tours.json').flush(mockTours);
    service.getSimulatorTours().subscribe();
    httpTesting.expectNone('/content/tours/simulator-tours.json');

    service.getSimulationSeedData().subscribe((data) => (seed = data));
    httpTesting.expectOne('/content/simulation/seed-data.json').flush(mockSeed);
    service.getSimulationSeedData().subscribe();
    httpTesting.expectNone('/content/simulation/seed-data.json');

    expect(tours).toHaveLength(1);
    expect(seed?.useAnonymizedNamesInSimulator).toBe(false);
  });

  it('propagates HTTP 404 errors and allows retrying without stale failed cache', () => {
    let capturedStatus = 0;

    service.getModule('parte4').subscribe({
      error: (err: { status: number }) => {
        capturedStatus = err.status;
      },
    });

    const failedReq = httpTesting.expectOne('/content/parte4/module.json');
    failedReq.flush('Not Found', { status: 404, statusText: 'Not Found' });
    expect(capturedStatus).toBe(404);

    let retriedModule: TrainingModule | undefined;
    service.getModule('parte4').subscribe((data) => (retriedModule = data));
    const retryReq = httpTesting.expectOne('/content/parte4/module.json');
    retryReq.flush({
      id: 'parte4',
      schemaVersion: 2,
      title: 'Módulo 4',
      description: 'Vales',
      source: { document: 'PARTE_4_ok.pdf', page: 1, classification: 'DOC' },
      procedures: [],
      steps: [],
    });

    expect(retriedModule?.id).toBe('parte4');
  });

  it('clears all cached requests when clearCache() is called', () => {
    service.getModules().subscribe();
    httpTesting.expectOne('/content/modules.json').flush([]);

    service.clearCache();

    service.getModules().subscribe();
    httpTesting.expectOne('/content/modules.json').flush([]);
  });
});
