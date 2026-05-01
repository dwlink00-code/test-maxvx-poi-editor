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
  LngLatBounds,
  Map,
  NavigationControl,
  Popup,
  type StyleSpecification,
} from 'maplibre-gl';

import { PoiEditorStateService } from '../../../../core/state/poi-editor-state.service';

const POI_SOURCE_ID = 'pois';
const POI_LAYER_ID = 'pois-circle';
const POI_LABEL_LAYER_ID = 'pois-label';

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
  private popup?: Popup;
  private resizeObserver?: ResizeObserver;

  protected readonly totalPoints = computed(() => this.editorState.totalPoints());

  constructor() {
    effect(() => {
      const poiCollection = this.editorState.poiCollection();
      const source = this.map?.getSource(POI_SOURCE_ID);

      if (source instanceof GeoJSONSource) {
        source.setData(poiCollection);
      }

      if (poiCollection.features.length > 0 && this.map) {
        const bounds = new LngLatBounds();

        for (const feature of poiCollection.features) {
          const [longitude, latitude] = feature.geometry.coordinates;
          bounds.extend([longitude, latitude]);
        }

        this.map.fitBounds(bounds, {
          padding: 80,
          maxZoom: 14,
          duration: 800,
        });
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
            'circle-radius': 10,
            'circle-color': '#f97316',
            'circle-opacity': 0.95,
            'circle-stroke-width': 3,
            'circle-stroke-color': '#fff7ed',
          },
        });
      }

      if (!this.map?.getLayer(POI_LABEL_LAYER_ID)) {
        this.map?.addLayer({
          id: POI_LABEL_LAYER_ID,
          type: 'symbol',
          source: POI_SOURCE_ID,
          layout: {
            'text-field': ['get', 'name'],
            'text-size': 12,
            'text-offset': [0, 1.4],
            'text-anchor': 'top',
            'text-allow-overlap': false,
          },
          paint: {
            'text-color': '#f8fafc',
            'text-halo-color': '#0f172a',
            'text-halo-width': 1.5,
          },
        });
      }

      this.map?.on('mouseenter', POI_LAYER_ID, () => {
        if (this.map) {
          this.map.getCanvas().style.cursor = 'pointer';
        }
      });

      this.map?.on('mouseleave', POI_LAYER_ID, () => {
        if (this.map) {
          this.map.getCanvas().style.cursor = '';
        }
      });

      this.map?.on('click', POI_LAYER_ID, (event) => {
        const clickedFeature = event.features?.[0];
        const geometry = clickedFeature?.geometry;

        if (!geometry || geometry.type !== 'Point') {
          return;
        }

        const coordinates = geometry.coordinates as [number, number];
        const properties = clickedFeature.properties;
        const name = properties?.['name'] ?? 'Unnamed point';
        const category = properties?.['category'] ?? 'Unknown category';

        this.popup?.remove();
        this.popup = new Popup({ closeButton: false, offset: 16 })
          .setLngLat(coordinates)
          .setHTML(
            `<div><strong>${this.escapeHtml(String(name))}</strong><br /><span>${this.escapeHtml(String(category))}</span></div>`,
          )
          .addTo(this.map!);
      });
    });

    this.resizeObserver = new ResizeObserver(() => {
      this.map?.resize();
    });
    this.resizeObserver.observe(this.mapContainer.nativeElement);

    this.destroyRef.onDestroy(() => {
      this.popup?.remove();
      this.resizeObserver?.disconnect();
      this.map?.remove();
    });
  }

  private escapeHtml(value: string): string {
    return value
      .replaceAll('&', '&amp;')
      .replaceAll('<', '&lt;')
      .replaceAll('>', '&gt;')
      .replaceAll('"', '&quot;')
      .replaceAll("'", '&#39;');
  }
}
