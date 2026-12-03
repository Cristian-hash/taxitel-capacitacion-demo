import { TooltipPlacement } from '../../core/models';
import { TargetRectPx, ViewportRect } from '../tour.types';

export interface TooltipSize {
  readonly width: number;
  readonly height: number;
}

export type TooltipPlacementMode =
  | 'top'
  | 'bottom'
  | 'left'
  | 'right'
  | 'center'
  | 'bottom-sheet'
  | 'top-sheet';

export interface TooltipPosition {
  readonly left: number;
  readonly top: number;
  readonly placement: TooltipPlacementMode;
  readonly isSheet: boolean;
  readonly maxHeightPx?: number;
}

const VIEWPORT_MARGIN_PX = 12;
const TARGET_GAP_PX = 12;
const MOBILE_BREAKPOINT_PX = 768;
const MIN_TOOLTIP_HEIGHT_PX = 160;

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(max, Math.max(min, value));
}

function fitsViewport(
  left: number,
  top: number,
  size: TooltipSize,
  viewport: ViewportRect
): boolean {
  return (
    left >= VIEWPORT_MARGIN_PX &&
    top >= VIEWPORT_MARGIN_PX &&
    left + size.width <= viewport.width - VIEWPORT_MARGIN_PX &&
    top + size.height <= viewport.height - VIEWPORT_MARGIN_PX
  );
}

function overlapsTarget(
  left: number,
  top: number,
  size: TooltipSize,
  targetRect: TargetRectPx
): boolean {
  const right = left + size.width;
  const bottom = top + size.height;
  return (
    left < targetRect.right + TARGET_GAP_PX - 1 &&
    right > targetRect.left - TARGET_GAP_PX + 1 &&
    top < targetRect.bottom + TARGET_GAP_PX - 1 &&
    bottom > targetRect.top - TARGET_GAP_PX + 1
  );
}

function candidateCoords(
  direction: 'top' | 'bottom' | 'left' | 'right',
  targetRect: TargetRectPx,
  size: TooltipSize
): { readonly left: number; readonly top: number } {
  const centerX = targetRect.left + targetRect.width / 2 - size.width / 2;
  const centerY = targetRect.top + targetRect.height / 2 - size.height / 2;

  switch (direction) {
    case 'bottom':
      return { left: centerX, top: targetRect.bottom + TARGET_GAP_PX };
    case 'top':
      return { left: centerX, top: targetRect.top - size.height - TARGET_GAP_PX };
    case 'right':
      return { left: targetRect.right + TARGET_GAP_PX, top: centerY };
    case 'left':
      return { left: targetRect.left - size.width - TARGET_GAP_PX, top: centerY };
  }
}

/**
 * Calcula una posición determinista para el tooltip dentro del viewport visible,
 * garantizando que no tape el objetivo en móviles ni salga del viewport.
 */
