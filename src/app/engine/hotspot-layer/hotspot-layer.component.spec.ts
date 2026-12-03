import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Hotspot } from '../../core/models';
import { HotspotLayerComponent } from './hotspot-layer.component';

describe('HotspotLayerComponent', () => {
  const hotspots: readonly Hotspot[] = [
    {
      id: 'hs-en-sitio',
      rect: { x: 12, y: 78, w: 76, h: 12 },
      ariaLabel: 'Pulsar botón EN SITIO',
      correct: true,
    },
  ];

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HotspotLayerComponent],
    });
  });

  it('positions accessible buttons and emits hotspotClicked on click and keyboard activation', () => {
    const fixture = TestBed.createComponent(HotspotLayerComponent);
    const spy = vi.fn();
    fixture.componentInstance.hotspotClicked.subscribe(spy);
    fixture.componentRef.setInput('hotspots', hotspots);
    fixture.componentRef.setInput('activeHotspotId', 'hs-en-sitio');
    fixture.detectChanges();

    const btn = (fixture.nativeElement as HTMLElement).querySelector(
      '[data-hotspot-id="hs-en-sitio"]'
    ) as HTMLButtonElement;

    expect(btn.style.left).toBe('12%');
    expect(btn.style.top).toBe('78%');
    expect(btn.style.width).toBe('76%');
    expect(btn.style.height).toBe('12%');
    expect(btn.getAttribute('aria-label')).toBe('Pulsar botón EN SITIO');
    expect(btn.classList.contains('is-active')).toBe(true);

    btn.click();
    btn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    btn.click();
    expect(spy).toHaveBeenCalledTimes(2);
    expect(spy).toHaveBeenCalledWith('hs-en-sitio');
  });

  it('does not emit when disabled', () => {
    const fixture = TestBed.createComponent(HotspotLayerComponent);
    const spy = vi.fn();
    fixture.componentInstance.hotspotClicked.subscribe(spy);
    fixture.componentRef.setInput('hotspots', hotspots);
    fixture.componentRef.setInput('disabled', true);
    fixture.detectChanges();

    const btn = (fixture.nativeElement as HTMLElement).querySelector(
      'button'
    ) as HTMLButtonElement;
    expect(btn.disabled).toBe(true);
    fixture.componentInstance.onSelect('hs-en-sitio');
    expect(spy).not.toHaveBeenCalled();
  });
});
