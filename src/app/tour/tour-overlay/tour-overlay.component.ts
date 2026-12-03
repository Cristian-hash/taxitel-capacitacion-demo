import { DOCUMENT } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { TargetRectPx, ViewportRect } from '../tour.types';
import { listenViewportChanges, readEffectiveViewport } from '../viewport.utils';

interface CutoutBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly right: number;
  readonly bottom: number;
}

const SPOTLIGHT_PADDING_PX = 6;
let nextMaskSequence = 0;

@Component({
  selector: 'app-tour-overlay',
  standalone: true,
  templateUrl: './tour-overlay.component.html',
  styleUrl: './tour-overlay.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TourOverlayComponent {
  private readonly doc = inject(DOCUMENT);
  private readonly destroyRef = inject(DestroyRef);

  readonly maskId = `tx-tour-spotlight-${++nextMaskSequence}`;

  readonly active = input<boolean>(false);
  readonly targetRect = input<TargetRectPx | null>(null);
  readonly allowTargetInteraction = input<boolean>(false);
  readonly viewport = input<ViewportRect | null>(null);

  readonly outsideClick = output<void>();

  private readonly windowViewport = signal<ViewportRect>(this.readWindowViewport());

  readonly effectiveViewport = computed<ViewportRect>(
    () => this.viewport() ?? this.windowViewport()
  );

  readonly cutout = computed<CutoutBox | null>(() => {
    const rect = this.targetRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) {
      return null;
    }

    const vp = this.effectiveViewport();
    const x = Math.max(0, rect.left - SPOTLIGHT_PADDING_PX);
    const y = Math.max(0, rect.top - SPOTLIGHT_PADDING_PX);
    const right = Math.min(vp.width, rect.right + SPOTLIGHT_PADDING_PX);
    const bottom = Math.min(vp.height, rect.bottom + SPOTLIGHT_PADDING_PX);

    return {
      x,
      y,
      width: Math.max(0, right - x),
      height: Math.max(0, bottom - y),
      right,
      bottom,
    };
  });

  constructor() {
    const disposeViewport = listenViewportChanges(this.doc.defaultView, () =>
      this.windowViewport.set(readEffectiveViewport(this.doc))
    );
    this.destroyRef.onDestroy(disposeViewport);
  }

  private readWindowViewport(): ViewportRect {
    return readEffectiveViewport(this.doc);
  }

  onOutsideShieldClick(): void {
    this.outsideClick.emit();
  }
}
