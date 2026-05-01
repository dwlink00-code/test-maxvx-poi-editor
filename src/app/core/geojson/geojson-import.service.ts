import { Injectable } from '@angular/core';

import {
  createEmptyPoiCollection,
  MAX_POI_COUNT,
  type PoiFeature,
  type PoiFeatureCollection,
} from '../../shared/models/poi';

export interface ImportReasonCounts {
  invalidFeatureType: number;
  invalidGeometry: number;
  invalidCoordinates: number;
  missingName: number;
  missingCategory: number;
  exceedsLimit: number;
}

export interface ImportSummary {
  importedCount: number;
  discardedCount: number;
  reasons: ImportReasonCounts;
  message: string;
  hadFatalError: boolean;
}

export interface GeoJsonImportResult {
  collection: PoiFeatureCollection;
  summary: ImportSummary;
}

interface GeoJsonLikeFeature {
  type?: unknown;
  geometry?: {
    type?: unknown;
    coordinates?: unknown;
  } | null;
  properties?: unknown;
}

@Injectable({ providedIn: 'root' })
export class GeoJsonImportService {
  importFromText(rawText: string): GeoJsonImportResult {
    const emptyCollection = createEmptyPoiCollection();

    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText) as unknown;
    } catch {
      return {
        collection: emptyCollection,
        summary: {
          importedCount: 0,
          discardedCount: 0,
          reasons: this.createEmptyReasons(),
          message: 'The selected file is not valid JSON.',
          hadFatalError: true,
        },
      };
    }

    if (!this.isFeatureCollection(parsed)) {
      return {
        collection: emptyCollection,
        summary: {
          importedCount: 0,
          discardedCount: 0,
          reasons: this.createEmptyReasons(),
          message: 'The selected file must be a GeoJSON FeatureCollection.',
          hadFatalError: true,
        },
      };
    }

    const reasons = this.createEmptyReasons();
    const validFeatures: PoiFeature[] = [];

    for (const entry of parsed.features) {
      const validatedFeature = this.validateFeature(entry, reasons);
      if (validatedFeature) {
        if (validFeatures.length < MAX_POI_COUNT) {
          validFeatures.push(validatedFeature);
        } else {
          reasons.exceedsLimit += 1;
        }
      }
    }

    const summary = this.buildSummary(validFeatures.length, parsed.features.length - validFeatures.length, reasons);

    return {
      collection: {
        type: 'FeatureCollection',
        features: validFeatures,
      },
      summary,
    };
  }

  private validateFeature(entry: unknown, reasons: ImportReasonCounts): PoiFeature | null {
    if (!this.isFeature(entry)) {
      reasons.invalidFeatureType += 1;
      return null;
    }

    if (entry.geometry?.type !== 'Point') {
      reasons.invalidGeometry += 1;
      return null;
    }

    const coordinates = entry.geometry.coordinates;
    if (!this.hasValidCoordinates(coordinates)) {
      reasons.invalidCoordinates += 1;
      return null;
    }

    if (!this.isObject(entry.properties)) {
      reasons.missingName += 1;
      reasons.missingCategory += 1;
      return null;
    }

    const { name, category, ...extraProperties } = entry.properties;

    if (typeof name !== 'string' || name.trim().length === 0) {
      reasons.missingName += 1;
      return null;
    }

    if (typeof category !== 'string' || category.trim().length === 0) {
      reasons.missingCategory += 1;
      return null;
    }

    return {
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates,
      },
      properties: {
        ...extraProperties,
        name: name.trim(),
        category: category.trim(),
      },
    };
  }

  private buildSummary(
    importedCount: number,
    discardedCount: number,
    reasons: ImportReasonCounts,
  ): ImportSummary {
    const reasonParts: string[] = [];

    if (reasons.invalidFeatureType > 0) {
      reasonParts.push(`${reasons.invalidFeatureType} invalid feature type`);
    }
    if (reasons.invalidGeometry > 0) {
      reasonParts.push(`${reasons.invalidGeometry} invalid geometry`);
    }
    if (reasons.invalidCoordinates > 0) {
      reasonParts.push(`${reasons.invalidCoordinates} invalid coordinates`);
    }
    if (reasons.missingName > 0) {
      reasonParts.push(`${reasons.missingName} missing name`);
    }
    if (reasons.missingCategory > 0) {
      reasonParts.push(`${reasons.missingCategory} missing category`);
    }
    if (reasons.exceedsLimit > 0) {
      reasonParts.push(`${reasons.exceedsLimit} over ${MAX_POI_COUNT}-point limit`);
    }

    const summaryText =
      discardedCount > 0
        ? `Imported ${importedCount} / Discarded ${discardedCount} (${reasonParts.join(', ')})`
        : `Imported ${importedCount} features with no discarded records.`;

    return {
      importedCount,
      discardedCount,
      reasons,
      message: summaryText,
      hadFatalError: false,
    };
  }

  private createEmptyReasons(): ImportReasonCounts {
    return {
      invalidFeatureType: 0,
      invalidGeometry: 0,
      invalidCoordinates: 0,
      missingName: 0,
      missingCategory: 0,
      exceedsLimit: 0,
    };
  }

  private hasValidCoordinates(coordinates: unknown): coordinates is [number, number] {
    if (!Array.isArray(coordinates) || coordinates.length < 2) {
      return false;
    }

    const [longitude, latitude] = coordinates;
    if (
      typeof longitude !== 'number' ||
      Number.isNaN(longitude) ||
      typeof latitude !== 'number' ||
      Number.isNaN(latitude)
    ) {
      return false;
    }

    return longitude >= -180 && longitude <= 180 && latitude >= -90 && latitude <= 90;
  }

  private isFeatureCollection(value: unknown): value is { type: 'FeatureCollection'; features: unknown[] } {
    return (
      this.isObject(value) &&
      value['type'] === 'FeatureCollection' &&
      Array.isArray(value['features'])
    );
  }

  private isFeature(value: unknown): value is GeoJsonLikeFeature {
    return this.isObject(value) && value['type'] === 'Feature';
  }

  private isObject(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null;
  }
}
