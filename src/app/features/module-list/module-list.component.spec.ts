import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ModuleIndexEntry } from '../../core/models';
import { ProgressService } from '../../core/services/progress.service';
import { ModuleListComponent } from './module-list.component';

describe('ModuleListComponent', () => {
  const mockCatalog: readonly ModuleIndexEntry[] = [
    {
      id: 'parte1',
      order: 1,
      title: 'Uso Básico y Servicio de Calle',
      summary: 'Resumen módulo 1',
      icon: 'street-service',
      sourceDocument: 'PARTE_1.pdf',
      pageRange: [1, 13],
      totalProcedures: 6,
      totalSteps: 12,
      estimatedMinutes: 8,
      contentUrl: '/content/parte1/module.json',
      relatedTourId: 'sim-mission-calle',
      status: 'published',
    },
    {
      id: 'parte4',
      order: 4,
      title: 'Realizar Vales Corporativos',
      summary: 'Resumen módulo 4',
      icon: 'corporate-voucher',
      sourceDocument: 'PARTE_4_ok.pdf',
      pageRange: [1, 6],
      totalProcedures: 3,
      totalSteps: 6,
      estimatedMinutes: 6,
      contentUrl: '/content/parte4/module.json',
      relatedTourId: 'sim-mission-vales',
      status: 'draft',
    },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ModuleListComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    TestBed.inject(ProgressService).reset();
  });

  afterEach(() => {
    TestBed.inject(ProgressService).reset();
  });

  it('renders module cards with progress status and mission links', async () => {
    const progress = TestBed.inject(ProgressService);
    progress.markStepCompleted('parte1', 'p1-s01', 4, 12);

    const fixture = TestBed.createComponent(ModuleListComponent);
    const httpTesting = TestBed.inject(HttpTestingController);
    httpTesting.expectOne('/content/modules.json').flush(mockCatalog);

    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const cards = el.querySelectorAll('.module-card');
    expect(cards).toHaveLength(2);
    expect(cards[0].textContent).toContain('Uso Básico y Servicio de Calle');
    expect(cards[0].textContent).toContain('En curso');
    expect(cards[0].textContent).toContain('Continuar módulo');
    expect(cards[0].querySelector('a.btn-primary')).not.toBeNull();
    expect(cards[1].textContent).toContain('No iniciado');
    expect(cards[1].querySelector('a.btn-primary')).toBeNull();
    expect((cards[1].querySelector('button.btn-primary--disabled') as HTMLButtonElement).disabled).toBe(true);
    expect(el.querySelectorAll('.missions-list li')).toHaveLength(2);
    httpTesting.verify();
  });

  it('links completed modules ("Repasar módulo") back to step 1 instead of lastStepIndex', async () => {
    const progress = TestBed.inject(ProgressService);
    progress.markStepCompleted('parte1', 'p1-s12', 12, 12);
    progress.markModuleCompleted('parte1');

    const fixture = TestBed.createComponent(ModuleListComponent);
    const httpTesting = TestBed.inject(HttpTestingController);
    httpTesting.expectOne('/content/modules.json').flush(mockCatalog);

    await fixture.whenStable();
    fixture.detectChanges();

    const firstCard = fixture.nativeElement.querySelector('.module-card') as HTMLElement;
    const actionLink = firstCard.querySelector('a.btn-primary') as HTMLAnchorElement | null;
    expect(actionLink).not.toBeNull();
    expect(actionLink?.textContent).toContain('Repasar módulo');
    expect(actionLink?.getAttribute('href')).toBe('/capacitacion/parte1/paso/1');
    httpTesting.verify();
  });

  it('renders an alert when loading modules.json fails', async () => {
    const fixture = TestBed.createComponent(ModuleListComponent);
    const httpTesting = TestBed.inject(HttpTestingController);
    httpTesting
      .expectOne('/content/modules.json')
      .flush('Server Error', { status: 500, statusText: 'Server Error' });

    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('[role="alert"]')?.textContent).toContain(
      'No se pudo cargar el catálogo de módulos'
    );
    httpTesting.verify();
  });
});
