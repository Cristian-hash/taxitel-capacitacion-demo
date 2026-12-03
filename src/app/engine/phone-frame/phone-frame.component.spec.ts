import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PhoneFrameComponent } from './phone-frame.component';

@Component({
  standalone: true,
  imports: [PhoneFrameComponent],
  template: `
    <app-phone-frame [theme]="theme()" [label]="label" [maxWidthPx]="maxWidthPx">
      <p class="projected-screen">Contenido móvil</p>
    </app-phone-frame>
  `,
})
class TestHostComponent {
  readonly theme = signal<'light' | 'dark'>('light');
  label = 'Simulador Taxitel';
  maxWidthPx: number | null = 380;
}

describe('PhoneFrameComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TestHostComponent],
    });
  });

  it('renders light and dark themes and projects inner content', async () => {
    const fixture = TestBed.createComponent(TestHostComponent);
    await fixture.whenStable();
    fixture.detectChanges();

    const hostEl = fixture.nativeElement as HTMLElement;
    const viewport = hostEl.querySelector('.sim-phone-viewport') as HTMLElement;
    const bezel = hostEl.querySelector('.phone-bezel') as HTMLElement;

    expect(viewport.getAttribute('data-sim-theme')).toBe('light');
    expect(bezel.getAttribute('aria-label')).toBe('Simulador Taxitel');
    expect(bezel.style.maxWidth).toBe('380px');
    expect(hostEl.querySelector('.projected-screen')?.textContent).toContain('Contenido móvil');

    fixture.componentInstance.theme.set('dark');
    await fixture.whenStable();
    fixture.detectChanges();
    expect(viewport.getAttribute('data-sim-theme')).toBe('dark');
  });
});
