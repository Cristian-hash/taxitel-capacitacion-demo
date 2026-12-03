import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { TourOverlayComponent } from './tour-overlay.component';

describe('TourOverlayComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TourOverlayComponent],
    });
  });

  it('renders SVG spotlight cutout and 4 outside shields when allowTargetInteraction is true', () => {
    const fixture = TestBed.createComponent(TourOverlayComponent);
    const spy = vi.fn();
    fixture.componentInstance.outsideClick.subscribe(spy);

    fixture.componentRef.setInput('active', true);
    fixture.componentRef.setInput('allowTargetInteraction', true);
    fixture.componentRef.setInput('viewport', { width: 1000, height: 800 });
    fixture.componentRef.setInput('targetRect', {
      left: 200,
      top: 100,
      width: 120,
      height: 50,
      right: 320,
      bottom: 150,
    });
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    const svg = host.querySelector('.tour-backdrop-svg') as SVGElement;
    const maskRect = host.querySelector('mask rect[fill="black"]') as SVGRectElement;
    const shields = host.querySelectorAll('.outside-shield');

    expect(svg).not.toBeNull();
    expect(maskRect.getAttribute('x')).toBe('194');
    expect(maskRect.getAttribute('y')).toBe('94');
    expect(maskRect.getAttribute('width')).toBe('132');
    expect(maskRect.getAttribute('height')).toBe('62');
    expect(shields.length).toBe(4);

    (shields[0] as HTMLElement).click();
    expect(spy).toHaveBeenCalledTimes(1);
  });

  it('uses full shield when target interaction is disabled', () => {
    const fixture = TestBed.createComponent(TourOverlayComponent);
    fixture.componentRef.setInput('active', true);
    fixture.componentRef.setInput('allowTargetInteraction', false);
    fixture.componentRef.setInput('viewport', { width: 800, height: 600 });
    fixture.detectChanges();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelectorAll('.shield-full').length).toBe(1);
  });

  it('updates shield-right when window resizes so hotspot is never covered', () => {
    const win = window;
    Object.defineProperty(win, 'innerWidth', { configurable: true, writable: true, value: 422 });
    Object.defineProperty(win, 'innerHeight', { configurable: true, writable: true, value: 729 });

    const fixture = TestBed.createComponent(TourOverlayComponent);
    fixture.componentRef.setInput('active', true);
    fixture.componentRef.setInput('allowTargetInteraction', true);
    fixture.componentRef.setInput('targetRect', {
      left: 482,
      top: 45,
      width: 100,
      height: 100,
      right: 582,
      bottom: 145,
    });
    fixture.detectChanges();

    Object.defineProperty(win, 'innerWidth', { configurable: true, writable: true, value: 1024 });
    win.dispatchEvent(new Event('resize'));
    fixture.detectChanges();

    const shieldRight = (fixture.nativeElement as HTMLElement).querySelector(
      '.shield-right'
    ) as HTMLElement;
    expect(shieldRight.style.left).toBe('588px');
  });
});
