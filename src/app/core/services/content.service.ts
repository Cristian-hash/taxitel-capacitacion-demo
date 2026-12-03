import { DOCUMENT } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, shareReplay, throwError } from 'rxjs';
import {
  ModuleId,
  ModuleIndexEntry,
  SimulationSeedData,
  TourConfig,
  TrainingModule,
} from '../models';
import { readDocumentBaseHref, resolveAppAssetUrl } from '../utils/asset-url.util';

@Injectable({ providedIn: 'root' })
export class ContentService {
  private readonly doc = inject(DOCUMENT);
  private readonly http = inject(HttpClient);
  private readonly baseHref = readDocumentBaseHref(this.doc);

  private modulesCache$: Observable<readonly ModuleIndexEntry[]> | null = null;
  private readonly moduleCache = new Map<ModuleId, Observable<TrainingModule>>();
  private simulatorToursCache$: Observable<readonly TourConfig[]> | null = null;
  private simulationSeedCache$: Observable<SimulationSeedData> | null = null;

  getModules(): Observable<readonly ModuleIndexEntry[]> {
    if (!this.modulesCache$) {
      this.modulesCache$ = this.http
        .get<readonly ModuleIndexEntry[]>(resolveAppAssetUrl('/content/modules.json', this.baseHref))
        .pipe(
          catchError((err: unknown) => {
            this.modulesCache$ = null;
            return throwError(() => err);
          }),
          shareReplay(1)
        );
    }
    return this.modulesCache$;
  }

  getModule(id: ModuleId): Observable<TrainingModule> {
    const cached = this.moduleCache.get(id);
    if (cached) {
      return cached;
    }

    const request$ = this.http
      .get<TrainingModule>(resolveAppAssetUrl(`/content/${id}/module.json`, this.baseHref))
      .pipe(
        catchError((err: unknown) => {
          this.moduleCache.delete(id);
          return throwError(() => err);
        }),
        shareReplay(1)
      );

    this.moduleCache.set(id, request$);
    return request$;
  }

  getSimulatorTours(): Observable<readonly TourConfig[]> {
    if (!this.simulatorToursCache$) {
      this.simulatorToursCache$ = this.http
        .get<readonly TourConfig[]>(
          resolveAppAssetUrl('/content/tours/simulator-tours.json', this.baseHref)
        )
        .pipe(
          catchError((err: unknown) => {
            this.simulatorToursCache$ = null;
            return throwError(() => err);
          }),
          shareReplay(1)
        );
    }
    return this.simulatorToursCache$;
  }

  getSimulationSeedData(): Observable<SimulationSeedData> {
    if (!this.simulationSeedCache$) {
      this.simulationSeedCache$ = this.http
        .get<SimulationSeedData>(
          resolveAppAssetUrl('/content/simulation/seed-data.json', this.baseHref)
        )
        .pipe(
          catchError((err: unknown) => {
            this.simulationSeedCache$ = null;
            return throwError(() => err);
          }),
          shareReplay(1)
        );
    }
    return this.simulationSeedCache$;
  }

  clearCache(): void {
    this.modulesCache$ = null;
    this.moduleCache.clear();
    this.simulatorToursCache$ = null;
    this.simulationSeedCache$ = null;
  }
}
