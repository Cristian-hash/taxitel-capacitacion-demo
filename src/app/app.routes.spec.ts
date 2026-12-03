import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';

describe('App Routes (lazy loading)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes, withComponentInputBinding()),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
  });

  it('activates HomeComponent at /', async () => {
    const harness = await RouterTestingHarness.create('/');
    expect(harness.routeNativeElement?.textContent).toContain(
      'Aprende a usar la app Taxitel paso a paso'
    );
  });

  it('activates ModuleListComponent at /modulos', async () => {
    const harness = await RouterTestingHarness.create('/modulos');
    expect(harness.routeNativeElement?.textContent).toContain('Módulos de capacitación');
  });

  it('activates training route with bound route parameters at /capacitacion/:moduleId/paso/:stepIndex', async () => {
    const harness = await RouterTestingHarness.create('/capacitacion/parte2/paso/3');
    expect(harness.routeNativeElement?.querySelector('.player-shell')).not.toBeNull();
  });

  it('activates exploration route at /exploracion and redirects unknown routes to /', async () => {
    const harness = await RouterTestingHarness.create('/exploracion');
    expect(harness.routeNativeElement?.textContent).toContain(
      'Modo Exploración — Simulador H-E2'
    );

    await harness.navigateByUrl('/ruta-inexistente');
    expect(harness.routeNativeElement?.textContent).toContain(
      'Aprende a usar la app Taxitel paso a paso'
    );
  });
});
