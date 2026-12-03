import { Procedure } from './procedure.model';
import { PdfDocumentName, SourceReference } from './source-reference.model';
import { Step } from './step.model';

export type ModuleId = 'parte1' | 'parte2' | 'parte3' | 'parte4';
export type PublicationStatus = 'published' | 'draft';

export interface ModuleIndexEntry {
  readonly id: ModuleId;
  readonly order: 1 | 2 | 3 | 4;
  readonly title: string;
  readonly summary: string;
  readonly icon: string;
  readonly sourceDocument: PdfDocumentName;
  readonly pageRange: readonly [number, number];
  readonly totalProcedures: number;
  readonly totalSteps: number;
  readonly estimatedMinutes: number;
  readonly contentUrl: string;
  readonly relatedTourId: string;
  readonly status: PublicationStatus;
}

export interface TrainingModule {
  readonly id: ModuleId;
  readonly schemaVersion: 2;
  readonly title: string;
  readonly description: string;
  readonly source: SourceReference;
  readonly procedures: readonly Procedure[];
  readonly steps: readonly Step[];
}
