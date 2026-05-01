import { Component, computed, effect, inject, signal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';

import { GeoJsonExportService } from './core/export/geojson-export.service';
import { GeoJsonImportService } from './core/geojson/geojson-import.service';
import { NotificationService } from './core/notifications/notification.service';
import { PoiEditorStateService } from './core/state/poi-editor-state.service';
import { PoiStorageService } from './core/storage/poi-storage.service';
import { MapViewComponent } from './features/poi-editor/components/map-view/map-view.component';

@Component({
  selector: 'app-root',
  imports: [DecimalPipe, FormsModule, MapViewComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  private readonly exportService = inject(GeoJsonExportService);
  private readonly geoJsonImportService = inject(GeoJsonImportService);
  private readonly notificationService = inject(NotificationService);
  private readonly poiEditorState = inject(PoiEditorStateService);
  private readonly storageService = inject(PoiStorageService);

  protected readonly title = 'MapVX POI Editor';
  protected readonly importSummary = this.poiEditorState.importSummary;
  protected readonly importedFeatures = computed(() => this.poiEditorState.poiCollection().features);
  protected readonly selectedFeatureIndex = this.poiEditorState.selectedFeatureIndex;
  protected readonly selectedFeature = this.poiEditorState.selectedFeature;
  protected readonly totalPoints = this.poiEditorState.totalPoints;
  protected readonly notifications = this.notificationService.notifications;
  protected readonly draftName = signal('');
  protected readonly draftCategory = signal('');
  protected readonly canSaveSelectedFeature = computed(() => {
    return this.draftName().trim().length > 0 && this.draftCategory().trim().length > 0;
  });

  constructor() {
    this.restoreSavedState();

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

    this.notificationService.show(
      importResult.summary.message,
      importResult.summary.hadFatalError ? 'error' : 'success',
      5000,
    );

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
    this.notificationService.show('Point changes saved.', 'success');
  }

  protected deleteSelectedFeature(): void {
    const featureName = this.selectedFeature()?.properties.name ?? 'point';
    this.poiEditorState.deleteSelectedFeature();
    this.notificationService.show(`Deleted ${featureName}.`, 'success');
  }

  protected saveToLocalStorage(): void {
    this.storageService.save(this.poiEditorState.poiCollection());
    this.notificationService.show(`Saved ${this.totalPoints()} point(s) locally.`, 'success');
  }

  protected clearSavedState(): void {
    this.storageService.clear();
    this.poiEditorState.setPoiCollection({
      type: 'FeatureCollection',
      features: [],
    });
    this.poiEditorState.setImportSummary(null);
    this.notificationService.show('Cleared the saved local state and reset the editor.', 'info');
  }

  protected exportGeoJson(): void {
    this.exportService.download(this.poiEditorState.poiCollection());
    this.notificationService.show(`Exported ${this.totalPoints()} point(s) as GeoJSON.`, 'success');
  }

  protected dismissNotification(id: number): void {
    this.notificationService.dismiss(id);
  }

  private restoreSavedState(): void {
    const savedState = this.storageService.load();

    if (!savedState) {
      return;
    }

    const restoredResult = this.geoJsonImportService.importFromText(savedState);
    this.poiEditorState.setPoiCollection(restoredResult.collection);
    this.poiEditorState.setImportSummary(null);

    if (restoredResult.summary.hadFatalError) {
      this.notificationService.show(
        'Saved local state could not be restored because it is invalid.',
        'error',
        5000,
      );
      return;
    }

    this.notificationService.show(
      `Restored ${restoredResult.summary.importedCount} saved point(s) from local storage.`,
      'info',
      5000,
    );
  }
}
