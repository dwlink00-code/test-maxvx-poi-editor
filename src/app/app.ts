import { Component, computed, inject } from '@angular/core';
import { DecimalPipe } from '@angular/common';

import { GeoJsonImportService } from './core/geojson/geojson-import.service';
import { PoiEditorStateService } from './core/state/poi-editor-state.service';
import { MapViewComponent } from './features/poi-editor/components/map-view/map-view.component';

@Component({
  selector: 'app-root',
  imports: [DecimalPipe, MapViewComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly geoJsonImportService = inject(GeoJsonImportService);
  private readonly poiEditorState = inject(PoiEditorStateService);

  protected readonly title = 'MapVX POI Editor';
  protected readonly importSummary = this.poiEditorState.importSummary;
  protected readonly importedFeatures = computed(() => this.poiEditorState.poiCollection().features);

  protected async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement | null;
    const file = input?.files?.item(0);

    if (!input || !file) {
      return;
    }

    const fileContent = await file.text();
    const importResult = this.geoJsonImportService.importFromText(fileContent);

    this.poiEditorState.setPoiCollection(importResult.collection);
    this.poiEditorState.setImportSummary(importResult.summary);

    input.value = '';
  }
}
