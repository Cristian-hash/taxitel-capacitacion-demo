import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const PUBLIC_CONTENT = path.join(PROJECT_ROOT, 'public', 'content');

const EXPECTED_DOCS = new Set([
  'PARTE_1.pdf',
  'Parte_2_ok.pdf',
  'PARTE_3_ok.pdf',
  'PARTE_4_ok.pdf',
]);
const EXPECTED_MODULE_IDS = ['parte1', 'parte2', 'parte3', 'parte4'];
const RN_PATTERN = /^RN-(0[1-9]|[1-5][0-9]|60)$/;
const FORBIDDEN_TERMS = [
  'CRHISTIAN',
  'PEPITO',
  'MIGUEL',
  'GRAU',
  'ALFONSO',
  'UGARTE',
  'JORGEE',
  'YUCRAA',
  '1DD-EDD',
  'ZIEGLER',
  'PACORI',
  'KOMATSU',
  'MITSUI',
];

const errors = [];

function checkRect(rect, label) {
  if (!rect || typeof rect !== 'object') {
    errors.push(`${label}: rect faltante.`);
    return;
  }
  const { x, y, w, h } = rect;
  if ([x, y, w, h].some((v) => typeof v !== 'number' || !Number.isFinite(v))) {
    errors.push(`${label}: coordenadas no numéricas.`);
    return;
  }
  if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > 100.0001 || y + h > 100.0001) {
    errors.push(`${label}: rect fuera de rango [0, 100] (${x},${y},${w},${h}).`);
  }
}

const modulesPath = path.join(PUBLIC_CONTENT, 'modules.json');
if (!fs.existsSync(modulesPath)) {
  errors.push('Falta public/content/modules.json.');
}

const modulesIndex = fs.existsSync(modulesPath)
  ? JSON.parse(fs.readFileSync(modulesPath, 'utf8'))
  : [];

if (!Array.isArray(modulesIndex) || modulesIndex.length !== 4) {
  errors.push('modules.json debe contener exactamente 4 módulos.');
}

let totalProcs = 0;
let totalSteps = 0;
const pageCoverage = {
  'PARTE_1.pdf': new Set(),
  'Parte_2_ok.pdf': new Set(),
  'PARTE_3_ok.pdf': new Set(),
  'PARTE_4_ok.pdf': new Set(),
};

const procIds = new Set();
const stepIds = new Set();
const hlIds = new Set();
const hsIds = new Set();

function trackSource(src) {
  if (!src) return;
  if (pageCoverage[src.document]) pageCoverage[src.document].add(src.page);
  for (const dup of src.duplicateSources ?? []) {
    if (pageCoverage[dup.document]) pageCoverage[dup.document].add(dup.page);
  }
}

