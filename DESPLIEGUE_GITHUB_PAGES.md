# Taxitel — Despliegue de Demostración en GitHub Pages (T5.5)

> **Estado actual:** Configurado, compilado y validado localmente bajo el prefijo `/taxitel-capacitacion-demo/`. **Todavía NO publicado** (`git push` y creación de repositorio remoto detenidos hasta autorización).
>
> **Alternativa productiva intacta:** La configuración para Cloudflare Workers Static Assets (`wrangler.jsonc`, `public/_headers`, `npm run build` con `<base href="/">` y guía en [docs/DESPLIEGUE_CLOUDFLARE.md](docs/DESPLIEGUE_CLOUDFLARE.md)) permanece sin cambios y recomendada para producción con **Cloudflare Access (`DA-03`)**.

---

## 1. Objetivo y URL Prevista

- **Alojamiento:** GitHub Pages gratuito (sin tarjeta bancaria).
- **URL prevista:** `https://TU_USUARIO.github.io/taxitel-capacitacion-demo/`
- **Salida compilada para Pages:** `dist/taxitel-capacitacion/browser` (contiene `index.html`, `404.html`, `.nojekyll`, `robots.txt`, bundles JS/CSS, `5` JSON y `61` WebP anonimizadas).

---

## 2. Adaptaciones Implementadas para GitHub Pages

1. **`base-href` dedicado (`angular.json`):**
   - La configuración `"github-pages"` compila con `"baseHref": "/taxitel-capacitacion-demo/"`, manteniendo intacta la configuración `"production"` (`"/"`) usada por Cloudflare y desarrollo local.
2. **Resolución de activos `/content/...` consciente de `<base href>`:**
   - [asset-url.util.ts](src/app/core/utils/asset-url.util.ts) lee `<base href>` en [ContentService](src/app/core/services/content.service.ts) y [ScreenCaptureComponent](src/app/engine/screen-capture/screen-capture.component.ts) para solicitar `/taxitel-capacitacion-demo/content/...` en GitHub Pages y `/content/...` en Cloudflare o `ng serve`.
3. **Compatibilidad de rutas SPA en recargas y acceso directo:**
   - [scripts/prepare-gh-pages.mjs](scripts/prepare-gh-pages.mjs) genera `.nojekyll` y `404.html` en `dist/taxitel-capacitacion/browser/`.
   - Cuando GitHub Pages recibe un acceso directo o recarga (`F5`) sobre una ruta interna como `/taxitel-capacitacion-demo/capacitacion/parte4/paso/1`, `404.html` redirige a `/taxitel-capacitacion-demo/?p=%2Fcapacitacion%2Fparte4%2Fpaso%2F1`.
   - El script de arranque en [src/index.html](src/index.html) restaura la ruta limpia con `history.replaceState` antes de iniciar el Router de Angular (respetando query params y hashes, sin efecto en Cloudflare ni `ng serve`).
4. **Persistencia local:**
   - El progreso del conductor se guarda en el navegador mediante `localStorage` bajo la clave `taxitel.progress.v1`.

---

## 3. Comandos de Validación, Pruebas y Compilación

```bash
# Validar contenido público sin depender de content-source/ ni sharp/mupdf (usado en GitHub Actions)
npm run validate:public

# Validar contenido completo en local contra content-source/ (opcional en máquina local)
npm run validate:content

# Pruebas unitarias e integrales (Vitest)
npx ng test --watch=false

# Compilar específicamente para GitHub Pages (/taxitel-capacitacion-demo/)
npm run build:gh-pages

# Alternativa Cloudflare intacta (<base href="/">)
npm run build
```

---

## 4. Tratamiento de Imágenes y Privacidad del Repositorio Público

### Qué SÍ cambia para GitHub Actions (`public/content/parte1..4/img/`)
- Se retiraron de `.gitignore` las carpetas `public/content/parte1..4/img/` para que las **`61` imágenes `.webp` ya anonimizadas** (`39` anonimizadas + `22` limpias, `0 needs-review`) estén disponibles durante la compilación remota en GitHub Actions (`npm run build:gh-pages`).
- Todos los JSON de `public/content/` y las `61` `.webp` fueron auditados (`0` nombres personales, `0` placas reales, `0` números de teléfono ni razones sociales reales).

