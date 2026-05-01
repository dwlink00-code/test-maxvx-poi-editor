import type { Feature, FeatureCollection, Point } from 'geojson';

export const MAX_POI_COUNT = 50;

export interface PoiProperties {
  name: string;
  category: string;
  [key: string]: unknown;
}

export type PoiFeature = Feature<Point, PoiProperties>;
export type PoiFeatureCollection = FeatureCollection<Point, PoiProperties>;

export function createEmptyPoiCollection(): PoiFeatureCollection {
  return {
    type: 'FeatureCollection',
    features: [],
  };
}
