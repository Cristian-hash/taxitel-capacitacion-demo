import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Hotspot } from '../../core/models';
import { toPercentRectStyles } from '../rect.utils';

@Component({
  selector: 'app-hotspot-layer',
  standalone: true,
  templateUrl: './hotspot-layer.component.html',
  styleUrl: './hotspot-layer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HotspotLayerComponent {
  readonly hotspots = input<readonly Hotspot[]>([]);
  readonly disabled = input<boolean>(false);
  readonly activeHotspotId = input<string | null>(null);

  readonly hotspotClicked = output<string>();

  readonly renderedHotspots = computed(() =>
    this.hotspots().map((hotspot) => ({
      ...hotspot,
      styles: toPercentRectStyles(hotspot.rect),
    }))
  );

  onSelect(hotspotId: string, event?: Event): void {
    event?.stopPropagation();
    if (this.disabled()) {
      return;
    }
    this.hotspotClicked.emit(hotspotId);
  }
}
