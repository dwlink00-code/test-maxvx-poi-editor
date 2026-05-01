import { Injectable } from '@angular/core';

import type { PoiFeatureCollection } from '../../shared/models/poi';

export const POI_EDITOR_STORAGE_KEY = 'poi_editor_state';

@Injectable({ providedIn: 'root' })
export class PoiStorageService {
  save(collection: PoiFeatureCollection): void {
    localStorage.setItem(POI_EDITOR_STORAGE_KEY, JSON.stringify(collection));
  }

  load(): string | null {
    return localStorage.getItem(POI_EDITOR_STORAGE_KEY);
  }

  clear(): void {
    localStorage.removeItem(POI_EDITOR_STORAGE_KEY);
  }
}
