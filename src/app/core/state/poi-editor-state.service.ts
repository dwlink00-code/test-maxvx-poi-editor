import { computed, Injectable, signal } from '@angular/core';

import type { ImportSummary } from '../geojson/geojson-import.service';
import { createEmptyPoiCollection, type PoiFeatureCollection } from '../../shared/models/poi';

@Injectable({ providedIn: 'root' })
export class PoiEditorStateService {
  private readonly poiCollectionSignal = signal<PoiFeatureCollection>(createEmptyPoiCollection());
  private readonly importSummarySignal = signal<ImportSummary | null>(null);

  readonly poiCollection = this.poiCollectionSignal.asReadonly();
  readonly importSummary = this.importSummarySignal.asReadonly();
  readonly totalPoints = computed(() => this.poiCollection().features.length);

  setPoiCollection(collection: PoiFeatureCollection): void {
    this.poiCollectionSignal.set(collection);
  }

  setImportSummary(summary: ImportSummary | null): void {
    this.importSummarySignal.set(summary);
  }
}
