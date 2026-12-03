import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import modulesJson from '../../../../public/content/modules.json';
import parte1Json from '../../../../public/content/parte1/module.json';
import parte2Json from '../../../../public/content/parte2/module.json';
import parte3Json from '../../../../public/content/parte3/module.json';
import parte4Json from '../../../../public/content/parte4/module.json';
import { routes } from '../../app.routes';
import { ModuleId, ModuleIndexEntry, Step, TrainingModule } from '../../core/models';
import {
  PROGRESS_STORAGE_KEY,
  ProgressService,
} from '../../core/services/progress.service';
import { TourEngineService } from '../../tour';
import { mapTrainingModuleToTourConfig } from './training-player.helpers';

const modulesCatalog = modulesJson as unknown as readonly ModuleIndexEntry[];
const trainingModules: readonly TrainingModule[] = [
  parte1Json as unknown as TrainingModule,
  parte2Json as unknown as TrainingModule,
  parte3Json as unknown as TrainingModule,
  parte4Json as unknown as TrainingModule,
];

const MODULE_BY_ID: Readonly<Record<ModuleId, TrainingModule>> = {
  parte1: trainingModules[0],
  parte2: trainingModules[1],
  parte3: trainingModules[2],
  parte4: trainingModules[3],
};

const EXPECTED_MODULE_COUNTS: Readonly<
  Record<ModuleId, { readonly procedures: number; readonly steps: number; readonly pages: number }>
> = {
  parte1: { procedures: 6, steps: 12, pages: 13 },
  parte2: { procedures: 5, steps: 11, pages: 12 },
  parte3: { procedures: 5, steps: 12, pages: 20 },
  parte4: { procedures: 3, steps: 6, pages: 6 },
};

