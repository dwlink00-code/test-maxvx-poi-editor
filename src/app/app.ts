import { Component, computed, effect, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { GeoJsonImportService } from './core/geojson/geojson-import.service';
import { PoiEditorStateService } from './core/state/poi-editor-state.service';
import { MapViewComponent } from './features/poi-editor/components/map-view/map-view.component';

@Component({
  selector: 'app-root',
  imports: [DecimalPipe, FormsModule, MapViewComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly geoJsonImportService = inject(GeoJsonImportService);
  private readonly poiEditorState = inject(PoiEditorStateService);

  protected readonly title = 'MapVX POI Editor';
  protected readonly importSummary = this.poiEditorState.importSummary;
  protected readonly importedFeatures = computed(() => this.poiEditorState.poiCollection().features);
  protected readonly selectedFeatureIndex = this.poiEditorState.selectedFeatureIndex;
  protected readonly selectedFeature = this.poiEditorState.selectedFeature;
  protected readonly draftName = signal('');
  protected readonly draftCategory = signal('');
  protected readonly canSaveSelectedFeature = computed(() => {
    return this.draftName().trim().length > 0 && this.draftCategory().trim().length > 0;
  });

  constructor() {
    effect(() => {
      const selectedFeature = this.selectedFeature();

      this.draftName.set(selectedFeature?.properties.name ?? '');
      this.draftCategory.set(selectedFeature?.properties.category ?? '');
    });
  }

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

  protected selectFeature(index: number): void {
    this.poiEditorState.selectFeature(index);
  }

  protected saveSelectedFeature(): void {
    const name = this.draftName().trim();
    const category = this.draftCategory().trim();

    if (name.length === 0 || category.length === 0) {
      return;
    }

    this.poiEditorState.updateSelectedFeature({ name, category });
  }

  protected deleteSelectedFeature(): void {
    this.poiEditorState.deleteSelectedFeature();
  }
}
