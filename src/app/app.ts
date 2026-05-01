import { Component } from '@angular/core';

import { MapViewComponent } from './features/poi-editor/components/map-view/map-view.component';

@Component({
  selector: 'app-root',
  imports: [MapViewComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = 'MapVX POI Editor';
}
