const EXTERNAL_OR_DATA_URL = /^(?:https?:|data:|blob:|\/\/)/i;

/**
 * Lee el atributo href de la etiqueta <base> del documento (por defecto '/').
 */
export function readDocumentBaseHref(doc: Document | null | undefined): string {
  const raw = doc?.querySelector?.('base')?.getAttribute('href')?.trim();
  return raw && raw.length > 0 ? raw : '/';
}

/**
 * Resuelve rutas de activos internos ('/content/...') respetando el baseHref activo
 * ('/' en desarrollo y Cloudflare; '/taxitel-capacitacion-demo/' en GitHub Pages).
 */
export function resolveAppAssetUrl(assetPath: string, baseHref = '/'): string {
  const trimmedPath = assetPath.trim();
  if (!trimmedPath || EXTERNAL_OR_DATA_URL.test(trimmedPath)) {
    return trimmedPath;
  }

  const cleanPath = trimmedPath.replace(/^\/+/, '');
  const trimmedBase = baseHref.trim();
  if (!trimmedBase || trimmedBase === '/') {
    return `/${cleanPath}`;
  }

  const normalizedBase = trimmedBase.endsWith('/') ? trimmedBase : `${trimmedBase}/`;
  if (normalizedBase.startsWith('/') || EXTERNAL_OR_DATA_URL.test(normalizedBase)) {
    return `${normalizedBase}${cleanPath}`;
  }

  return `/${normalizedBase}${cleanPath}`;
}
