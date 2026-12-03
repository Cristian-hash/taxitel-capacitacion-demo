import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink } from '@angular/router';
import { catchError, of } from 'rxjs';
import { ModuleIndexEntry } from '../../core/models';
import { ContentService } from '../../core/services/content.service';
import { ProgressService } from '../../core/services/progress.service';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  private readonly contentService = inject(ContentService);
  private readonly progressService = inject(ProgressService);

  readonly loadError = signal(false);

  readonly modules = toSignal(
    this.contentService.getModules().pipe(
      catchError(() => {
        this.loadError.set(true);
        return of([] as readonly ModuleIndexEntry[]);
      })
    ),
    { initialValue: [] as readonly ModuleIndexEntry[] }
  );

  readonly totalProcedures = computed(() =>
    this.modules().reduce((sum, item) => sum + item.totalProcedures, 0)
  );

  readonly totalSteps = computed(() =>
    this.modules().reduce((sum, item) => sum + item.totalSteps, 0)
  );

  readonly overallPercent = computed(() =>
    this.progressService.getOverallCompletionPercent(this.modules())
  );

  readonly publishedModules = computed(() =>
    this.modules().filter((item) => item.status === 'published')
  );

  readonly primaryActionLabel = computed(() =>
    this.overallPercent() > 0 ? 'Continuar capacitación' : 'Empezar capacitación'
  );

  modulePercent(entry: ModuleIndexEntry): number {
    return this.progressService.getModuleCompletionPercent(entry.id, entry.totalSteps);
  }

  moduleStatusBadge(entry: ModuleIndexEntry): string {
    const record = this.progressService.getModuleProgress(entry.id);
    if (record.status === 'completed') {
      return '✓ Completado';
    }
    const percent = this.modulePercent(entry);
    if (record.status === 'in-progress' || percent > 0) {
      return `En curso · ${percent}%`;
    }
    return 'Por empezar';
  }

  resumeStep(entry: ModuleIndexEntry): number {
    const record = this.progressService.getModuleProgress(entry.id);
    if (record.status === 'completed') {
      return 1;
    }
    return record.lastStepIndex > 0 ? Math.min(record.lastStepIndex, entry.totalSteps) : 1;
  }
}