for (let i = 0; i < modulesIndex.length; i += 1) {
  const entry = modulesIndex[i];
  if (entry.id !== EXPECTED_MODULE_IDS[i] || entry.order !== i + 1) {
    errors.push(`Orden o ID inválido en modules.json[${i}]: ${entry.id}`);
  }
  if (entry.status !== 'published') {
    errors.push(`El módulo ${entry.id} no está en estado published.`);
  }
  if (!EXPECTED_DOCS.has(entry.sourceDocument)) {
    errors.push(`sourceDocument inválido en ${entry.id}: ${entry.sourceDocument}`);
  }

  const modFile = path.join(PROJECT_ROOT, 'public', entry.contentUrl.replace(/^\/+/, ''));
  if (!fs.existsSync(modFile)) {
    errors.push(`Falta archivo de módulo ${modFile}.`);
    continue;
  }

  const rawText = fs.readFileSync(modFile, 'utf8');
  const mod = JSON.parse(rawText);
  trackSource(mod.source);

  totalProcs += mod.procedures.length;
  totalSteps += mod.steps.length;

  if (mod.procedures.length !== entry.totalProcedures || mod.steps.length !== entry.totalSteps) {
    errors.push(`Conteo inconsistente entre catálogo y module.json para ${entry.id}.`);
  }

  for (let pi = 0; pi < mod.procedures.length; pi += 1) {
    const p = mod.procedures[pi];
    if (p.order !== pi + 1) errors.push(`${p.id}: order esperado ${pi + 1}.`);
    if (procIds.has(p.id)) errors.push(`procedure.id duplicado: ${p.id}`);
    procIds.add(p.id);
  }

  for (let si = 0; si < mod.steps.length; si += 1) {
    const s = mod.steps[si];
    if (s.order !== si + 1) errors.push(`${s.id}: order esperado ${si + 1}.`);
    if (stepIds.has(s.id)) errors.push(`step.id duplicado: ${s.id}`);
    stepIds.add(s.id);
    trackSource(s.source);

    const visibleUpper = [
      s.title,
      s.instruction,
      ...(s.tips ?? []),
      s.practiceConfig?.prompt ?? '',
      s.practiceConfig?.successMessage ?? '',
      s.practiceConfig?.errorMessage ?? '',
    ]
      .join(' ')
      .toUpperCase();

    for (const term of FORBIDDEN_TERMS) {
      if (visibleUpper.includes(term)) {
        errors.push(`Término sensible (${term}) encontrado en texto visible de ${s.id}.`);
      }
    }

    for (const rn of s.businessRuleIds ?? []) {
      if (!RN_PATTERN.test(rn)) errors.push(`Regla fuera de rango en ${s.id}: ${rn}`);
    }

    const stepHotspotIds = new Set();
    for (const cap of s.captures ?? []) {
      trackSource(cap.source);
      const diskPath = path.join(PROJECT_ROOT, 'public', cap.src.replace(/^\/+/, ''));
      if (!fs.existsSync(diskPath)) {
        errors.push(`Imagen WebP faltante en disco: ${cap.src}`);
      }
      for (const hl of cap.highlights ?? []) {
        if (hlIds.has(hl.id)) errors.push(`highlight.id duplicado: ${hl.id}`);
        hlIds.add(hl.id);
        checkRect(hl.rect, hl.id);
      }
      for (const hs of cap.hotspots ?? []) {
        if (hsIds.has(hs.id)) errors.push(`hotspot.id duplicado: ${hs.id}`);
        hsIds.add(hs.id);
        stepHotspotIds.add(hs.id);
        checkRect(hs.rect, hs.id);
      }
    }

    if (s.modality === 'PRACTICO' && !stepHotspotIds.has(s.practiceConfig?.targetHotspotId)) {
      errors.push(`targetHotspotId inexistente en paso práctico ${s.id}.`);
    }
  }
}

let webpOnDisk = 0;
for (const modId of EXPECTED_MODULE_IDS) {
  const imgDir = path.join(PUBLIC_CONTENT, modId, 'img');
  if (fs.existsSync(imgDir)) {
    webpOnDisk += fs.readdirSync(imgDir).filter((f) => f.endsWith('.webp')).length;
  }
}

const totalPages = Object.values(pageCoverage).reduce((sum, set) => sum + set.size, 0);

if (totalProcs !== 19) errors.push(`Total procedimientos=${totalProcs} (esperado 19).`);
if (totalSteps !== 41) errors.push(`Total pasos=${totalSteps} (esperado 41).`);
if (webpOnDisk !== 61) errors.push(`WebP en public/content=${webpOnDisk} (esperado 61).`);
if (totalPages !== 51) errors.push(`Páginas cubiertas=${totalPages} (esperado 51).`);

if (errors.length > 0) {
  console.error(`validate-public FALLÓ (${errors.length} errores):`);
  for (const err of errors) console.error(`- ${err}`);
  process.exit(1);
}

console.log(
  `validate-public OK: ${modulesIndex.length} módulos | ${totalProcs} procedimientos | ${totalSteps} pasos | ${webpOnDisk} WebP | ${totalPages} páginas cubiertas.`
);
