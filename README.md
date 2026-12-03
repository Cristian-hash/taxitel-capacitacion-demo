# Taxitel — Aplicativo Web de Capacitación para Conductores

Aplicación web SPA diseñada para capacitar a los conductores de **Taxitel** en el uso operativo de la aplicación móvil mediante instrucciones visuales e interactivas y un simulador de práctica sin conexión a servicios reales.

## Descripción

El aplicativo integra dos modos complementarios sobre un motor unificado de recorridos guiados:

- **Modo Capacitación:** recorrido paso a paso sobre las capturas originales de los cuatro manuales PDF (`4` módulos, `19` procedimientos y `41` pasos), con resaltados visuales conscientes de marcas incrustadas y hotspots interactivos.
- **Modo Exploración (Simulador H-E2):** interfaz móvil reconstruida en Angular y SCSS con soporte de Modo Claro y Modo Nocturno, gobernada por una máquina de estados discreta (`31` estados en `5` familias y `70` transiciones), `4` misiones guiadas e indicadores explícitos de comportamientos inferidos o pendientes de validación.

## Tecnologías

- **Frontend:** Angular `~22.3.0` (Zoneless, Standalone Components, Angular Signals, SPA sin SSR)
- **Lenguaje y estilos:** TypeScript `~6.0.0` (`strict: true`), RxJS `~7.8.2`, SCSS nativo sin librerías externas de UI
- **Pruebas unitarias:** Vitest `^5.0.0` mediante `@angular/build:unit-test` y `jsdom`
- **Despliegue estático objetivo:** Cloudflare Workers Static Assets (`wrangler.jsonc`)
- **Pipeline local de recursos PDF (aislado en `tools/pdf-extract/`):** `mupdf` (`^1.28.6`) y `sharp` (`^0.35.5`)

## Requisitos

- **Node.js:** `>= 24.15.0` (probado con `v24.17.0`)
- **npm:** `>= 8.0.0` (probado con `11.13.0`)
- **Git:** `2.x` (probado con `2.55.0`)

## Instalación

Instalar las dependencias de la aplicación Angular en la raíz del proyecto:

```bash
npm install
```

Instalar de forma independiente las dependencias del pipeline local de extracción PDF:

```bash
npm --prefix tools/pdf-extract install
```

## Comandos

| Comando | Propósito |
|---|---|
| `npm start` | Inicia el servidor local de desarrollo de Angular |
| `npm run validate:content` | Valida el catálogo, hashes SHA-256, `61` WebP anonimizadas y guiones `module.json` |
| `npm run validate:public` | Valida el contenido público y las `61` WebP sin depender de `content-source/` (CI) |
| `npm run build` | Compila la aplicación de producción (`<base href="/">`) en `dist/taxitel-capacitacion/browser` |
| `npm run build:gh-pages` | Compila para GitHub Pages (`<base href="/taxitel-capacitacion-demo/">`) con `404.html` y `.nojekyll` |
| `npx ng test --watch=false` | Ejecuta las pruebas unitarias con Vitest en una sola pasada |
| `npm --prefix tools/pdf-extract test` | Verifica la carga aislada de `mupdf` y `sharp` |
| `npx wrangler deploy` | Publica `./dist/taxitel-capacitacion/browser` en Cloudflare Workers (solo tras habilitar Access) |

## Documentación

- **Arquitectura base vigente (`v2.3`):** [docs/ARQUITECTURA_BASE.md](docs/ARQUITECTURA_BASE.md)
- **Seguimiento de ejecución y puertas:** [docs/PROGRESO.md](docs/PROGRESO.md)
- **Guía de despliegue en Cloudflare Workers (`T5.4`):** [docs/DESPLIEGUE_CLOUDFLARE.md](docs/DESPLIEGUE_CLOUDFLARE.md)
- **Guía de despliegue demo en GitHub Pages (`T5.5`):** [DESPLIEGUE_GITHUB_PAGES.md](DESPLIEGUE_GITHUB_PAGES.md)
- **Respaldo histórico de arquitectura (`v1.1`):** [docs/historial/ARQUITECTURA_BASE_v1.1.md](docs/historial/ARQUITECTURA_BASE_v1.1.md)

## Privacidad y seguridad

- **Control de acceso obligatorio antes de publicar (`DA-03`):** cualquier despliegue externo requiere autorización expresa del Responsable Técnico y protección mediante **Cloudflare Access (Zero Trust)** o autenticación equivalente antes de compartir URLs que sirvan las capturas originales no anonimizadas. Las directivas `public/robots.txt` (`Disallow: /`) y `<meta name="robots" content="noindex, nofollow, noarchive">` en `src/index.html` son únicamente medidas anti-indexación complementarias y no sustituyen el control de acceso.
- **Fuentes PDF fuera de Git (`DA-08`):** los manuales PDF originales (`content-source/pdf/*.pdf`) y el directorio de trabajo temporal (`docs/scratch/`) permanecen excluidos del repositorio mediante `.gitignore`.
- **Datos personales en capturas y simulador (`DA-26`):** las capturas originales del Modo Capacitación contienen información real de los manuales; el simulador soporta el indicador `useAnonymizedNamesInSimulator` según la política autorizada por el Responsable Técnico.
- **Aislamiento de licencia `AGPL-3.0-or-later` (`DA-22`):** `mupdf` está restringido exclusivamente a `tools/pdf-extract/` y nunca debe agregarse al `package.json` raíz ni incluirse en el bundle de producción (`dist/`).
