import { Injectable } from '@angular/core';

import type { PoiFeatureCollection } from '../../shared/models/poi';

@Injectable({ providedIn: 'root' })
export class GeoJsonExportService {
  download(collection: PoiFeatureCollection, filename = 'pois.geojson'): void {
    const formattedContent = JSON.stringify(collection, null, 2);
    const blob = new Blob([formattedContent], { type: 'application/geo+json' });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = objectUrl;
    link.download = filename;
    link.click();

    URL.revokeObjectURL(objectUrl);
  }
}
