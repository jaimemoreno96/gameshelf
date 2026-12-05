import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { Search } from '@primeicons/angular/search';
import { SelectOption } from '../gs-select/gs-select';
import { debounce } from '../../utils/debounce';

@Component({
  imports: [Search],
  selector: 'gs-autocomplete',
  styleUrl: './gs-autocomplete.css',
  templateUrl: './gs-autocomplete.html',
})
export class GsAutocomplete implements ControlValueAccessor {
  private readonly ngControl = inject(NgControl, {
    self: true,
    optional: true,
  });
  private readonly destroyRef = inject(DestroyRef);

  readonly label = input<string | null>(null);
  readonly id = input.required<string>();
  readonly options = input.required<readonly SelectOption[]>();
  readonly loading = input(false);
  readonly search = output<string>();
  readonly selected = output<SelectOption>();

  readonly placeholder = input<string | null>(null);
  readonly name = input<string | null>(null);
  readonly hint = input<string | null>(null);
  readonly error = input<string | null>(null);
  readonly required = input(false);
  readonly disabled = input(false);

  private readonly value = signal('');
  readonly query = signal('');
  private readonly isOpen = signal(false);
  readonly activeIndex = signal(-1);
  private readonly controlDisabled = signal(false);
  private readonly pendingQuery = signal<string | null>(null);
  private readonly optionsAreStale = signal(false);

  readonly isDisabled = computed(() => this.disabled() || this.controlDisabled());
  readonly listboxId = computed(() => `${this.id()}-listbox`);
  readonly showList = computed(
    () =>
      this.isOpen() && !this.isDisabled() && !this.optionsAreStale() && this.options().length > 0,
  );
  readonly activeDescendantId = computed(() => {
    const index = this.activeIndex();
    return this.showList() && index >= 0 && index < this.options().length
      ? this.optionId(index)
      : null;
  });
  readonly statusMessage = computed<string | null>(() => {
    if (this.loading()) {
      return 'Searching…';
    }

    if (this.pendingQuery() !== null && this.options().length === 0) {
      return 'No results found';
    }

    return null;
  });
  readonly describedBy = computed<string | null>(() => {
    const ids = [
      this.hint() ? `${this.id()}-hint` : '',
      this.error() ? `${this.id()}-error` : '',
    ].filter((id) => id !== '');
    return ids.length > 0 ? ids.join(' ') : null;
  });

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};
  private optionsAtEmit: readonly SelectOption[] | null = null;

  private readonly emitSearch = debounce((query: string): void => {
    this.optionsAtEmit = this.options();
    this.pendingQuery.set(query);
    this.search.emit(query);
  }, 500);

  constructor() {
    if (this.ngControl) {
      this.ngControl.valueAccessor = this;
    }

    effect(() => {
      const options = this.options();

      // A search is pending: open the list only when new results for the
      // pending query arrive (i.e. the options reference changed since the
      // query was emitted). This prevents a previous query's results from
      // being re-shown while a newer search is in flight.
      if (this.pendingQuery() !== null) {
        if (options.length > 0 && options !== this.optionsAtEmit && !this.isDisabled()) {
          this.optionsAreStale.set(false);
          this.openList();
        }
        return;
      }

      // A value was written before its options arrived; resolve its label now.
      const currentValue = this.value();
      if (currentValue !== '' && this.query() === currentValue) {
        const label = options.find((option) => option.value === currentValue)?.label;
        if (label) {
          this.query.set(label);
        }
      }
    });

    this.destroyRef.onDestroy(() => this.emitSearch.cancel());
  }

  writeValue(value: unknown): void {
    const nextValue = typeof value === 'string' ? value : '';
    this.value.set(nextValue);
    this.query.set(this.resolveLabel(nextValue) ?? nextValue);
    this.resetToIdle();
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.controlDisabled.set(isDisabled);
    if (isDisabled) {
      this.cancelPendingSearch();
      this.closeList();
    }
  }

  onInput(event: Event): void {
    if (this.isDisabled()) {
      return;
    }

    const text = (event.target as HTMLInputElement).value;
    this.cancelPendingSearch();
    this.optionsAreStale.set(true);
    this.closeList();

    if (text === '') {
      this.query.set('');
      this.clearValue();
      this.search.emit('');
      return;
    }

    // Clear a previous selection when the user edits the displayed text.
    if (this.value() !== '' && text !== this.query()) {
      this.clearValue();
    }

    this.query.set(text);
    this.emitSearch(text);
  }

  onBlur(): void {
    this.onTouched();
    this.cancelPendingSearch();
    this.closeList();
  }

  onKeydown(event: KeyboardEvent): void {
    if (this.isDisabled()) {
      return;
    }

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        this.openList();
        this.stepActiveIndex(event.key === 'ArrowDown' ? 1 : -1);
        break;
      }
      case 'Enter': {
        const index = this.activeIndex();
        if (this.showList() && index >= 0) {
          event.preventDefault();
          this.select(this.options()[index]);
        }
        break;
      }
      case 'Escape': {
        if (this.isOpen()) {
          event.preventDefault();
          this.cancelPendingSearch();
          this.closeList();
        }
        break;
      }
      case 'Tab': {
        this.cancelPendingSearch();
        this.closeList();
        break;
      }
    }
  }

  openList(): void {
    if (this.isDisabled() || this.optionsAreStale()) {
      return;
    }
    this.isOpen.set(true);
  }

  closeList(): void {
    this.isOpen.set(false);
    this.activeIndex.set(-1);
  }

  select(option: SelectOption): void {
    if (this.isDisabled()) {
      return;
    }

    this.value.set(option.value);
    this.query.set(option.label);

    this.onChange(option.value);
    this.onTouched();

    this.selected.emit(option);
    this.resetToIdle();
  }

  optionId(index: number): string {
    return `${this.id()}-option-${index}`;
  }

  private stepActiveIndex(direction: 1 | -1): void {
    const options = this.options();
    if (options.length === 0) {
      return;
    }

    const next = this.activeIndex() + direction;
    if (direction === 1) {
      this.activeIndex.set(next >= options.length ? 0 : next);
    } else {
      this.activeIndex.set(next < 0 ? options.length - 1 : next);
    }
  }

  private clearValue(): void {
    if (this.value() === '') {
      return;
    }
    this.value.set('');
    this.onChange('');
  }

  private resolveLabel(nextValue: string): string | undefined {
    if (nextValue === '') {
      return undefined;
    }
    return this.options().find((option) => option.value === nextValue)?.label;
  }

  private cancelPendingSearch(): void {
    this.pendingQuery.set(null);
    this.emitSearch.cancel();
  }

  private resetToIdle(): void {
    this.query.set("");
    this.pendingQuery.set(null);
    this.optionsAreStale.set(false);
    this.emitSearch.cancel();
    this.closeList();
  }
}