### Qué DEBE permanecer EXCLUIDO siempre del repositorio público
- `content-source/` (los 4 PDF originales, las 61 maestras PNG sin anonimizar y `manifest.json`).
- Todos los archivos `*.pdf`.
- `tools/pdf-extract/` (scripts internos, notas de anonimización y `node_modules`).
- Documentación interna y técnica sensible: `docs/ARQUITECTURA_BASE.md`, `docs/ANONIMIZACION_IMAGENES.md`, `docs/PROGRESO.md`, `docs/DESPLIEGUE_CLOUDFLARE.md`, `docs/historial/` y `docs/scratch/`.
- El historial Git anterior al saneamiento (`df1d50d`, que contenía imágenes locales de `docs/scratch/`).

---

## 5. Archivos que Deben Incluirse en el Repositorio Público de Demostración

| Ruta | Propósito |
|---|---|
| `.github/workflows/deploy-gh-pages.yml` | Workflow de GitHub Actions (`build` + `deploy-pages`) |
| `scripts/prepare-gh-pages.mjs` | Generación de `404.html`, `.nojekyll` y verificación de artefacto |
| `scripts/validate-public-content.mjs` | Validador sin dependencias privadas para CI |
| `src/` | Código fuente Angular + pruebas automatizadas (`ng test`) |
| `public/content/modules.json` | Catálogo de los 4 módulos publicados |
| `public/content/parte1..4/module.json` | Guiones de los 19 procedimientos y 41 pasos |
| `public/content/parte1..4/img/*.webp` | Las 61 capturas WebP anonimizadas |
| `public/favicon.ico`, `public/robots.txt`, `public/_headers` | Activos estáticos públicos |
| `angular.json`, `package.json`, `package-lock.json`, `tsconfig*.json` | Configuración de proyecto y compilación reproducible |
| `.gitignore`, `README.md`, `DESPLIEGUE_GITHUB_PAGES.md` | Exclusiones de seguridad y guías |

---

## 6. Pasos Manuales Seguros para Publicar (Cuando Autorices)

> **Importante:** Al publicar una demostración pública en GitHub Pages (`taxitel-capacitacion-demo`), crea una **rama limpia (huérfana)** para que no viaje ni el historial `df1d50d` ni las carpetas `docs/` y `tools/`.

1. **Crear el repositorio en GitHub** con el nombre exacto **`taxitel-capacitacion-demo`** bajo tu cuenta `TU_USUARIO`.
2. **Preparar una rama limpia local sin historial antiguo ni carpetas internas:**
   ```bash
   git checkout --orphan demo-publica
   git rm -rf --cached docs tools wrangler.jsonc 2>/dev/null || true
   git add .github scripts src public angular.json package.json package-lock.json tsconfig.json tsconfig.app.json tsconfig.spec.json .gitignore README.md DESPLIEGUE_GITHUB_PAGES.md
   git status   # Confirmar 0 archivos en docs/, tools/, content-source/ o *.pdf
   git commit -m "chore(demo): publicacion inicial sanitizada para GitHub Pages"
   ```
3. **Conectar remoto y subir la rama limpia como `main`:**
   ```bash
   git remote add origin https://github.com/TU_USUARIO/taxitel-capacitacion-demo.git
   git push -u origin demo-publica:main
   ```
4. **Activar GitHub Pages en el panel de GitHub:**
   - Abre el repositorio → **Settings** → **Pages**.
   - En **Build and deployment → Source**, elige **GitHub Actions**.
5. **Ejecutar o esperar el workflow `Despliegue Demo en GitHub Pages`:**
   - Revisa la pestaña **Actions** hasta que los jobs `build` y `deploy` terminen en verde.
6. **Verificar en navegador:**
   - Abrir `https://TU_USUARIO.github.io/taxitel-capacitacion-demo/`.
   - Probar recarga directa (`F5`) en `/taxitel-capacitacion-demo/capacitacion/parte4/paso/1` y confirmar carga de JSON/WebP sin `404` y conservación de `localStorage`.
