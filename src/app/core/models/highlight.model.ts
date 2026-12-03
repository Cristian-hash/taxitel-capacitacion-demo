import { PercentageRect } from './capture.model';

export type HighlightKind =
  | 'box'
  | 'pulse'
  | 'pulse-halo'
  | 'arrow'
  | 'label'
  | 'badge-only';

export type HighlightColor = 'red' | 'green' | 'amber' | 'blue';

export interface Highlight {
  readonly id: string;
  readonly kind: HighlightKind;
  readonly rect: PercentageRect;
  readonly label?: string;
  readonly badgeNumber?: 1 | 2 | 3;
  readonly color?: HighlightColor;
}