export function computeTooltipPosition(
  targetRect: TargetRectPx,
  tooltipSize: TooltipSize,
  viewport: ViewportRect,
  preferred: TooltipPlacement = 'auto',
  isStageCenter = false
): TooltipPosition {
  const isMobile = viewport.width < MOBILE_BREAKPOINT_PX;
  const availableWidth = Math.max(200, viewport.width - VIEWPORT_MARGIN_PX * 2);
  const effectiveW = isMobile ? availableWidth : Math.min(tooltipSize.width, availableWidth);
  const effectiveH = Math.min(tooltipSize.height, Math.max(120, viewport.height - VIEWPORT_MARGIN_PX * 2));
  const size: TooltipSize = { width: effectiveW, height: effectiveH };

  if (isMobile) {
    const sheetMaxCap =
      viewport.height <= 460
        ? Math.max(120, Math.floor(viewport.height * 0.36))
        : Math.max(150, Math.min(Math.floor(viewport.height * 0.34), 210));
    const sheetH = Math.min(size.height, sheetMaxCap);
    const bottomTop = Math.max(
      VIEWPORT_MARGIN_PX,
      Math.floor(viewport.height - sheetH - VIEWPORT_MARGIN_PX)
    );
    return {
      left: VIEWPORT_MARGIN_PX,
      top: bottomTop,
      placement: 'bottom-sheet',
      isSheet: true,
      maxHeightPx: Math.max(120, Math.floor(viewport.height - bottomTop - VIEWPORT_MARGIN_PX)),
    };
  }

  if (isStageCenter || (targetRect.width === 0 && targetRect.height === 0)) {
    const top = Math.round(
      clamp((viewport.height - size.height) / 2, VIEWPORT_MARGIN_PX, viewport.height - size.height - VIEWPORT_MARGIN_PX)
    );
    const maxHeightPx = Math.max(120, Math.floor(viewport.height - top - VIEWPORT_MARGIN_PX));
    return {
      left: Math.round(
        clamp((viewport.width - size.width) / 2, VIEWPORT_MARGIN_PX, viewport.width - size.width - VIEWPORT_MARGIN_PX)
      ),
      top,
      placement: 'center',
      isSheet: false,
      maxHeightPx,
    };
  }

  const baseOrder: readonly ('bottom' | 'top' | 'right' | 'left')[] = ['bottom', 'top', 'right', 'left'];
  const order =
    preferred === 'auto'
      ? baseOrder
      : [preferred, ...baseOrder.filter((dir) => dir !== preferred)];

  for (const dir of order) {
    const coords = candidateCoords(dir, targetRect, size);
    const left =
      dir === 'bottom' || dir === 'top'
        ? clamp(coords.left, VIEWPORT_MARGIN_PX, viewport.width - size.width - VIEWPORT_MARGIN_PX)
        : coords.left;
    const top =
      dir === 'left' || dir === 'right'
        ? clamp(coords.top, VIEWPORT_MARGIN_PX, viewport.height - size.height - VIEWPORT_MARGIN_PX)
        : coords.top;

    if (fitsViewport(left, top, size, viewport) && !overlapsTarget(left, top, size, targetRect)) {
      const roundedTop = dir === 'bottom' ? Math.ceil(top) : Math.floor(top);
      const safeTop = Math.max(VIEWPORT_MARGIN_PX, roundedTop);
      const remainingViewport = Math.floor(viewport.height - safeTop - VIEWPORT_MARGIN_PX);
      const maxHeightPx =
        dir === 'top'
          ? Math.max(
              120,
              Math.min(remainingViewport, Math.floor(targetRect.top - TARGET_GAP_PX - safeTop))
            )
          : Math.max(120, remainingViewport);
      return {
        left: Math.round(left),
        top: safeTop,
        placement: dir,
        isSheet: false,
        maxHeightPx,
      };
    }
  }

  // Fallback no solapado: elegir el lado con mayor altura disponible (debajo o encima del objetivo)
  const spaceBelow = viewport.height - targetRect.bottom - TARGET_GAP_PX - VIEWPORT_MARGIN_PX;
  const spaceAbove = targetRect.top - TARGET_GAP_PX - VIEWPORT_MARGIN_PX;
  const clampedCenterLeft = Math.round(
    clamp(
      targetRect.left + targetRect.width / 2 - size.width / 2,
      VIEWPORT_MARGIN_PX,
      viewport.width - size.width - VIEWPORT_MARGIN_PX
    )
  );

  if (spaceBelow >= MIN_TOOLTIP_HEIGHT_PX || spaceAbove >= MIN_TOOLTIP_HEIGHT_PX) {
    if (spaceBelow >= spaceAbove) {
      const top = Math.ceil(targetRect.bottom + TARGET_GAP_PX);
      const maxHeightPx = Math.max(120, Math.floor(viewport.height - top - VIEWPORT_MARGIN_PX));
      return {
        left: isMobile ? VIEWPORT_MARGIN_PX : clampedCenterLeft,
        top,
        placement: isMobile ? 'bottom-sheet' : 'bottom',
        isSheet: isMobile,
        maxHeightPx,
      };
    }
    const maxH = Math.max(120, Math.floor(targetRect.top - TARGET_GAP_PX - VIEWPORT_MARGIN_PX));
    const usedH = Math.min(size.height, maxH);
    const top = Math.max(VIEWPORT_MARGIN_PX, Math.floor(targetRect.top - TARGET_GAP_PX - usedH));
    const maxHeightPx = Math.max(
      120,
      Math.min(
        maxH,
        Math.floor(targetRect.top - TARGET_GAP_PX - top),
        Math.floor(viewport.height - top - VIEWPORT_MARGIN_PX)
      )
    );
    return {
      left: isMobile ? VIEWPORT_MARGIN_PX : clampedCenterLeft,
      top,
      placement: isMobile ? 'top-sheet' : 'top',
      isSheet: isMobile,
      maxHeightPx,
    };
  }

  const fallbackDir = order[0];
  const fallback = candidateCoords(fallbackDir, targetRect, size);
  const top = Math.round(
    clamp(fallback.top, VIEWPORT_MARGIN_PX, viewport.height - size.height - VIEWPORT_MARGIN_PX)
  );
  const maxHeightPx = Math.max(120, Math.floor(viewport.height - top - VIEWPORT_MARGIN_PX));
  return {
    left: isMobile
      ? VIEWPORT_MARGIN_PX
      : Math.round(clamp(fallback.left, VIEWPORT_MARGIN_PX, viewport.width - size.width - VIEWPORT_MARGIN_PX)),
    top,
    placement: isMobile ? 'bottom-sheet' : fallbackDir,
    isSheet: isMobile,
    maxHeightPx,
  };
}
