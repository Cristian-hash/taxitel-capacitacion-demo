import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-training-placeholder',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="placeholder-card">
      <h1>Modo Capacitación — Módulo {{ moduleId() }} (Paso {{ stepIndex() }})</h1>
      <p>
        El reproductor paso a paso sobre capturas originales se implementará en las
        Fases 3 y 4.
      </p>
      <a routerLink="/modulos">← Volver al catálogo de módulos</a>
    </section>
  `,
  styles: `
    .placeholder-card {
      background: var(--tx-bg-surface);
      border: 1px solid var(--tx-border);
      border-radius: var(--tx-radius-md);
      padding: 1.5rem;
    }
    a {
      color: var(--tx-brand-blue-strong);
      font-weight: 700;
      text-decoration: none;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TrainingPlaceholderComponent {
  readonly moduleId = input('');
  readonly stepIndex = input('1');
}
