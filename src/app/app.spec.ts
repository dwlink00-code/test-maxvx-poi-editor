import { TestBed } from '@angular/core/testing';
import { Component } from '@angular/core';

import { App } from './app';
import { MapViewComponent } from './features/poi-editor/components/map-view/map-view.component';

@Component({
  selector: 'app-map-view',
  standalone: true,
  template: '',
})
class MockMapViewComponent {}

describe('App', () => {
  beforeEach(async () => {
    localStorage.clear();

    TestBed.overrideComponent(App, {
      remove: { imports: [MapViewComponent] },
      add: { imports: [MockMapViewComponent] },
    });

    await TestBed.configureTestingModule({
      imports: [App],
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render title', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const compiled = fixture.nativeElement as HTMLElement;
    expect(compiled.querySelector('h1')?.textContent).toContain('MapVX POI Editor');
  });
});
