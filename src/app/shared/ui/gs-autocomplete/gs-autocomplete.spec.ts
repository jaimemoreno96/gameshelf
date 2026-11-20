import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { vi } from 'vitest';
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
      [options]="options()"
      [loading]="loading()"
      [formControl]="control"
      (search)="onSearch($event)"
    />
  `,
})
class TestHost {
  control = new FormControl('', { nonNullable: true });
  required = signal(false);
  disabled = signal(false);
  hint = signal<string | null>(null);
  error = signal<string | null>(null);
  options = signal<readonly SelectOption[]>([]);
  loading = signal(false);
  searches: string[] = [];

  onSearch(query: string): void {
    this.searches.push(query);
  }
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

  afterEach(() => {
    vi.useRealTimers();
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

  function status(): HTMLElement | null {
    return fixture.nativeElement.querySelector('[role="status"]');
  }

  function flush(): void {
    fixture.detectChanges();
    TestBed.flushEffects();
    fixture.detectChanges();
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
    host.options.set(GAMES);
    flush();
    host.control.setValue('celeste');
    flush();
    expect(input().value).toBe('Celeste');
    expect(host.control.dirty).toBe(false);
    expect(host.control.touched).toBe(false);
  });

  it('should resolve a written value label once its options arrive', () => {
    fixture.detectChanges();
    host.control.setValue('celeste');
    fixture.detectChanges();
    expect(input().value).toBe('celeste');

    host.options.set(GAMES);
    flush();
    expect(input().value).toBe('Celeste');
  });

  it('should emit the debounced query only after the delay', () => {
    vi.useFakeTimers();
    fixture.detectChanges();
    input().value = 'hol';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(host.searches).toEqual([]);

    vi.advanceTimersByTime(499);
    expect(host.searches).toEqual([]);

    vi.advanceTimersByTime(1);
    expect(host.searches).toEqual(['hol']);

    vi.advanceTimersByTime(500);
    expect(host.searches).toEqual(['hol']);
  });

  it('should emit an empty query immediately when the input is cleared', () => {
    vi.useFakeTimers();
    fixture.detectChanges();
    input().value = 'hol';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    vi.advanceTimersByTime(500);
    expect(host.searches).toEqual(['hol']);

    input().value = '';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(host.searches).toEqual(['hol', '']);

    vi.advanceTimersByTime(500);
    expect(host.searches).toEqual(['hol', '']);
  });

  it('should open the list when results for the pending query arrive', () => {
    vi.useFakeTimers();
    fixture.detectChanges();
    input().value = 'hol';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    vi.advanceTimersByTime(500);
    expect(input().getAttribute('aria-expanded')).toBe('false');

    host.options.set([{ value: 'hollow-knight', label: 'Hollow Knight' }]);
    flush();

    expect(input().getAttribute('aria-expanded')).toBe('true');
    expect(options().length).toBe(1);
    expect(options()[0].textContent?.trim()).toBe('Hollow Knight');
  });

  it('should not reopen the list from a stale options update while a newer search is pending', () => {
    vi.useFakeTimers();
    fixture.detectChanges();

    input().value = 'hol';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    vi.advanceTimersByTime(500);

    // Retype before the 'hol' results arrive.
    input().value = 'cel';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    expect(input().getAttribute('aria-expanded')).toBe('false');

    // The 'hol' results arrive late (stale).
    host.options.set([{ value: 'hollow-knight', label: 'Hollow Knight' }]);
    flush();
    expect(input().getAttribute('aria-expanded')).toBe('false');

    // The 'cel' query is now emitted, but only the stale results exist.
    vi.advanceTimersByTime(500);
    expect(host.searches).toEqual(['hol', 'cel']);
    flush();
    expect(input().getAttribute('aria-expanded')).toBe('false');

    // Fresh results for 'cel' arrive and open the list.
    host.options.set([{ value: 'celeste', label: 'Celeste' }]);
    flush();
    expect(input().getAttribute('aria-expanded')).toBe('true');
    expect(options()[0].textContent?.trim()).toBe('Celeste');
  });

  it('should not open stale options with the keyboard while a newer search is pending', () => {
    vi.useFakeTimers();
    fixture.detectChanges();

    // First search returns Hollow Knight.
    input().value = 'hol';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    vi.advanceTimersByTime(500);
    host.options.set([{ value: 'hollow-knight', label: 'Hollow Knight' }]);
    flush();
    expect(input().getAttribute('aria-expanded')).toBe('true');

    // Type a new query; the previous options are now stale.
    input().value = 'cel';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();
    expect(input().getAttribute('aria-expanded')).toBe('false');

    // ArrowDown must not reopen the stale list.
    input().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(listbox()?.hidden).toBe(true);

    // Enter must not select the stale option.
    input().dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
    expect(host.control.value).toBe('');
  });

  it('should not reopen the list when results arrive after blur', () => {
    vi.useFakeTimers();
    fixture.detectChanges();
    input().value = 'hol';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    vi.advanceTimersByTime(500);

    input().dispatchEvent(new Event('blur', { bubbles: true }));
    fixture.detectChanges();

    host.options.set([{ value: 'hollow-knight', label: 'Hollow Knight' }]);
    flush();

    expect(input().getAttribute('aria-expanded')).toBe('false');
  });

  it('should select an option on click and update the control value', () => {
    vi.useFakeTimers();
    fixture.detectChanges();
    input().value = 'cel';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    vi.advanceTimersByTime(500);

    host.options.set([{ value: 'celeste', label: 'Celeste' }]);
    flush();

    options()[0].click();
    fixture.detectChanges();

    expect(host.control.value).toBe('celeste');
    expect(input().value).toBe('Celeste');
    expect(input().getAttribute('aria-expanded')).toBe('false');
  });

  it('should clear a selected value when the user edits the text', () => {
    vi.useFakeTimers();
    fixture.detectChanges();
    input().value = 'cel';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    vi.advanceTimersByTime(500);
    host.options.set([{ value: 'celeste', label: 'Celeste' }]);
    flush();
    options()[0].click();
    fixture.detectChanges();
    expect(host.control.value).toBe('celeste');

    input().value = 'Cel';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(host.control.value).toBe('');
  });

  it('should navigate options with ArrowDown and ArrowUp', () => {
    host.options.set(GAMES);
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
    host.options.set(GAMES);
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
    host.options.set(GAMES);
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
    host.options.set(GAMES);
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

  it('should hide the listbox when there are no options', () => {
    host.options.set([]);
    fixture.detectChanges();
    expect(input().getAttribute('aria-expanded')).toBe('false');
    expect(listbox()?.hidden).toBe(true);
    expect(options().length).toBe(0);
  });

  it('should announce searching while loading', () => {
    fixture.detectChanges();
    host.loading.set(true);
    fixture.detectChanges();
    expect(status()?.textContent?.trim()).toBe('Searching…');
  });

  it('should announce no results after a search with no matches', () => {
    vi.useFakeTimers();
    fixture.detectChanges();
    input().value = 'zzzz';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    vi.advanceTimersByTime(500);
    flush();

    expect(status()?.textContent?.trim()).toBe('No results found');
  });
});
