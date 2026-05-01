import { computed, Injectable, signal } from '@angular/core';
import type { Position } from 'geojson';

import type { ImportSummary } from '../geojson/geojson-import.service';
import {
  createEmptyPoiCollection,
  MAX_POI_COUNT,
  type PoiFeature,
  type PoiFeatureCollection,
} from '../../shared/models/poi';

@Injectable({ providedIn: 'root' })
export class PoiEditorStateService {
  private readonly poiCollectionSignal = signal<PoiFeatureCollection>(createEmptyPoiCollection());
  private readonly importSummarySignal = signal<ImportSummary | null>(null);
  private readonly selectedFeatureIndexSignal = signal<number | null>(null);

  readonly poiCollection = this.poiCollectionSignal.asReadonly();
  readonly importSummary = this.importSummarySignal.asReadonly();
  readonly selectedFeatureIndex = this.selectedFeatureIndexSignal.asReadonly();
  readonly totalPoints = computed(() => this.poiCollection().features.length);
  readonly selectedFeature = computed(() => {
    const selectedIndex = this.selectedFeatureIndex();

    if (selectedIndex === null) {
      return null;
    }

    return this.poiCollection().features[selectedIndex] ?? null;
  });

  setPoiCollection(collection: PoiFeatureCollection): void {
    const normalizedCollection = this.normalizeCollection(collection);
    this.poiCollectionSignal.set(normalizedCollection);

    const selectedIndex = this.selectedFeatureIndex();
    if (selectedIndex !== null && selectedIndex >= normalizedCollection.features.length) {
      this.selectedFeatureIndexSignal.set(normalizedCollection.features.length > 0 ? 0 : null);
    }
  }

  setImportSummary(summary: ImportSummary | null): void {
    this.importSummarySignal.set(summary);
  }

  selectFeature(index: number | null): void {
    if (index === null) {
      this.selectedFeatureIndexSignal.set(null);
      return;
    }

    const features = this.poiCollection().features;
    if (index < 0 || index >= features.length) {
      return;
    }

    this.selectedFeatureIndexSignal.set(index);
  }

  addPoint(coordinates: Position): boolean {
    if (this.poiCollection().features.length >= MAX_POI_COUNT) {
      return false;
    }

    const nextIndex = this.poiCollection().features.length;
    const nextFeature: PoiFeature = {
      id: nextIndex,
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [coordinates[0], coordinates[1]],
      },
      properties: {
        name: `New POI ${nextIndex + 1}`,
        category: 'uncategorized',
      },
    };

    this.poiCollectionSignal.update((currentCollection) =>
      this.normalizeCollection({
        ...currentCollection,
        features: [...currentCollection.features, nextFeature],
      }),
    );

    this.selectedFeatureIndexSignal.set(nextIndex);
    return true;
  }

  updateSelectedFeature(properties: { name: string; category: string }): void {
    const selectedIndex = this.selectedFeatureIndex();
    if (selectedIndex === null) {
      return;
    }

    this.poiCollectionSignal.update((currentCollection) => {
      const nextFeatures = currentCollection.features.map((feature, index) =>
        index === selectedIndex
          ? {
              ...feature,
              properties: {
                ...feature.properties,
                name: properties.name,
                category: properties.category,
              },
            }
          : feature,
      );

      return this.normalizeCollection({
        ...currentCollection,
        features: nextFeatures,
      });
    });
  }

  deleteSelectedFeature(): void {
    const selectedIndex = this.selectedFeatureIndex();
    if (selectedIndex === null) {
      return;
    }

    this.poiCollectionSignal.update((currentCollection) =>
      this.normalizeCollection({
        ...currentCollection,
        features: currentCollection.features.filter((_, index) => index !== selectedIndex),
      }),
    );
    this.selectedFeatureIndexSignal.set(null);
  }

  private normalizeCollection(collection: PoiFeatureCollection): PoiFeatureCollection {
    return {
      ...collection,
      features: collection.features.map((feature, index) => ({
        ...feature,
        id: index,
      })),
    };
  }
}
