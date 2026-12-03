import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Highlight, HighlightKind } from '../../core/models';
import { toPercentRectStyles } from '../rect.utils';

/**
 * Regla DA-06 (§7.4): cuando las marcas rojas ya vienen incrustadas en la captura,
 * 'box' y 'arrow' pasan a 'pulse-halo' para no duplicar un segundo borde rojo desalineado.
 */
export function resolveEffectiveHighlightKind(
  kind: HighlightKind,
  annotationsBaked: boolean
): HighlightKind {
  if (!annotationsBaked) {
    return kind;
  }
  if (kind === 'box' || kind === 'arrow') {
    return 'pulse-halo';
  }
  return kind;
}

@Component({
  selector: 'app-highlight-overlay',
  standalone: true,
  templateUrl: './highlight-overlay.component.html',
  styleUrl: './highlight-overlay.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HighlightOverlayComponent {
  readonly highlights = input<readonly Highlight[]>([]);
  readonly annotationsBaked = input<boolean>(false);

  readonly renderedHighlights = computed(() => {
    const baked = this.annotationsBaked();
    return this.highlights().map((item) => ({
      ...item,
      effectiveKind: resolveEffectiveHighlightKind(item.kind, baked),
      colorClass: `hl-color--${item.color ?? 'red'}`,
      styles: toPercentRectStyles(item.rect),
    }));
  });
}
