import { GeoJsonImportService } from './geojson-import.service';

describe('GeoJsonImportService', () => {
  let service: GeoJsonImportService;

  beforeEach(() => {
    service = new GeoJsonImportService();
  });

  it('imports valid point features and preserves extra properties', () => {
    const rawGeoJson = JSON.stringify({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-70.6483, -33.4569] },
          properties: {
            name: 'Plaza de Armas',
            category: 'landmark',
            district: 'Santiago',
          },
        },
      ],
    });

    const result = service.importFromText(rawGeoJson);

    expect(result.collection.features).toHaveLength(1);
    expect(result.collection.features[0]?.properties['district']).toBe('Santiago');
    expect(result.summary.importedCount).toBe(1);
    expect(result.summary.discardedCount).toBe(0);
  });

  it('discards invalid records and reports the reason counts', () => {
    const rawGeoJson = JSON.stringify({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-70.6483, -33.4569] },
          properties: { name: 'Valid POI', category: 'park' },
        },
        {
          type: 'Feature',
          geometry: { type: 'LineString', coordinates: [] },
          properties: { name: 'Invalid geometry', category: 'route' },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-200, 10] },
          properties: { name: 'Invalid coordinates', category: 'broken' },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-70.6, -33.4] },
          properties: { category: 'missing-name' },
        },
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-70.5, -33.3] },
          properties: { name: 'Missing category' },
        },
        {
          type: 'NotAFeature',
          geometry: { type: 'Point', coordinates: [-70.4, -33.2] },
          properties: { name: 'Wrong type', category: 'invalid' },
        },
      ],
    });

    const result = service.importFromText(rawGeoJson);

    expect(result.collection.features).toHaveLength(1);
    expect(result.summary.importedCount).toBe(1);
    expect(result.summary.discardedCount).toBe(5);
    expect(result.summary.reasons.invalidGeometry).toBe(1);
    expect(result.summary.reasons.invalidCoordinates).toBe(1);
    expect(result.summary.reasons.missingName).toBe(1);
    expect(result.summary.reasons.missingCategory).toBe(1);
    expect(result.summary.reasons.invalidFeatureType).toBe(1);
  });

  it('returns a fatal error summary for invalid JSON', () => {
    const result = service.importFromText('{invalid json');

    expect(result.collection.features).toHaveLength(0);
    expect(result.summary.hadFatalError).toBe(true);
    expect(result.summary.message).toContain('not valid JSON');
  });

  it('returns a fatal error summary for non FeatureCollection payloads', () => {
    const result = service.importFromText(
      JSON.stringify({
        type: 'Feature',
        geometry: { type: 'Point', coordinates: [0, 0] },
        properties: { name: 'Single', category: 'poi' },
      }),
    );

    expect(result.collection.features).toHaveLength(0);
    expect(result.summary.hadFatalError).toBe(true);
    expect(result.summary.message).toContain('FeatureCollection');
  });

  it('caps imported features at 50 and reports the discarded overflow', () => {
    const features = Array.from({ length: 52 }, (_, index) => ({
      type: 'Feature',
      geometry: { type: 'Point', coordinates: [-70.6 + index * 0.001, -33.4] },
      properties: { name: `POI ${index + 1}`, category: 'test' },
    }));

    const result = service.importFromText(
      JSON.stringify({
        type: 'FeatureCollection',
        features,
      }),
    );

    expect(result.collection.features).toHaveLength(50);
    expect(result.summary.importedCount).toBe(50);
    expect(result.summary.discardedCount).toBe(2);
    expect(result.summary.reasons.exceedsLimit).toBe(2);
    expect(result.summary.message).toContain('over 50-point limit');
  });
});
