import { Component, computed, inject, output } from '@angular/core';
import { NgClass, CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { PIcon } from '@primeicons/angular/p-icon';
import {
  BacklogGameStatus,
  BACKLOG_COLUMNS,
  BACKLOG_COLUMN_LABELS,
} from '../../../backlog/domain/backlog-columns';
import { GsAutocomplete } from '../../../../shared/ui/gs-autocomplete/gs-autocomplete';
import { GamesStore } from '../../state/games-store';
import { DialogFooterSlot } from '../../../../shared/ui/gs-dialog/gs-dialog';
import { GsSelect } from '../../../../shared/ui/gs-select/gs-select';

@Component({
  selector: 'app-add-game-form',
  styleUrl: './add-game-form.css',
  templateUrl: './add-game-form.html',
  imports: [
    GsAutocomplete,
    ReactiveFormsModule,
    DialogFooterSlot,
    GsSelect,
    NgClass,
    CommonModule,
    PIcon,
  ],
  providers: [GamesStore],
})
export class AddGameForm {
  readonly closeRequested = output<void>();

  private readonly formBuilder = inject(FormBuilder);
  readonly gamesStore = inject(GamesStore);
  readonly addGameForm = this.formBuilder.group({
    externalId: [''],
    'status-0': ['backlog'],
    'status-1': ['backlog'],
    'status-2': ['backlog'],
    'status-3': ['backlog'],
  });

  readonly statusOptions = computed(() =>
    BACKLOG_COLUMNS.map((status) => ({
      value: status,
      label: BACKLOG_COLUMN_LABELS[status as BacklogGameStatus],
    })),
  );

  readonly options = computed(() =>
    this.gamesStore.searchResults().map((result) => ({
      value: String(result.externalId),
      label: `${result.name} (${result.firstReleaseDate?.getFullYear() ?? 'N/A'})`,
    })),
  );

  onSearch(query: string): void {
    this.gamesStore.searchGames({ query });
  }

  onSelected(option: { value: string; label: string }): void {
    console.log('Selected option:', option);
    this.gamesStore.findGameById({ id: Number(option.value) });
  }
  addGames() {
    console.log('Adding games!');
    this.closeRequested.emit();
  }
}
