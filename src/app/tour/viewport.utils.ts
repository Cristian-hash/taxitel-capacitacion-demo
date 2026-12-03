import { ViewportRect } from './tour.types';

/**
 * Lee el área visible efectiva priorizando `window.visualViewport`
 * cuando está disponible (incluye reducción por teclado virtual en móviles).
 */
export function readEffectiveViewport(doc: Document): ViewportRect {
  const win = doc.defaultView;
  const vv = win?.visualViewport;
  if (vv && vv.width > 0 && vv.height > 0) {
    return {
      width: Math.round(vv.width),
      height: Math.round(vv.height),
    };
  }
  return {
    width: win?.innerWidth ?? doc.documentElement?.clientWidth ?? 1280,
    height: win?.innerHeight ?? doc.documentElement?.clientHeight ?? 720,
  };
}

/**
 * Suscribe cambios de tamaño del viewport y del teclado virtual (`visualViewport`).
 */
export function listenViewportChanges(
  win: Window | null | undefined,
  onChange: () => void
): () => void {
  if (!win) {
    return () => {};
  }

  win.addEventListener('resize', onChange, { passive: true });
  const vv = win.visualViewport;
  vv?.addEventListener('resize', onChange, { passive: true });
  vv?.addEventListener('scroll', onChange, { passive: true });

  return () => {
    win.removeEventListener('resize', onChange);
    vv?.removeEventListener('resize', onChange);
    vv?.removeEventListener('scroll', onChange);
  };
}
