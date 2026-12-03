import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Capture } from '../../../core/models';
import { CaptureStageComponent } from './capture-stage.component';

describe('CaptureStageComponent', () => {
  const portraitCapture: Capture = {
    imageId: 'p1-pg04-no-disp-btn',
    src: '/content/parte1/img/p1-pg04-no-disp-btn.webp',
    alt: 'Pantalla NO DISPONIBLE',
    width: 468,
    height: 896,
    annotationsBaked: true,
    source: { document: 'PARTE_1.pdf', page: 4, classification: 'DOC' },
    highlights: [],
    hotspots: [
      {
        id: 'hs-switch',
        rect: { x: 40, y: 85, w: 20, h: 10 },
        ariaLabel: 'Cambiar estado',
        correct: true,
      },
    ],
  };

  const panoramicCapture: Capture = {
    imageId: 'p2-pg04-distancias',
    src: '/content/parte2/img/p2-pg04-distancias.webp',
    alt: 'Lámina de las dos distancias',
    width: 1451,
    height: 746,
    annotationsBaked: true,
    source: { document: 'Parte_2_ok.pdf', page: 4, classification: 'DOC' },
    highlights: [],
    hotspots: [],
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [CaptureStageComponent],
    });
  });

  it('wraps portrait captures in PhoneFrame, renders panoramic captures directly, and forwards hotspotSelected', () => {
    const fixture = TestBed.createComponent(CaptureStageComponent);
    const spy = vi.fn();
    fixture.componentInstance.hotspotSelected.subscribe(spy);
    fixture.componentRef.setInput('captures', [portraitCapture, panoramicCapture]);
    fixture.componentRef.setInput('interactive', true);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('app-phone-frame').length).toBe(1);
    expect(host.querySelectorAll('.panoramic-frame').length).toBe(1);

    const hotspotBtn = host.querySelector('[data-hotspot-id="hs-switch"]') as HTMLButtonElement;
    hotspotBtn.click();
    expect(spy).toHaveBeenCalledWith('hs-switch');
  });

  it('hides tabs on action->result pairs, switches cleanly on tap, shows modal overlay for dialog pairs, and keeps tabs when hotspot is on capture 2', () => {
    const fixture = TestBed.createComponent(CaptureStageComponent);
    const secondPortrait: Capture = {
      ...portraitCapture,
      imageId: 'p1-pg04-dlg-estado',
      caption: '2. Ventana Cambiar estado',
      hotspots: [],
    };
    const firstWithCaption: Capture = {
      ...portraitCapture,
      caption: '1. Toca Cambiar estado',
    };

    // 1. Flujo acción->resultado (hotspot activo en captura 0): oculta .capture-tabs y abre resultado con ← Volver
    fixture.componentRef.setInput('captures', [firstWithCaption, secondPortrait]);
    fixture.componentRef.setInput('interactive', true);
    fixture.componentRef.setInput('activeHotspotId', 'hs-switch');
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('.capture-tab').length).toBe(0);
    expect(fixture.componentInstance.activeCaptureIndex()).toBe(0);

    const hotspotBtn = host.querySelector('[data-hotspot-id="hs-switch"]') as HTMLButtonElement;
    hotspotBtn.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.activeCaptureIndex()).toBe(1);

    const backBtn = host.querySelector('.result-back-btn') as HTMLButtonElement;
    expect(backBtn).toBeTruthy();
    backBtn.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.activeCaptureIndex()).toBe(0);

    // 2. Flujo modal (captura 0 vertical + captura 1 diálogo horizontal, como Paso 12)
    fixture.componentRef.setInput('captures', [firstWithCaption, panoramicCapture]);
    fixture.componentRef.setInput('activeHotspotId', 'hs-switch');
    fixture.detectChanges();
    expect(host.querySelectorAll('.capture-tab').length).toBe(0);

    (host.querySelector('[data-hotspot-id="hs-switch"]') as HTMLButtonElement).click();
    fixture.detectChanges();
    const slots = Array.from(host.querySelectorAll('.capture-slot'));
    expect(slots[0].classList.contains('is-mobile-hidden')).toBe(false);
    expect(slots[1].classList.contains('is-modal-overlay')).toBe(true);
    (host.querySelector('.result-back-btn') as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(fixture.componentInstance.activeCaptureIndex()).toBe(0);

    // 3. Flujo con múltiples capturas sin hotspot en la primera tampoco renderiza .capture-tabs
    const infoFirst: Capture = { ...portraitCapture, caption: 'Vista 1', hotspots: [] };
    const infoSecond: Capture = { ...portraitCapture, imageId: 'p2-pg05-datos-servicio', caption: 'Negociar y Aceptar' };
    fixture.componentRef.setInput('captures', [infoFirst, infoSecond]);
    fixture.componentRef.setInput('activeHotspotId', 'hs-switch');
    fixture.detectChanges();
    expect(host.querySelectorAll('.capture-tab').length).toBe(0);
    expect(host.querySelector('.capture-tabs')).toBeNull();
  });

  it('shows all captures on mobile for explicativo pairs and reveals captures 2 & 3 together on 3-capture practico steps', () => {
    const fixture = TestBed.createComponent(CaptureStageComponent);
    const explicativoFirst: Capture = { ...portraitCapture, hotspots: [] };
    const explicativoSecond: Capture = {
      ...portraitCapture,
      imageId: 'p3-pg07-claves-zonas',
      hotspots: [],
    };

    // 1. Paso explicativo de 2 capturas (sin hotspot): ninguna lleva .is-mobile-hidden
    fixture.componentRef.setInput('captures', [explicativoFirst, explicativoSecond]);
    fixture.componentRef.setInput('interactive', false);
    fixture.componentRef.setInput('activeHotspotId', null);
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const expSlots = Array.from(host.querySelectorAll('.capture-slot'));
    expect(expSlots.length).toBe(2);
    expect(expSlots.every((slot) => !slot.classList.contains('is-mobile-hidden'))).toBe(true);

    // 2. Paso práctico de 3 capturas (ej. P3·4 Historial): oculta 1 y 2 al inicio, muestra ambas tras tocar hotspot
    const pracSecond: Capture = { ...portraitCapture, imageId: 'p3-pg04-hist-todos', hotspots: [] };
    const pracThird: Capture = { ...portraitCapture, imageId: 'p3-pg04-hist-vales', hotspots: [] };
    fixture.componentRef.setInput('captures', [portraitCapture, pracSecond, pracThird]);
    fixture.componentRef.setInput('interactive', true);
    fixture.componentRef.setInput('activeHotspotId', 'hs-switch');
    fixture.detectChanges();

    const initialSlots = Array.from(host.querySelectorAll('.capture-slot'));
    expect(initialSlots[0].classList.contains('is-mobile-hidden')).toBe(false);
    expect(initialSlots[1].classList.contains('is-mobile-hidden')).toBe(true);
    expect(initialSlots[2].classList.contains('is-mobile-hidden')).toBe(true);

    (host.querySelector('[data-hotspot-id="hs-switch"]') as HTMLButtonElement).click();
    fixture.detectChanges();

    const revealedSlots = Array.from(host.querySelectorAll('.capture-slot'));
    expect(revealedSlots[0].classList.contains('is-mobile-hidden')).toBe(true);
    expect(revealedSlots[1].classList.contains('is-mobile-hidden')).toBe(false);
    expect(revealedSlots[2].classList.contains('is-mobile-hidden')).toBe(false);
    expect(host.querySelector('.result-back-btn')).toBeTruthy();
  });
});
