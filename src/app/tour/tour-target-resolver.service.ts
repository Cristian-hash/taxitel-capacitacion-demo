import { DOCUMENT } from '@angular/common';
import { Injectable, inject } from '@angular/core';
import { TourTarget } from '../core/models';
import { ResolvedTarget, TargetRectPx, ViewportRect } from './tour.types';
import { listenViewportChanges, readEffectiveViewport } from './viewport.utils';

const SAFE_VIEWPORT_MARGIN_PX = 24;

const ZERO_RECT: TargetRectPx = {
  left: 0,
  top: 0,
  width: 0,
  height: 0,
  right: 0,
  bottom: 0,
};

function escapeAttrValue(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }
  return value.replace(/["\\]/g, '\\$&');
}

function getMobileBottomReserve(viewportHeight: number): number {
  const sheetCap =
    viewportHeight <= 460
      ? Math.max(120, Math.floor(viewportHeight * 0.36))
      : Math.max(150, Math.min(Math.floor(viewportHeight * 0.34), 210));
  return sheetCap + 16;
}

function isOutOfViewport(rectPx: TargetRectPx, viewport: ViewportRect): boolean {
  if (viewport.width < 768) {
    return (
      rectPx.top < 52 ||
      rectPx.left < 12 ||
      rectPx.bottom > viewport.height - getMobileBottomReserve(viewport.height) ||
      rectPx.right > viewport.width - 12
    );
  }
  return (
    rectPx.top < SAFE_VIEWPORT_MARGIN_PX ||
    rectPx.left < SAFE_VIEWPORT_MARGIN_PX ||
    rectPx.bottom > viewport.height - 228 ||
    rectPx.right > viewport.width - SAFE_VIEWPORT_MARGIN_PX
  );
}

@Injectable({ providedIn: 'root' })
export class TourTargetResolverService {
  private readonly doc = inject(DOCUMENT);

  getViewport(): ViewportRect {
    return readEffectiveViewport(this.doc);
  }

  resolveTarget(target: TourTarget, viewport: ViewportRect = this.getViewport()): ResolvedTarget {
    if (target.kind === 'stage-center') {
      const cx = Math.round(viewport.width / 2);
      const cy = Math.round(viewport.height / 2);
      return {
        found: true,
        targetKind: 'stage-center',
        element: null,
        rectPx: { left: cx, top: cy, width: 0, height: 0, right: cx, bottom: cy },
        scrollNeeded: false,
      };
    }

    if (target.kind === 'capture-rect') {
      const selector = `[data-capture-id="${escapeAttrValue(target.captureId)}"]`;
      const element = this.doc.querySelector<HTMLElement>(selector);
      if (!element) {
        return {
          found: false,
          targetKind: 'capture-rect',
          element: null,
          rectPx: ZERO_RECT,
          scrollNeeded: false,
        };
      }

      const hostRect = element.getBoundingClientRect();
      const left = hostRect.left + (target.rect.x / 100) * hostRect.width;
      const top = hostRect.top + (target.rect.y / 100) * hostRect.height;
      const width = (target.rect.w / 100) * hostRect.width;
      const height = (target.rect.h / 100) * hostRect.height;
      const rectPx: TargetRectPx = {
        left,
        top,
        width,
        height,
        right: left + width,
        bottom: top + height,
      };

      return {
        found: true,
        targetKind: 'capture-rect',
        element,
        rectPx,
        scrollNeeded: isOutOfViewport(rectPx, viewport),
      };
    }

    const selector = `[data-tour-id="${escapeAttrValue(target.tourId)}"]`;
    const element = this.doc.querySelector<HTMLElement>(selector);
    if (!element) {
      return {
        found: false,
        targetKind: 'dom-selector',
        element: null,
        rectPx: ZERO_RECT,
        scrollNeeded: false,
      };
    }

    const domRect = element.getBoundingClientRect();
    const rectPx: TargetRectPx = {
      left: domRect.left,
      top: domRect.top,
      width: domRect.width,
      height: domRect.height,
      right: domRect.left + domRect.width,
      bottom: domRect.top + domRect.height,
    };

    return {
      found: true,
      targetKind: 'dom-selector',
      element,
      rectPx,
      scrollNeeded: isOutOfViewport(rectPx, viewport),
    };
  }

  ensureVisible(resolved: ResolvedTarget): void {
    if (!resolved.found || !resolved.scrollNeeded || !resolved.element) {
      return;
    }

    const win = this.doc.defaultView;
    const prefersReducedMotion =
      typeof win?.matchMedia === 'function' &&
      win.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const behavior: ScrollBehavior = prefersReducedMotion ? 'auto' : 'smooth';
    const vp = this.getViewport();

    if (resolved.targetKind === 'capture-rect' && typeof win?.scrollBy === 'function') {
      const topMargin = vp.width < 768 ? 52 : 74;
      const bottomMargin = vp.width < 768 ? getMobileBottomReserve(vp.height) : 228;
      const safeBottom = vp.height - bottomMargin;
      if (resolved.rectPx.bottom > safeBottom) {
        win.scrollBy({
          top: Math.ceil(resolved.rectPx.bottom - (safeBottom - 20)),
          behavior,
        });
        return;
      }
      if (resolved.rectPx.top < topMargin) {
        win.scrollBy({
          top: Math.floor(resolved.rectPx.top - topMargin - 16),
          behavior,
        });
        return;
      }
    }

    const isMobileCapture = vp.width < 768 && resolved.targetKind === 'capture-rect';

    resolved.element.scrollIntoView?.({
      behavior,
      block: isMobileCapture ? 'start' : 'center',
      inline: 'nearest',
    });
  }

  observeTarget(target: TourTarget, onUpdate: (resolved: ResolvedTarget) => void): () => void {
    const win = this.doc.defaultView;
    let rafId: number | null = null;
    let disposed = false;
    let resizeObserver: ResizeObserver | null = null;
    let mutationObserver: MutationObserver | null = null;

    const scheduleUpdate = () => {
      if (disposed) {
        return;
      }
      if (typeof win?.requestAnimationFrame === 'function') {
        if (rafId !== null) {
          win.cancelAnimationFrame(rafId);
        }
        rafId = win.requestAnimationFrame(() => {
          rafId = null;
          if (!disposed) {
            onUpdate(this.resolveTarget(target));
          }
        });
      } else {
        onUpdate(this.resolveTarget(target));
      }
    };

    const attachResizeObserver = (el: HTMLElement | null) => {
      resizeObserver?.disconnect();
      resizeObserver = null;
      if (!disposed && el && typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(() => scheduleUpdate());
        resizeObserver.observe(el);
      }
    };

    const initial = this.resolveTarget(target);
    onUpdate(initial);

    if (initial.found && initial.element) {
      attachResizeObserver(initial.element);
    } else if (
      target.kind !== 'stage-center' &&
      typeof MutationObserver !== 'undefined' &&
      this.doc.body
    ) {
      mutationObserver = new MutationObserver(() => {
        if (disposed) {
          return;
        }
        const resolved = this.resolveTarget(target);
        if (resolved.found && resolved.element) {
          mutationObserver?.disconnect();
          mutationObserver = null;
          attachResizeObserver(resolved.element);
          onUpdate(resolved);
        }
      });
      mutationObserver.observe(this.doc.body, { childList: true, subtree: true });
    }

    const disposeViewport = listenViewportChanges(win, scheduleUpdate);
    win?.addEventListener('scroll', scheduleUpdate, { passive: true, capture: true });

    return () => {
      disposed = true;
      if (rafId !== null && typeof win?.cancelAnimationFrame === 'function') {
        win.cancelAnimationFrame(rafId);
      }
      mutationObserver?.disconnect();
      mutationObserver = null;
      resizeObserver?.disconnect();
      resizeObserver = null;
      disposeViewport();
      win?.removeEventListener('scroll', scheduleUpdate, { capture: true });
    };
  }
}
