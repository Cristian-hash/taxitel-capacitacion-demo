import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ModuleIndexEntry } from '../../core/models';
import { ProgressService } from '../../core/services/progress.service';
import { ShellComponent } from './shell.component';

describe('ShellComponent', () => {
  const mockModules: readonly ModuleIndexEntry[] = [
    {
      id: 'parte1',
      order: 1,
      title: 'Módulo 1',
      summary: 'Uso básico',
      icon: 'street-service',
      sourceDocument: 'PARTE_1.pdf',
      pageRange: [1, 13],
      totalProcedures: 6,
      totalSteps: 10,
      estimatedMinutes: 8,
      contentUrl: '/content/parte1/module.json',
      relatedTourId: 'sim-mission-calle',
      status: 'draft',
    },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [ShellComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    TestBed.inject(ProgressService).reset();
  });

  afterEach(() => {
    TestBed.inject(ProgressService).reset();
  });

  it('renders navigation links and computes global progress from services', async () => {
    const progress = TestBed.inject(ProgressService);
    progress.markStepCompleted('parte1', 'p1-s01', 1, 10);

    const fixture = TestBed.createComponent(ShellComponent);
    const httpTesting = TestBed.inject(HttpTestingController);
    httpTesting.expectOne('/content/modules.json').flush(mockModules);

    await fixture.whenStable();
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    const links = Array.from(el.querySelectorAll('.shell-nav a')).map((a) =>
      a.textContent?.trim()
    );
    expect(links).toEqual(['Inicio', 'Módulos']);
    expect(el.querySelector('.shell-progress__value')?.textContent?.trim()).toBe('10%');
    httpTesting.verify();
  });
});
