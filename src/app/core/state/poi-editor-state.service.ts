import { computed, Injectable, signal } from '@angular/core';

import { createEmptyPoiCollection, type PoiFeatureCollection } from '../../shared/models/poi';

@Injectable({ providedIn: 'root' })
export class PoiEditorStateService {
  private readonly poiCollectionSignal = signal<PoiFeatureCollection>(createEmptyPoiCollection());

  readonly poiCollection = this.poiCollectionSignal.asReadonly();
  readonly totalPoints = computed(() => this.poiCollection().features.length);
}
