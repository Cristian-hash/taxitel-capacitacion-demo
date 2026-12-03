import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { catchError, of } from 'rxjs';
import { ContentService } from '../../core/services/content.service';
import { ProgressService } from '../../core/services/progress.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ShellComponent {
  private readonly contentService = inject(ContentService);
  private readonly progressService = inject(ProgressService);

  private readonly modules = toSignal(
    this.contentService.getModules().pipe(catchError(() => of([]))),
    { initialValue: [] }
  );

  readonly overallProgress = computed(() =>
    this.progressService.getOverallCompletionPercent(this.modules())
  );
}
