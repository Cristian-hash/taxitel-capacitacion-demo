import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { TourTargetResolverService } from './tour-target-resolver.service';

describe('TourTargetResolverService', () => {
  let service: TourTargetResolverService;
  let doc: Document;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(TourTargetResolverService);
    doc = TestBed.inject(DOCUMENT);
  });

  afterEach(() => {
    doc.body.innerHTML = '';
    vi.restoreAllMocks();
  });

  it('converts capture-rect percentage coordinates into pixels and detects scrollNeeded', () => {
    const el = doc.createElement('div');
    el.setAttribute('data-capture-id', 'p1-pg04-no-disp-btn');
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
      left: 100,
      top: 50,
      width: 400,
      height: 800,
      right: 500,
      bottom: 850,
      x: 100,
      y: 50,
      toJSON: () => ({}),
    });
    doc.body.appendChild(el);

    const resolved = service.resolveTarget(
      {
        kind: 'capture-rect',
        captureId: 'p1-pg04-no-disp-btn',
        rect: { x: 25, y: 50, w: 50, h: 10 },
      },
      { width: 1024, height: 768 }
    );

    expect(resolved.found).toBe(true);
    expect(resolved.rectPx).toEqual({
      left: 200,
      top: 450,
      width: 200,
      height: 80,
      right: 400,
      bottom: 530,
    });
    expect(resolved.scrollNeeded).toBe(false);

    const offscreen = service.resolveTarget(
      {
        kind: 'capture-rect',
        captureId: 'p1-pg04-no-disp-btn',
        rect: { x: 10, y: 95, w: 50, h: 10 },
      },
      { width: 1024, height: 768 }
    );
    expect(offscreen.scrollNeeded).toBe(true);
  });

  it('resolves dom-selector elements and stage-center fallback', () => {
    const btn = doc.createElement('button');
    btn.setAttribute('data-tour-id', 'btn-aceptar');
    vi.spyOn(btn, 'getBoundingClientRect').mockReturnValue({
      left: 40,
      top: 900,
      width: 120,
      height: 44,
      right: 160,
      bottom: 944,
      x: 40,
      y: 900,
      toJSON: () => ({}),
    });
    const scrollMock = vi.fn();
    btn.scrollIntoView = scrollMock;
    doc.body.appendChild(btn);

    const resolvedDom = service.resolveTarget(
      { kind: 'dom-selector', tourId: 'btn-aceptar' },
      { width: 800, height: 600 }
    );
    expect(resolvedDom.found).toBe(true);
    expect(resolvedDom.scrollNeeded).toBe(true);
    expect(resolvedDom.rectPx.width).toBe(120);

    service.ensureVisible(resolvedDom);
    expect(scrollMock).toHaveBeenCalledWith({
      behavior: 'smooth',
      block: 'center',
      inline: 'nearest',
    });

    const missing = service.resolveTarget({ kind: 'dom-selector', tourId: 'missing' });
    expect(missing.found).toBe(false);

    const center = service.resolveTarget({ kind: 'stage-center' }, { width: 1000, height: 700 });
    expect(center.found).toBe(true);
    expect(center.rectPx.left).toBe(500);
    expect(center.rectPx.top).toBe(350);
  });

  it('observes target and cleans up listeners on dispose', () => {
    const el = doc.createElement('div');
    el.setAttribute('data-tour-id', 'observed-target');
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue({
      left: 50,
      top: 50,
      width: 100,
      height: 40,
      right: 150,
      bottom: 90,
      x: 50,
      y: 50,
      toJSON: () => ({}),
    });
    doc.body.appendChild(el);

    const updates: number[] = [];
    const cleanup = service.observeTarget({ kind: 'dom-selector', tourId: 'observed-target' }, (res) => {
      updates.push(res.rectPx.left);
    });

    expect(updates).toEqual([50]);
    cleanup();
  });

  it('detects target appearing asynchronously after render and cleans up MutationObserver', async () => {
    const results: boolean[] = [];
    const cleanup = service.observeTarget({ kind: 'dom-selector', tourId: 'late-btn' }, (res) => {
      results.push(res.found);
    });

    expect(results).toEqual([false]);

    const lateEl = doc.createElement('button');
    lateEl.setAttribute('data-tour-id', 'late-btn');
    vi.spyOn(lateEl, 'getBoundingClientRect').mockReturnValue({
      left: 30,
      top: 40,
      width: 100,
      height: 36,
      right: 130,
      bottom: 76,
      x: 30,
      y: 40,
      toJSON: () => ({}),
    });
    doc.body.appendChild(lateEl);

    await Promise.resolve();
    expect(results).toEqual([false, true]);
    cleanup();
  });

  it('uses scrollIntoView behavior "auto" when prefers-reduced-motion matches', () => {
    const win = doc.defaultView;
    const originalMatchMedia = win?.matchMedia;
    if (win) {
      Object.defineProperty(win, 'matchMedia', {
        configurable: true,
        writable: true,
        value: vi.fn().mockReturnValue({ matches: true }),
      });
    }

    try {
      const el = doc.createElement('button');
      const scrollMock = vi.fn();
      el.scrollIntoView = scrollMock;

      service.ensureVisible({
        found: true,
        targetKind: 'dom-selector',
        element: el,
        rectPx: { left: 10, top: 900, width: 100, height: 40, right: 110, bottom: 940 },
        scrollNeeded: true,
      });

      expect(scrollMock).toHaveBeenCalledWith({
        behavior: 'auto',
        block: 'center',
        inline: 'nearest',
      });
    } finally {
      if (win) {
        Object.defineProperty(win, 'matchMedia', {
          configurable: true,
          writable: true,
          value: originalMatchMedia,
        });
      }
    }
  });

  it('reads visualViewport dimensions when available (virtual keyboard shrink)', () => {
    const win = doc.defaultView as (Window & { visualViewport?: unknown }) | null;
    const originalVV = win?.visualViewport;
    if (win) {
      Object.defineProperty(win, 'visualViewport', {
        configurable: true,
        value: {
          width: 390,
          height: 410,
          addEventListener: vi.fn(),
          removeEventListener: vi.fn(),
        },
      });
    }

    try {
      expect(service.getViewport()).toEqual({ width: 390, height: 410 });
    } finally {
      if (win) {
        Object.defineProperty(win, 'visualViewport', {
          configurable: true,
          value: originalVV,
        });
      }
    }
  });

  it('scrolls window cleanly above the fixed bottom bar for capture-rect targets on desktop and mobile', () => {
    const win = doc.defaultView;
    if (!win) {
      return;
    }
    const originalScrollBy = win.scrollBy;
    const scrollBySpy = vi.fn();
    Object.defineProperty(win, 'scrollBy', {
      configurable: true,
      writable: true,
      value: scrollBySpy,
    });
    vi.spyOn(service, 'getViewport').mockReturnValue({ width: 1280, height: 800 });

    try {
      const el = doc.createElement('div');
      service.ensureVisible({
        found: true,
        targetKind: 'capture-rect',
        element: el,
        rectPx: { left: 409, top: 678, width: 102, height: 100, right: 511, bottom: 778 },
        scrollNeeded: true,
      });

      // safeBottom = 800 - 228 = 572; target = 572 - 20 = 552; delta = 778 - 552 = 226
      expect(scrollBySpy).toHaveBeenCalledWith({ top: 226, behavior: 'smooth' });
    } finally {
      Object.defineProperty(win, 'scrollBy', {
        configurable: true,
        writable: true,
        value: originalScrollBy,
      });
    }
  });
});
