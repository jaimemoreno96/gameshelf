import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { GsAutocomplete } from './gs-autocomplete';
import { SelectOption } from '../gs-select/gs-select';

const GAMES: readonly SelectOption[] = [
  { value: 'hollow-knight', label: 'Hollow Knight' },
  { value: 'celeste', label: 'Celeste' },
  { value: 'stardew-valley', label: 'Stardew Valley' },
];

@Component({
  imports: [GsAutocomplete, ReactiveFormsModule],
  template: `
    <gs-autocomplete
      label="Game title"
      id="game-search"
      name="title"
      placeholder="Search for a game"
      [required]="required()"
      [hint]="hint()"
      [error]="error()"
      [disabled]="disabled()"
      [search]="search"
      [formControl]="control"
    />
  `,
})
class TestHost {
  control = new FormControl('', { nonNullable: true });
  required = signal(false);
  disabled = signal(false);
  hint = signal<string | null>(null);
  error = signal<string | null>(null);

  search = (query: string): readonly SelectOption[] => {
    const normalized = query.trim().toLowerCase();
    return GAMES.filter((game) => game.label.toLowerCase().includes(normalized));
  };
}

describe('GsAutocomplete', () => {
  let host: TestHost;
  let fixture: ComponentFixture<TestHost>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GsAutocomplete, TestHost],
    }).compileComponents();

    fixture = TestBed.createComponent(TestHost);
    host = fixture.componentInstance;
  });

  function input(): HTMLInputElement {
    const inputs = fixture.nativeElement.querySelectorAll('input') as NodeListOf<HTMLInputElement>;
    return Array.from(inputs).find((candidate) => candidate.id === 'game-search') as HTMLInputElement;
  }

  function listbox(): HTMLUListElement | null {
    return fixture.nativeElement.querySelector('ul[role="listbox"]');
  }

  function options(): HTMLLIElement[] {
    return Array.from(
      (fixture.nativeElement.querySelectorAll('li[role="option"]') ?? []) as NodeListOf<HTMLLIElement>,
    );
  }

  it('should render the label associated with the inner input', () => {
    fixture.detectChanges();
    const label = fixture.nativeElement.querySelector('label') as HTMLLabelElement;
    expect(label.getAttribute('for')).toBe('game-search');
    expect(label.textContent?.trim()).toContain('Game title');
  });

  it('should reflect the input role and combobox aria attributes', () => {
    fixture.detectChanges();
    expect(input().getAttribute('role')).toBe('combobox');
    expect(input().getAttribute('aria-autocomplete')).toBe('list');
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(input().getAttribute('aria-controls')).toBe('game-search-listbox');
  });

  it('should write a programmatic value and display the matching label', () => {
    fixture.detectChanges();
    host.control.setValue('celeste');
    fixture.detectChanges();
    expect(input().value).toBe('Celeste');
    expect(host.control.dirty).toBe(false);
    expect(host.control.touched).toBe(false);
  });

  it('should open the list and filter options on typing without changing the value', () => {
    fixture.detectChanges();
    input().value = 'hol';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(input().getAttribute('aria-expanded')).toBe('true');
    expect(options().length).toBe(1);
    expect(options()[0].textContent?.trim()).toBe('Hollow Knight');
    expect(host.control.value).toBe('');
  });

  it('should select an option on click and update the control value', () => {
    fixture.detectChanges();
    input().value = 'cel';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    const target = options()[0];
    target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    target.click();
    fixture.detectChanges();

    expect(host.control.value).toBe('celeste');
    expect(input().value).toBe('Celeste');
    expect(input().getAttribute('aria-expanded')).toBe('false');
  });

  it('should navigate options with ArrowDown and ArrowUp', () => {
    fixture.detectChanges();
    input().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
    expect(options()[0].getAttribute('aria-selected')).toBe('true');
    expect(input().getAttribute('aria-activedescendant')).toBe('game-search-option-0');

    input().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
    expect(options()[1].getAttribute('aria-selected')).toBe('true');

    input().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
    expect(options()[0].getAttribute('aria-selected')).toBe('true');
  });

  it('should select the active option with Enter', () => {
    fixture.detectChanges();
    input().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
    input().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    expect(host.control.value).toBe('hollow-knight');
    expect(input().getAttribute('aria-expanded')).toBe('false');
  });

  it('should close the list on Escape without selecting', () => {
    fixture.detectChanges();
    input().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
    expect(input().getAttribute('aria-expanded')).toBe('true');

    input().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(host.control.value).toBe('');
  });

  it('should close the list on blur and mark the control touched', () => {
    fixture.detectChanges();
    input().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();

    input().dispatchEvent(new Event('blur', { bubbles: true }));
    fixture.detectChanges();

    expect(host.control.touched).toBe(true);
    expect(input().getAttribute('aria-expanded')).toBe('false');
  });

  it('should disable the inner input through the form control and the disabled input', () => {
    fixture.detectChanges();
    expect(input().disabled).toBe(false);

    host.control.disable();
    fixture.detectChanges();
    expect(input().disabled).toBe(true);

    host.control.enable();
    host.disabled.set(true);
    fixture.detectChanges();
    expect(input().disabled).toBe(true);
  });

  it('should render hint and error with described-by ids and aria-invalid', () => {
    fixture.detectChanges();
    host.hint.set('Search by title');
    host.error.set('A game is required');
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('#game-search-hint')?.textContent).toContain(
      'Search by title',
    );
    expect(fixture.nativeElement.querySelector('#game-search-error')?.textContent).toContain(
      'A game is required',
    );
    expect(input().getAttribute('aria-invalid')).toBe('true');
    expect(input().getAttribute('aria-describedby')).toContain('game-search-hint');
    expect(input().getAttribute('aria-describedby')).toContain('game-search-error');
  });

  it('should hide the listbox when there are no matching options', () => {
    fixture.detectChanges();
    input().value = 'zzzz';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(options().length).toBe(0);
  });
});
