import { Component, computed, inject, input, output, signal } from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { SelectOption } from '../gs-select/gs-select';
import { debounce } from '../../utils/debounce';

@Component({
  imports: [],
  selector: 'gs-autocomplete',
  standalone: true,
  styleUrl: './gs-autocomplete.css',
  templateUrl: './gs-autocomplete.html',
})
export class GsAutocomplete implements ControlValueAccessor {
  private readonly ngControl = inject(NgControl, {
    self: true,
    optional: true,
  });
  readonly label = input.required<string>();
  readonly id = input.required<string>();
  readonly search = input.required<(query: string) => readonly SelectOption[]>();
  readonly selected = output<SelectOption>();

  readonly placeholder = input<string | null>(null);
  readonly name = input<string | null>(null);
  readonly hint = input<string | null>(null);
  readonly error = input<string | null>(null);
  readonly required = input(false);
  readonly disabled = input(false);

  readonly value = signal('');
  readonly query = signal('');
  readonly isOpen = signal(false);
  readonly activeIndex = signal(-1);
  readonly controlDisabled = signal(false);

  readonly isDisabled = computed(() => this.disabled() || this.controlDisabled());
  readonly options = computed(() => this.search()(this.query()));
  readonly listboxId = computed(() => `${this.id()}-listbox`);
  readonly showList = computed(
    () => this.isOpen() && !this.isDisabled() && this.options().length > 0,
  );
  readonly activeDescendantId = computed(() => {
    const index = this.activeIndex();
    return this.showList() && index >= 0 && index < this.options().length
      ? this.optionId(index)
      : null;
  });

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    if (this.ngControl) {
      this.ngControl.valueAccessor = this;
    }
  }

  writeValue(value: unknown): void {
    const nextValue = typeof value === 'string' ? value : '';
    const selectedOption = nextValue
      ? (this.options().find((option) => option.value === nextValue) ??
        this.search()('').find((option) => option.value === nextValue))
      : undefined;
    const displayValue = selectedOption?.label ?? nextValue;

    this.value.set(nextValue);
    this.query.set(displayValue);
    this.closeList();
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
      this.closeList();
    }
  }

  onInput(event: Event): void {
    if (this.isDisabled()) {
      return;
    }
    const target = event.target as HTMLInputElement;

    if (target.value === '') {
      this.onChange('');
      this.closeList();
      return;
    }

    debounce(() => {
      this.query.set(target.value);
      console.log(target.value);

      this.activeIndex.set(-1);
      this.openList();
    }, 500)(this.query());
  }

  onBlur(): void {
    this.onTouched();
    this.closeList();
  }

  onKeydown(event: KeyboardEvent): void {
    if (this.isDisabled()) {
      return;
    }

    switch (event.key) {
      case 'ArrowDown': {
        event.preventDefault();
        this.openList();
        const options = this.options();
        if (options.length === 0) {
          return;
        }
        const next = this.activeIndex() + 1;
        this.activeIndex.set(next >= options.length ? 0 : next);
        break;
      }
      case 'ArrowUp': {
        event.preventDefault();
        this.openList();
        const options = this.options();
        if (options.length === 0) {
          return;
        }
        const next = this.activeIndex() - 1;
        this.activeIndex.set(next < 0 ? options.length - 1 : next);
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
          this.closeList();
        }
        break;
      }
      case 'Tab': {
        this.closeList();
        break;
      }
    }
  }

  openList(): void {
    if (this.isDisabled()) {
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
    this.closeList();
  }

  optionId(index: number): string {
    return `${this.id()}-option-${index}`;
  }
}
