import { PercentageRect } from './capture.model';

export interface Hotspot {
  readonly id: string;
  readonly rect: PercentageRect;
  readonly ariaLabel: string;
  readonly correct: boolean;
  readonly feedbackOnSelect?: string;
}
