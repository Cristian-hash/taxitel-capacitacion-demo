import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-exploration-placeholder',
  standalone: true,
  imports: [RouterLink],
  template: `
    <section class="placeholder-card">
      <h1>Modo Exploración — Simulador H-E2</h1>
      <p>
        Aquí podrás practicar viajes, vales y consultas sin riesgo ni conexión
        real. Se habilitará en las próximas fases.
      </p>
      <a class="back-btn" routerLink="/modulos">← Volver a los módulos</a>
    </section>
  `,
  styles: `
    .placeholder-card {
      background: var(--tx-bg-surface);
      border: 1px solid var(--tx-border);
      border-radius: var(--tx-radius-md);
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      gap: 0.85rem;
    }
    h1 {
      margin: 0;
      font-size: clamp(1.25rem, 4vw, 1.65rem);
    }
    p {
      margin: 0;
      color: var(--tx-text-secondary);
    }
    .back-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      min-height: 48px;
      padding: 0.7rem 1rem;
      border-radius: var(--tx-radius-sm);
      border: 1px solid var(--tx-border-strong);
      background: var(--tx-bg-subtle);
      color: var(--tx-brand-blue-strong);
      font-weight: 700;
      text-decoration: none;
      align-self: flex-start;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExplorationPlaceholderComponent {}
