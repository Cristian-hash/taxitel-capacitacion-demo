import { PercentageRect } from '../core/models';

export interface PercentStyleBox {
  readonly left: string;
  readonly top: string;
  readonly width: string;
  readonly height: string;
}

function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
}

/**
 * Convierte coordenadas porcentuales normalizadas [0, 100] en estilos CSS seguros.
 */
export function toPercentRectStyles(rect: PercentageRect): PercentStyleBox {
  const x = clampPercent(rect.x);
  const y = clampPercent(rect.y);
  const w = Math.min(clampPercent(rect.w), 100 - x);
  const h = Math.min(clampPercent(rect.h), 100 - y);

  return {
    left: `${x}%`,
    top: `${y}%`,
    width: `${w}%`,
    height: `${h}%`,
  };
}
