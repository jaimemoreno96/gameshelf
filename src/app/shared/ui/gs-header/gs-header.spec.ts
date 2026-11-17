import { ComponentFixture, TestBed } from '@angular/core/testing';
import { GsHeader } from './gs-header';

describe('GsHeader', () => {
  let component: GsHeader;
  let fixture: ComponentFixture<GsHeader>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GsHeader],
    }).compileComponents();

    fixture = TestBed.createComponent(GsHeader);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
