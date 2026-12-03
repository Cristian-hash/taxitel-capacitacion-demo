import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Procedure, Step } from '../../../core/models';
import { isStepAccessible } from '../training-player.helpers';

type IndexStepStatus = 'active' | 'completed' | 'skipped' | 'accessible' | 'locked';

interface IndexedStepItem {
  readonly step: Step;
  readonly zeroBasedIndex: number;
  readonly displayNumber: number;
  readonly status: IndexStepStatus;
  readonly accessible: boolean;
}

interface ProcedureGroupViewModel {
  readonly procedure: Procedure;
  readonly items: readonly IndexedStepItem[];
}

@Component({
  selector: 'app-procedure-index',
  standalone: true,
  templateUrl: './procedure-index.component.html',
  styleUrl: './procedure-index.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProcedureIndexComponent {
  readonly procedures = input.required<readonly Procedure[]>();
  readonly steps = input.required<readonly Step[]>();
  readonly currentStepId = input.required<string>();
  readonly completedStepIds = input.required<ReadonlySet<string>>();
  readonly skippedStepIds = input<ReadonlySet<string>>(new Set<string>());
  readonly maxAllowedStepIndex = input<number>(0);
  readonly moduleCompleted = input<boolean>(false);
  readonly expanded = input<boolean>(true);

  readonly stepSelected = output<number>();

  readonly groups = computed<readonly ProcedureGroupViewModel[]>(() => {
    const stepsList = this.steps();
    const indexById = new Map<string, number>();
    const stepById = new Map<string, Step>();
    stepsList.forEach((step, idx) => {
      indexById.set(step.id, idx);
      stepById.set(step.id, step);
    });

    const activeId = this.currentStepId();
    const completed = this.completedStepIds();
    const skipped = this.skippedStepIds();
    const maxAllowed = this.maxAllowedStepIndex();
    const modCompleted = this.moduleCompleted();

    return this.procedures().map((procedure) => {
      const items: IndexedStepItem[] = [];
      for (const stepId of procedure.stepIds) {
        const step = stepById.get(stepId);
        const zeroIdx = indexById.get(stepId);
        if (!step || zeroIdx === undefined) {
          continue;
        }
        const accessible = isStepAccessible(zeroIdx, maxAllowed, modCompleted);
        let status: IndexStepStatus = 'locked';
        if (step.id === activeId) {
          status = 'active';
        } else if (completed.has(step.id)) {
          status = 'completed';
        } else if (skipped.has(step.id)) {
          status = 'skipped';
        } else if (accessible) {
          status = 'accessible';
        }

        items.push({
          step,
          zeroBasedIndex: zeroIdx,
          displayNumber: zeroIdx + 1,
          status,
          accessible,
        });
      }
      return { procedure, items };
    });
  });

  onSelectStep(item: IndexedStepItem): void {
    if (!item.accessible) {
      return;
    }
    this.stepSelected.emit(item.zeroBasedIndex);
  }
}
