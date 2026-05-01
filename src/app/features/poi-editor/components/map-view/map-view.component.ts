import {
  AfterViewInit,
  Component,
  DestroyRef,
  ElementRef,
  ViewChild,
  computed,
  effect,
  inject,
} from '@angular/core';
import {
  AttributionControl,
  GeoJSONSource,
  Map,
  NavigationControl,
  type StyleSpecification,
} from 'maplibre-gl';

import { PoiEditorStateService } from '../../../../core/state/poi-editor-state.service';

const POI_SOURCE_ID = 'pois';
const POI_LAYER_ID = 'pois-circle';

const BASE_MAP_STYLE: StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '&copy; OpenStreetMap contributors',
      maxzoom: 19,
    },
  },
  layers: [
    {
      id: 'osm-raster',
      type: 'raster',
      source: 'osm',
    },
  ],
};

@Component({
  selector: 'app-map-view',
  standalone: true,
  templateUrl: './map-view.component.html',
  styleUrl: './map-view.component.scss',
})
export class MapViewComponent implements AfterViewInit {
  @ViewChild('mapContainer', { static: true })
  private readonly mapContainer?: ElementRef<HTMLDivElement>;

  private readonly destroyRef = inject(DestroyRef);
  private readonly editorState = inject(PoiEditorStateService);
  private map?: Map;
  private resizeObserver?: ResizeObserver;

  protected readonly totalPoints = computed(() => this.editorState.totalPoints());

  constructor() {
    effect(() => {
      const poiCollection = this.editorState.poiCollection();
      const source = this.map?.getSource(POI_SOURCE_ID);

      if (source instanceof GeoJSONSource) {
        source.setData(poiCollection);
      }
    });
  }

  ngAfterViewInit(): void {
    if (!this.mapContainer) {
      return;
    }

    this.map = new Map({
      container: this.mapContainer.nativeElement,
      style: BASE_MAP_STYLE,
      center: [-70.6483, -33.4569],
      zoom: 11,
      attributionControl: false,
    });

    this.map.addControl(new NavigationControl({ visualizePitch: true }), 'top-right');
    this.map.addControl(new AttributionControl({ compact: true }));

    this.map.on('load', () => {
      if (!this.map?.getSource(POI_SOURCE_ID)) {
        this.map?.addSource(POI_SOURCE_ID, {
          type: 'geojson',
          data: this.editorState.poiCollection(),
        });
      }

      if (!this.map?.getLayer(POI_LAYER_ID)) {
        this.map?.addLayer({
          id: POI_LAYER_ID,
          type: 'circle',
          source: POI_SOURCE_ID,
          paint: {
            'circle-radius': 7,
            'circle-color': '#38bdf8',
            'circle-stroke-width': 2,
            'circle-stroke-color': '#082f49',
          },
        });
      }
    });

    this.resizeObserver = new ResizeObserver(() => {
      this.map?.resize();
    });
    this.resizeObserver.observe(this.mapContainer.nativeElement);

    this.destroyRef.onDestroy(() => {
      this.resizeObserver?.disconnect();
      this.map?.remove();
    });
  }
}
