import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { TourStep } from '../../core/models';
import { TargetRectPx, TourFeedback, ViewportRect } from '../tour.types';
import { listenViewportChanges, readEffectiveViewport } from '../viewport.utils';
import { TooltipSize, computeTooltipPosition } from './tooltip-position';

const DEFAULT_CENTER_RECT: TargetRectPx = {
  left: 0,
  top: 0,
  width: 0,
  height: 0,
  right: 0,
  bottom: 0,
};

function isEditableTarget(target: EventTarget | null): boolean {
  const el = target as { tagName?: string; isContentEditable?: boolean } | null;
  if (!el) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName?.toUpperCase() ?? '';
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
}

function isInteractiveControl(target: EventTarget | null): boolean {
  const el = target as {
    tagName?: string;
    isContentEditable?: boolean;
    getAttribute?: (name: string) => string | null;
  } | null;
  if (!el) return false;
  if (isEditableTarget(target)) return true;
  const tag = el.tagName?.toUpperCase() ?? '';
  if (tag === 'BUTTON' || tag === 'A') return true;
  return el.getAttribute?.('role') === 'button';
}

@Component({
  selector: 'app-tour-tooltip',
  standalone: true,
  templateUrl: './tour-tooltip.component.html',
  styleUrl: './tour-tooltip.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(keydown)': 'onKeydown($event)',
  },
})
export class TourTooltipComponent {
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  readonly dialogEl = viewChild<ElementRef<HTMLElement>>('dialogEl');
  readonly contentEl = viewChild<ElementRef<HTMLElement>>('contentEl');

  readonly step = input.required<TourStep>();
  readonly stepIndex = input<number>(0);
  readonly totalSteps = input<number>(1);
  readonly targetRect = input<TargetRectPx | null>(null);
  readonly canGoPrev = input<boolean>(false);
  readonly canGoNext = input<boolean>(true);
  readonly canSkip = input<boolean>(false);
  readonly feedback = input<TourFeedback | null>(null);
  readonly viewport = input<ViewportRect | null>(null);
  readonly tooltipSize = input<TooltipSize>({ width: 340, height: 260 });
  readonly showSource = input<boolean>(true);
  readonly dockBottom = input<boolean>(false);

  private readonly measuredSize = signal<TooltipSize | null>(null);
  private readonly windowViewport = signal<ViewportRect>(this.readWindowViewport());

  readonly prevClicked = output<void>();
  readonly nextClicked = output<void>();
  readonly skipClicked = output<void>();
  readonly closeClicked = output<void>();

  readonly effectiveViewport = computed<ViewportRect>(
    () => this.viewport() ?? this.windowViewport()
  );

  readonly isMobileViewport = computed(() => this.effectiveViewport().width < 768);

  readonly effectiveTooltipSize = computed<TooltipSize>(
    () => this.measuredSize() ?? this.tooltipSize()
  );

  readonly isDockedBottom = computed(() => this.dockBottom() || this.position().isSheet);

  readonly maxHeightPx = computed(() => {
    const vpHeight = this.effectiveViewport().height;
    if (this.isDockedBottom()) {
      if (this.isMobileViewport()) {
        return vpHeight <= 460
          ? Math.max(120, Math.floor(vpHeight * 0.36))
          : Math.max(150, Math.min(Math.floor(vpHeight * 0.34), 210));
      }
      return Math.max(140, Math.min(Math.floor(vpHeight * 0.28), 212));
    }
    const pos = this.position();
    const viewportCap = Math.max(120, Math.floor(vpHeight - 24));
    const remainingBelowTop = Math.max(120, Math.floor(vpHeight - pos.top - 12));
    const placementCap = pos.maxHeightPx;
    const bounded = placementCap !== undefined ? Math.min(viewportCap, placementCap) : viewportCap;
    return Math.min(bounded, remainingBelowTop);
  });

  readonly isLastStep = computed(() => this.stepIndex() >= this.totalSteps() - 1);

  readonly position = computed(() => {
    const vp = this.effectiveViewport();
    const rect = this.targetRect() ?? DEFAULT_CENTER_RECT;
    const isStageCenter = this.step().target.kind === 'stage-center' || this.targetRect() === null;
    return computeTooltipPosition(
      rect,
      this.effectiveTooltipSize(),
      vp,
      this.step().preferredPlacement,
      isStageCenter
    );
  });

  constructor() {
    const win = this.doc.defaultView;
    const disposeViewport = listenViewportChanges(win, () =>
      this.windowViewport.set(readEffectiveViewport(this.doc))
    );
    this.destroyRef.onDestroy(disposeViewport);

    effect((onCleanup) => {
      this.step().id;
      const dialog = this.dialogEl()?.nativeElement;
      if (!dialog) {
        return;
      }

      let disposed = false;
      queueMicrotask(() => {
        if (disposed) return;
        dialog.focus({ preventScroll: true });
      });

      onCleanup(() => {
        disposed = true;
      });
    });

    effect((onCleanup) => {
      this.step().id;
      const fb = this.feedback();
      this.effectiveViewport();
      const dialog = this.dialogEl()?.nativeElement;
      if (!dialog) {
        return;
      }

      let disposed = false;
      const measureDialog = () => {
        if (disposed) return;
        const rect = dialog.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          const content = this.contentEl()?.nativeElement;
          const overflowH = content
            ? Math.max(0, content.scrollHeight - content.clientHeight)
            : 0;
          const nextW = Math.round(rect.width);
          const nextH = Math.round(rect.height + overflowH);
          const prev = this.measuredSize();
          if (!prev || prev.width !== nextW || prev.height !== nextH) {
            this.measuredSize.set({ width: nextW, height: nextH });
          }
        }
      };

      const resizeObserver =
        typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => measureDialog()) : null;
      resizeObserver?.observe(dialog);

      queueMicrotask(() => {
        if (disposed) return;
        measureDialog();
        const content = this.contentEl()?.nativeElement;
        if (fb && content && content.scrollHeight > content.clientHeight) {
          const prefersReducedMotion =
            this.doc.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
          if (typeof content.scrollTo === 'function') {
            content.scrollTo({
              top: content.scrollHeight,
              behavior: prefersReducedMotion ? 'auto' : 'smooth',
            });
          } else {
            content.scrollTop = content.scrollHeight;
          }
        }
      });

      onCleanup(() => {
        disposed = true;
        resizeObserver?.disconnect();
      });
    });
  }

  onKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.closeClicked.emit();
      return;
    }

    if (event.key === 'Enter') {
      if (
        this.step().modality === 'EXPLICATIVO' &&
        this.canGoNext() &&
        !isInteractiveControl(event.target)
      ) {
        event.preventDefault();
        this.nextClicked.emit();
      }
      return;
    }

    if (isEditableTarget(event.target)) {
      return;
    }

    if (event.key === 'ArrowRight' && this.canGoNext()) {
      event.preventDefault();
      this.nextClicked.emit();
    } else if (event.key === 'ArrowLeft' && this.canGoPrev()) {
      event.preventDefault();
      this.prevClicked.emit();
    }
  }

  private readWindowViewport(): ViewportRect {
    return readEffectiveViewport(this.doc);
  }
}
