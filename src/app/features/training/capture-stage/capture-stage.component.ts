import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { Capture, SimulatorTheme } from '../../../core/models';
import { PhoneFrameComponent, ScreenCaptureComponent } from '../../../engine';

@Component({
  selector: 'app-capture-stage',
  standalone: true,
  imports: [PhoneFrameComponent, ScreenCaptureComponent],
  templateUrl: './capture-stage.component.html',
  styleUrl: './capture-stage.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CaptureStageComponent {
  private readonly hostRef = inject(ElementRef<HTMLElement>);

  readonly captures = input.required<readonly Capture[]>();
  readonly interactive = input<boolean>(false);
  readonly showHighlights = input<boolean>(true);
  readonly activeHotspotId = input<string | null>(null);
  readonly theme = input<SimulatorTheme>('light');

  readonly hotspotSelected = output<string>();

  readonly activeCaptureIndex = signal<number>(0);
  readonly hasMultipleCaptures = computed(() => this.captures().length > 1);
  readonly isActionResultFlow = computed(() => {
    const caps = this.captures();
    const targetId = this.activeHotspotId();
    return caps.length >= 2 && !!targetId && caps[0].hotspots.some((hs) => hs.id === targetId);
  });
  readonly isModalResult = computed(
    () =>
      this.captures().length === 2 &&
      this.isActionResultFlow() &&
      this.isPortraitCapture(this.captures()[0]) &&
      !this.isPortraitCapture(this.captures()[1])
  );

  constructor() {
    effect(() => {
      const caps = this.captures();
      const targetHotspotId = this.activeHotspotId();
      if (!targetHotspotId || caps.length <= 1) {
        this.activeCaptureIndex.set(0);
        return;
      }
      const targetIdx = caps.findIndex((cap) =>
        cap.hotspots.some((hs) => hs.id === targetHotspotId)
      );
      this.activeCaptureIndex.set(targetIdx >= 0 ? targetIdx : 0);
    });
  }

  isPortraitCapture(capture: Capture): boolean {
    return capture.height >= capture.width;
  }

  selectCapture(index: number): void {
    if (index >= 0 && index < this.captures().length) {
      this.activeCaptureIndex.set(index);
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.selectCapture(0);
    }
  }

  onHotspotClicked(hotspotId: string): void {
    this.hotspotSelected.emit(hotspotId);

    const caps = this.captures();
    if (caps.length > 1 && hotspotId === this.activeHotspotId()) {
      const idx = caps.findIndex((cap) => cap.hotspots.some((hs) => hs.id === hotspotId));
      if (idx >= 0 && idx < caps.length - 1) {
        this.activeCaptureIndex.set(idx + 1);
        if (!this.isModalResult()) {
          const prefersReduced =
            typeof globalThis.matchMedia === 'function' &&
            globalThis.matchMedia('(prefers-reduced-motion: reduce)').matches;
          this.hostRef.nativeElement.scrollIntoView?.({
            behavior: prefersReduced ? 'auto' : 'smooth',
            block: 'start',
            inline: 'nearest',
          });
        }
      }
    }
  }
}
