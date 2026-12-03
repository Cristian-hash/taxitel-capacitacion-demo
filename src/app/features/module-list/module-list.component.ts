import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of, tap } from 'rxjs';
import { ModuleIndexEntry, ModuleProgressStatus } from '../../core/models';
import { ContentService } from '../../core/services/content.service';
import { ProgressService } from '../../core/services/progress.service';

interface ModuleCardViewModel {
  readonly entry: ModuleIndexEntry;
  readonly status: ModuleProgressStatus;
  readonly statusLabel: string;
  readonly completionPercent: number;
  readonly resumeStepIndex: number;
  readonly actionLabel: string;
}

const STATUS_LABELS: Readonly<Record<ModuleProgressStatus, string>> = {
  'not-started': 'No iniciado',
  'in-progress': 'En curso',
  completed: 'Completado',
};

@Component({
  selector: 'app-module-list',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './module-list.component.html',
  styleUrl: './module-list.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ModuleListComponent {
  private readonly contentService = inject(ContentService);
  private readonly progressService = inject(ProgressService);

  readonly loading = signal(true);
  readonly loadError = signal(false);

  private readonly modules = toSignal(
    this.contentService.getModules().pipe(
      tap(() => this.loading.set(false)),
      catchError(() => {
        this.loadError.set(true);
        this.loading.set(false);
        return of([] as readonly ModuleIndexEntry[]);
      })
    ),
    { initialValue: [] as readonly ModuleIndexEntry[] }
  );

  readonly moduleCards = computed<readonly ModuleCardViewModel[]>(() =>
    this.modules().map((entry) => {
      const record = this.progressService.getModuleProgress(entry.id);
      const completionPercent = this.progressService.getModuleCompletionPercent(
        entry.id,
        entry.totalSteps
      );
      const resumeStepIndex =
        record.status === 'completed'
          ? 1
          : record.lastStepIndex > 0
            ? Math.min(record.lastStepIndex, entry.totalSteps)
            : 1;
      const actionLabel =
        record.status === 'completed'
          ? 'Repasar módulo'
          : record.status === 'in-progress'
            ? 'Continuar módulo'
            : 'Comenzar módulo';

      return {
        entry,
        status: record.status,
        statusLabel: STATUS_LABELS[record.status],
        completionPercent,
        resumeStepIndex,
        actionLabel,
      };
    })
  );

  readonly hasModules = computed(() => !this.loading() && this.modules().length > 0);
}
