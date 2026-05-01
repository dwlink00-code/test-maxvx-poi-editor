import { POI_EDITOR_STORAGE_KEY, PoiStorageService } from './poi-storage.service';

describe('PoiStorageService', () => {
  let service: PoiStorageService;

  beforeEach(() => {
    localStorage.clear();
    service = new PoiStorageService();
  });

  it('saves and loads a serialized point collection', () => {
    const collection = {
      type: 'FeatureCollection' as const,
      features: [
        {
          type: 'Feature' as const,
          geometry: { type: 'Point' as const, coordinates: [-70.6483, -33.4569] },
          properties: { name: 'Plaza de Armas', category: 'landmark' },
        },
      ],
    };

    service.save(collection);

    expect(localStorage.getItem(POI_EDITOR_STORAGE_KEY)).not.toBeNull();
    expect(service.load()).toContain('Plaza de Armas');
  });

  it('clears the saved collection', () => {
    localStorage.setItem(POI_EDITOR_STORAGE_KEY, '{"type":"FeatureCollection","features":[]}');

    service.clear();

    expect(service.load()).toBeNull();
  });
});
