import { Highlight } from './highlight.model';
import { Hotspot } from './hotspot.model';
import { SourceReference } from './source-reference.model';

export interface PercentageRect {
  readonly x: number;
  readonly y: number;
  readonly w: number;
  readonly h: number;
}

export interface Capture {
  readonly imageId: string;
  readonly src: string;
  readonly alt: string;
  readonly caption?: string;
  readonly width: number;
  readonly height: number;
  readonly annotationsBaked: boolean;
  readonly source: SourceReference;
  readonly highlights: readonly Highlight[];
  readonly hotspots: readonly Hotspot[];
}