const FORBIDDEN_PERSONAL_TERMS: readonly string[] = [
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

function collectStepVisibleText(step: Step): string {
  return [
    step.title,
    step.instruction,
    ...(step.tips ?? []),
    step.practiceConfig?.prompt ?? '',
    step.practiceConfig?.successMessage ?? '',
    step.practiceConfig?.errorMessage ?? '',
  ].join(' ');
}

function isRectValid(rect: { x: number; y: number; w: number; h: number }): boolean {
  return (
    rect.x >= 0 &&
    rect.y >= 0 &&
    rect.w > 0 &&
    rect.h > 0 &&
    rect.x + rect.w <= 100 &&
    rect.y + rect.h <= 100
  );
}

describe('Taxitel Training Mode — Integral T5.3 Validation (4 modules, 19 procedures, 41 steps, 51 pages)', () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  afterEach(() => {
    window.localStorage.clear();
  });

  describe('1. Content Integrity, Traceability Matrix and DA-17 Compliance', () => {
    it('publishes all 4 modules in order with exact totals (19 procedures, 41 steps)', () => {
      expect(modulesCatalog).toHaveLength(4);
      expect(modulesCatalog.map((m) => m.id)).toEqual(['parte1', 'parte2', 'parte3', 'parte4']);
      expect(modulesCatalog.map((m) => m.order)).toEqual([1, 2, 3, 4]);

      let totalProcedures = 0;
      let totalSteps = 0;

      for (const entry of modulesCatalog) {
        expect(entry.status).toBe('published');
        const expected = EXPECTED_MODULE_COUNTS[entry.id];
        expect(entry.totalProcedures).toBe(expected.procedures);
        expect(entry.totalSteps).toBe(expected.steps);

        const mod = MODULE_BY_ID[entry.id];
        expect(mod.id).toBe(entry.id);
        expect(mod.procedures).toHaveLength(expected.procedures);
        expect(mod.steps).toHaveLength(expected.steps);

        totalProcedures += mod.procedures.length;
        totalSteps += mod.steps.length;
      }

      expect(totalProcedures).toBe(19);
      expect(totalSteps).toBe(41);
    });

    it('enforces globally unique IDs, sequential ordering, valid rects, image paths and zero personal data leaks', () => {
      const procedureIds = new Set<string>();
      const stepIds = new Set<string>();
      const highlightIds = new Set<string>();
      const hotspotIds = new Set<string>();

      for (const mod of trainingModules) {
        const mappedStepIds = new Set(mod.procedures.flatMap((p) => p.stepIds));
        expect(mappedStepIds.size).toBe(mod.steps.length);

        mod.procedures.forEach((proc, idx) => {
          expect(proc.order).toBe(idx + 1);
          expect(proc.title.trim().length).toBeGreaterThan(0);
          expect(proc.stepIds.length).toBeGreaterThan(0);
          expect(procedureIds.has(proc.id)).toBe(false);
          procedureIds.add(proc.id);

          for (const sid of proc.stepIds) {
            const matched = mod.steps.find((s) => s.id === sid);
            expect(matched).toBeDefined();
            expect(matched?.procedureId).toBe(proc.id);
          }
        });

        mod.steps.forEach((step, idx) => {
          expect(step.order).toBe(idx + 1);
          expect(step.title.trim().length).toBeGreaterThan(0);
          expect(step.instruction.trim().length).toBeGreaterThan(0);
          expect(step.businessRuleIds.length).toBeGreaterThan(0);
          expect(step.source.document.trim().length).toBeGreaterThan(0);
          expect(step.source.page).toBeGreaterThanOrEqual(1);
          expect(mappedStepIds.has(step.id)).toBe(true);
          expect(stepIds.has(step.id)).toBe(false);
          stepIds.add(step.id);

          const visibleUpper = collectStepVisibleText(step).toUpperCase();
          for (const forbidden of FORBIDDEN_PERSONAL_TERMS) {
            expect(visibleUpper).not.toContain(forbidden);
          }

          const stepHotspotIds = new Set<string>();
          expect(step.captures.length).toBeGreaterThan(0);

          for (const cap of step.captures) {
            expect(cap.src).toMatch(/^\/content\/parte[1-4]\/img\/.+\.webp$/);
            expect(cap.width).toBeGreaterThan(0);
            expect(cap.height).toBeGreaterThan(0);
            expect(cap.alt.trim().length).toBeGreaterThan(0);

            for (const hl of cap.highlights) {
              expect(highlightIds.has(hl.id)).toBe(false);
              highlightIds.add(hl.id);
              expect(isRectValid(hl.rect)).toBe(true);
            }

            for (const hs of cap.hotspots) {
              expect(hotspotIds.has(hs.id)).toBe(false);
              hotspotIds.add(hs.id);
              stepHotspotIds.add(hs.id);
              expect(isRectValid(hs.rect)).toBe(true);
              expect(hs.ariaLabel.trim().length).toBeGreaterThan(0);
            }
          }

          if (step.modality === 'PRACTICO') {
            expect(step.practiceConfig).toBeDefined();
            expect(stepHotspotIds.has(step.practiceConfig!.targetHotspotId)).toBe(true);
          }
        });

        const tourConfig = mapTrainingModuleToTourConfig(mod);
        expect(tourConfig.id).toBe(`training-${mod.id}`);
        expect(tourConfig.scope).toBe('training-captures');
        expect(tourConfig.steps).toHaveLength(mod.steps.length);
      }

      expect(procedureIds.size).toBe(19);
      expect(stepIds.size).toBe(41);
    });

    it('covers all 51 source PDF pages and preserves DA-17 cross-references and domain discrepancies', () => {
      const coveredPages: Record<string, Set<number>> = {
        'PARTE_1.pdf': new Set<number>(),
        'Parte_2_ok.pdf': new Set<number>(),
        'PARTE_3_ok.pdf': new Set<number>(),
        'PARTE_4_ok.pdf': new Set<number>(),
      };

      const recordSource = (src?: {
        document: string;
        page: number;
        duplicateSources?: readonly { document: string; page: number }[];
      }) => {
        if (!src) return;
        coveredPages[src.document]?.add(src.page);
        for (const dup of src.duplicateSources ?? []) {
          coveredPages[dup.document]?.add(dup.page);
        }
      };

      for (const mod of trainingModules) {
        recordSource(mod.source);
        for (const step of mod.steps) {
          recordSource(step.source);
          for (const cap of step.captures) {
            recordSource(cap.source);
          }
        }
      }

      expect(coveredPages['PARTE_1.pdf'].size).toBe(13);
      expect(coveredPages['Parte_2_ok.pdf'].size).toBe(12);
      expect(coveredPages['PARTE_3_ok.pdf'].size).toBe(20);
      expect(coveredPages['PARTE_4_ok.pdf'].size).toBe(6);

      const totalPages = Object.values(coveredPages).reduce((acc, s) => acc + s.size, 0);
      expect(totalPages).toBe(51);

      // DA-17: parte3 enlaza P3·14–20 hacia parte4 y parte2 sin duplicar archivos
      const p3DupDocs = new Set(
        (MODULE_BY_ID.parte3.source.duplicateSources ?? []).map((d) => d.document)
      );
      expect(p3DupDocs.has('PARTE_4_ok.pdf')).toBe(true);
      expect(p3DupDocs.has('Parte_2_ok.pdf')).toBe(true);

      // Discrepancia C1 (p3-s06) y tarifa normal 4.5 % / 2 % (p3-s10)
      const p3Step6 = MODULE_BY_ID.parte3.steps.find((s) => s.id === 'p3-s06');
      expect((p3Step6?.tips ?? []).join(' ')).toContain('C1');
      const p3Step10 = MODULE_BY_ID.parte3.steps.find((s) => s.id === 'p3-s10');
      expect((p3Step10?.tips ?? []).join(' ')).toContain('4.5 %');
      expect((p3Step10?.tips ?? []).join(' ')).toContain('2 %');

      // Reglas clave de Nota adicional en Vales Digitales (p4-s05)
      const p4Step5 = MODULE_BY_ID.parte4.steps.find((s) => s.id === 'p4-s05');
      expect((p4Step5?.tips ?? []).join(' ')).toContain('1 sol cada 3 min');
    });
  });

  describe('2. Full Training Engine & TrainingPlayerComponent Walkthrough (All 4 Modules)', () => {
    beforeEach(() => {
      TestBed.configureTestingModule({
        providers: [
          provideRouter(routes, withComponentInputBinding()),
          provideHttpClient(),
          provideHttpClientTesting(),
        ],
      });
      TestBed.inject(ProgressService).reset();
    });

    it('walks through all 41 steps across parte1..parte4 with Back/Next, hotspots, multi-capture rendering, completion redirect and free review', async () => {
      const httpTesting = TestBed.inject(HttpTestingController);
      const progress = TestBed.inject(ProgressService);
      const tourEngine = TestBed.inject(TourEngineService);
      const router = TestBed.inject(Router);

      const harness = await RouterTestingHarness.create('/');
      httpTesting.expectOne('/content/modules.json').flush(modulesCatalog);
      await harness.fixture.whenStable();
      harness.fixture.detectChanges();

      for (const mod of trainingModules) {
        await harness.navigateByUrl(`/capacitacion/${mod.id}/paso/1`);
        httpTesting.expectOne(`/content/${mod.id}/module.json`).flush(mod);
        await harness.fixture.whenStable();
        harness.fixture.detectChanges();

        const hostEl = harness.routeNativeElement as HTMLElement;
        expect(hostEl.querySelector('.module-title')?.textContent?.trim()).toBe(mod.title);
        expect(tourEngine.currentStepIndex()).toBe(0);

        for (let idx = 0; idx < mod.steps.length; idx += 1) {
          const step = mod.steps[idx];
          expect(tourEngine.currentStepIndex()).toBe(idx);
          expect(tourEngine.currentStep()?.id).toBe(step.id);

          // Verifica renderizado de capturas individuales o múltiples del paso activo
          const renderedImgs = hostEl.querySelectorAll('app-capture-stage img');
          expect(renderedImgs.length).toBeGreaterThanOrEqual(1);
          expect(renderedImgs.length).toBe(step.captures.length);

          // En el segundo paso del módulo, verificar retroceso con "Anterior" y re-avance
          if (idx === 1) {
            const prevBtn = hostEl.querySelector(
              '.tooltip-actions .btn-secondary'
            ) as HTMLButtonElement | null;
            expect(prevBtn).not.toBeNull();
            prevBtn!.click();
            await harness.fixture.whenStable();
            harness.fixture.detectChanges();
            expect(tourEngine.currentStepIndex()).toBe(0);

            const nextAfterBack = hostEl.querySelector(
              '.tooltip-actions .btn-primary'
            ) as HTMLButtonElement;
            nextAfterBack.click();
            await harness.fixture.whenStable();
            harness.fixture.detectChanges();
            expect(tourEngine.currentStepIndex()).toBe(1);
          }

          // En pasos PRACTICO, activar hotspot real y confirmar desbloqueo
          if (step.modality === 'PRACTICO' && step.practiceConfig) {
            const hotspotBtn = hostEl.querySelector(
              `[data-hotspot-id="${step.practiceConfig.targetHotspotId}"]`
            ) as HTMLButtonElement | null;
            expect(hotspotBtn).not.toBeNull();
            hotspotBtn!.click();
            await harness.fixture.whenStable();
            harness.fixture.detectChanges();
            expect(tourEngine.isCurrentStepUnlocked()).toBe(true);
          }

          const primaryBtn = hostEl.querySelector(
            '.tooltip-actions .btn-primary'
          ) as HTMLButtonElement | null;
          expect(primaryBtn).not.toBeNull();
          expect(primaryBtn!.disabled).toBe(false);

          const isLast = idx === mod.steps.length - 1;
          if (isLast) {
            expect(primaryBtn!.textContent?.trim()).toBe('Finalizar');
          }

          primaryBtn!.click();
          await harness.fixture.whenStable();
          harness.fixture.detectChanges();

          if (isLast) {
            expect(router.url).toBe('/');
            await harness.fixture.whenStable();
          }
        }

        const modProgress = progress.getModuleProgress(mod.id);
        expect(modProgress.status).toBe('completed');
        expect(modProgress.completedStepIds).toHaveLength(mod.steps.length);
      }

      // Avance global al 100 % tras completar los 4 módulos (41/41 pasos)
      expect(progress.getOverallCompletionPercent(modulesCatalog)).toBe(100);

      // Reingresar a repasar desde paso 1 y navegar libremente al último paso sin bloqueo DA-09
      await harness.navigateByUrl('/capacitacion/parte4/paso/1');
      await harness.fixture.whenStable();
      harness.fixture.detectChanges();
      expect(tourEngine.currentStepIndex()).toBe(0);
      expect((harness.routeNativeElement as HTMLElement).querySelector('.notice-banner')).toBeNull();

      await harness.navigateByUrl('/capacitacion/parte4/paso/6');
      await harness.fixture.whenStable();
      harness.fixture.detectChanges();
      expect(tourEngine.currentStepIndex()).toBe(5);
      expect((harness.routeNativeElement as HTMLElement).querySelector('.notice-banner')).toBeNull();

      httpTesting.verify();
    });
  });

  describe('3. Progress Isolation Across Modules and Safe Reload Recovery', () => {
    it('isolates per-module progress, persists across full TestBed reloads and recovers safely from invalid storage', () => {
      const progress = TestBed.inject(ProgressService);

      progress.markStepCompleted('parte1', 'p1-s01', 2, 12);
      progress.markStepCompleted('parte2', 'p2-s03', 4, 11);
      progress.markStepCompleted('parte3', 'p3-s12', 12, 12);
      progress.markModuleCompleted('parte3');
      progress.markStepCompleted('parte4', 'p4-s02', 3, 6);

      // Ningún módulo sobrescribe los datos de otro
      expect(progress.getModuleProgress('parte1').status).toBe('in-progress');
      expect(progress.getModuleProgress('parte1').lastStepIndex).toBe(2);
      expect(progress.getModuleProgress('parte2').lastStepIndex).toBe(4);
      expect(progress.getModuleProgress('parte3').status).toBe('completed');
      expect(progress.getModuleProgress('parte4').completedStepIds).toEqual(['p4-s02']);

      // Simulación de recarga de navegador conservando taxitel.progress.v1
      TestBed.resetTestingModule();
      const reloaded = TestBed.inject(ProgressService);
      expect(reloaded.getModuleProgress('parte1').lastStepIndex).toBe(2);
      expect(reloaded.getModuleProgress('parte2').completedStepIds).toEqual(['p2-s03']);
      expect(reloaded.getModuleProgress('parte3').status).toBe('completed');
      expect(reloaded.getModuleProgress('parte4').lastStepIndex).toBe(3);

      // Recuperación segura si localStorage contiene datos inválidos o corruptos
      window.localStorage.setItem(PROGRESS_STORAGE_KEY, '{"schemaVersion":1,"modules":null}');
      TestBed.resetTestingModule();
      const recovered = TestBed.inject(ProgressService);
      expect(recovered.getModuleProgress('parte1').status).toBe('not-started');
      expect(recovered.getOverallCompletionPercent(modulesCatalog)).toBe(0);
    });
  });
});
