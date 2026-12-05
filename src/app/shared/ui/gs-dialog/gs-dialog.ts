import {
  Component,
  Directive,
  computed,
  contentChild,
  input,
  output,
} from '@angular/core';
import { A11yModule } from '@angular/cdk/a11y';
@Directive({
  selector: '[dialog-header]',
})
export class DialogHeaderSlot {}

@Directive({
  selector: '[dialog-footer]',
})
export class DialogFooterSlot {}

@Component({
  host: {
    '[attr.open]': 'open() ? "" : null',
    role: 'presentation',
    '(document:keydown.escape)': 'onEscape($event)',
  },
  imports: [A11yModule],
  selector: 'gs-dialog',
  styleUrl: './gs-dialog.css',
  templateUrl: './gs-dialog.html',
})
export class GsDialog {
  readonly generatedId = `gs-dialog-${crypto.randomUUID()}`;
  readonly open = input(false);
  readonly openChange = output<boolean>();
  readonly ariaLabel = input<string>();

  readonly title = input('');
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly dismissible = input(true);
  readonly labelId = input(this.generatedId + '-label');

  readonly sizeClass = computed(() => {
    const classes = {
      sm: 'max-w-sm',
      md: 'max-w-lg',
      lg: 'max-w-2xl',
    } as const;

    return classes[this.size()];
  });

  readonly hasHeaderSlot = contentChild(DialogHeaderSlot);
  readonly hasFooterSlot = contentChild(DialogFooterSlot);

  close(): void {
    if (this.dismissible()) {
      this.openChange.emit(false);
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.close();
    }
  }

  onEscape(event: Event): void {
    if (event.defaultPrevented) {
      return;
    }

    if (this.open() && this.dismissible()) {
      event.preventDefault();
      this.close();
    }
  }
}
