import { PoiEditorStateService } from './poi-editor-state.service';

describe('PoiEditorStateService', () => {
  let service: PoiEditorStateService;

  beforeEach(() => {
    service = new PoiEditorStateService();
  });

  it('normalizes imported features and preserves their selection-safe ids', () => {
    service.setPoiCollection({
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          geometry: { type: 'Point', coordinates: [-70.6483, -33.4569] },
          properties: { name: 'Plaza de Armas', category: 'landmark' },
        },
      ],
    });

    expect(service.poiCollection().features[0]?.id).toBe(0);
    expect(service.totalPoints()).toBe(1);
  });

  it('adds, selects, updates, and deletes points', () => {
    service.addPoint([-70.6483, -33.4569]);
    service.addPoint([-70.615, -33.44]);
    service.selectFeature(0);

    expect(service.totalPoints()).toBe(2);
    expect(service.selectedFeatureIndex()).toBe(0);
    expect(service.selectedFeature()?.properties.name).toBe('New POI 1');

    service.updateSelectedFeature({
      name: 'Custom point',
      category: 'park',
    });

    expect(service.selectedFeature()?.properties.name).toBe('Custom point');
    expect(service.selectedFeature()?.properties.category).toBe('park');

    service.deleteSelectedFeature();

    expect(service.totalPoints()).toBe(1);
    expect(service.selectedFeature()).toBeNull();
    expect(service.selectedFeatureIndex()).toBeNull();
  });

  it('does not add more than 50 points', () => {
    for (let index = 0; index < 50; index += 1) {
      expect(service.addPoint([-70.6483 + index * 0.001, -33.4569])).toBe(true);
    }

    expect(service.totalPoints()).toBe(50);
    expect(service.addPoint([-70.5, -33.4])).toBe(false);
    expect(service.totalPoints()).toBe(50);
  });
});
