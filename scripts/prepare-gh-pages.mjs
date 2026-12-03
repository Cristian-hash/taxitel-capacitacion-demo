import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const BROWSER_DIR = path.join(PROJECT_ROOT, 'dist', 'taxitel-capacitacion', 'browser');
const BASE_HREF = '/taxitel-capacitacion-demo/';
const BASE_PREFIX = '/taxitel-capacitacion-demo';

function listFilesRecursive(dir) {
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...listFilesRecursive(fullPath));
    } else {
      results.push(fullPath);
    }
  }
  return results;
}

if (!fs.existsSync(BROWSER_DIR)) {
  console.error(`Error: no existe la carpeta de salida ${BROWSER_DIR}.`);
  process.exit(1);
}

const indexPath = path.join(BROWSER_DIR, 'index.html');
if (!fs.existsSync(indexPath)) {
  console.error(`Error: falta ${indexPath}.`);
  process.exit(1);
}

const indexHtml = fs.readFileSync(indexPath, 'utf8');
if (!indexHtml.includes(`<base href="${BASE_HREF}">`)) {
  console.error(`Error: index.html no contiene <base href="${BASE_HREF}">.`);
  process.exit(1);
}

// Evita que Jekyll ignore o procese rutas/archivos estáticos en GitHub Pages.
fs.writeFileSync(path.join(BROWSER_DIR, '.nojekyll'), '', 'utf8');

// Redirección SPA para recargas y acceso directo a rutas Angular en GitHub Pages.
const notFoundHtml = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <meta name="robots" content="noindex, nofollow, noarchive">
  <title>Taxitel — Redirigiendo...</title>
  <script>
    (function () {
      var prefix = '${BASE_PREFIX}';
      var pathname = window.location.pathname || '/';
      var rel = pathname.indexOf(prefix) === 0 ? pathname.slice(prefix.length) : pathname;
      if (!rel || rel.charAt(0) !== '/') {
        rel = '/' + (rel || '');
      }
      var target = prefix + '/?p=' + encodeURIComponent(rel + window.location.search) + window.location.hash;
      window.location.replace(target);
    })();
  </script>
</head>
<body>
  <noscript>Habilita JavaScript para abrir la capacitación de Taxitel.</noscript>
</body>
</html>
`;

fs.writeFileSync(path.join(BROWSER_DIR, '404.html'), notFoundHtml, 'utf8');

const allFiles = listFilesRecursive(BROWSER_DIR);
const jsonCount = allFiles.filter((f) => f.endsWith('.json')).length;
const webpCount = allFiles.filter((f) => f.endsWith('.webp')).length;
const pdfCount = allFiles.filter((f) => f.toLowerCase().endsWith('.pdf')).length;

if (jsonCount !== 5 || webpCount !== 61 || pdfCount !== 0) {
  console.error(
    `Error en artefacto GitHub Pages: json=${jsonCount} (esperado 5), webp=${webpCount} (esperado 61), pdf=${pdfCount} (esperado 0).`
  );
  process.exit(1);
}

console.log(
  `GitHub Pages preparado en ${BROWSER_DIR}: baseHref=${BASE_HREF}, 404.html y .nojekyll creados (${jsonCount} JSON, ${webpCount} WebP, ${pdfCount} PDF).`
);
