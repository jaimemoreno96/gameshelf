import { ComponentFixture, TestBed } from '@angular/core/testing';
import { AddGameForm } from './add-game-form';

describe('AddGameForm', () => {
  let component: AddGameForm;
  let fixture: ComponentFixture<AddGameForm>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [AddGameForm],
    }).compileComponents();

    fixture = TestBed.createComponent(AddGameForm);
    component = fixture.componentInstance;
  });

  function input(): HTMLInputElement {
    const inputs = fixture.nativeElement.querySelectorAll('input') as NodeListOf<HTMLInputElement>;
    return Array.from(inputs).find((candidate) => candidate.id === 'game-title') as HTMLInputElement;
  }

  function options(): HTMLLIElement[] {
    return Array.from(
      (fixture.nativeElement.querySelectorAll('li[role="option"]') ?? []) as NodeListOf<HTMLLIElement>,
    );
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the label associated with the autocomplete input', () => {
    fixture.detectChanges();
    const label = fixture.nativeElement.querySelector('label') as HTMLLabelElement;
    expect(label.getAttribute('for')).toBe('game-title');
    expect(label.textContent?.trim()).toContain('Game title');
  });

  it('should filter search results by typed query', () => {
    fixture.detectChanges();
    input().value = 'cel';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    const labels = options().map((option) => option.textContent?.trim());
    expect(labels).toEqual(['Celeste']);
  });

  it('should update the form control value when an option is selected', () => {
    fixture.detectChanges();
    input().value = 'cel';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    options()[0].click();
    fixture.detectChanges();

    expect(component.addGameForm.get('game')?.value).toBe('celeste');
  });
});
