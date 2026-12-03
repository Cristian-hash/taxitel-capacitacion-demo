export type PdfDocumentName =
  | 'PARTE_1.pdf'
  | 'Parte_2_ok.pdf'
  | 'PARTE_3_ok.pdf'
  | 'PARTE_4_ok.pdf';

export type KnowledgeClassification = 'DOC' | 'INF' | 'PEN';

export interface DuplicateSourceEntry {
  readonly document: PdfDocumentName;
  readonly page: number;
}

export interface SourceReference {
  readonly document: PdfDocumentName;
  readonly page: number;
  readonly duplicateSources?: readonly DuplicateSourceEntry[];
  readonly classification: KnowledgeClassification;
  readonly evidenceNote?: string;
}
