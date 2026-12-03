export interface Procedure {
  readonly id: string;
  readonly order: number;
  readonly title: string;
  readonly summary: string;
  readonly stepIds: readonly string[];
}
