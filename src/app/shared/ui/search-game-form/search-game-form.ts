import { Component, computed, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { GsAutocomplete } from '../gs-autocomplete/gs-autocomplete';
import { SelectOption } from '../gs-select/gs-select';
import { GamesStore } from '../../../features/games/state/games-store';

@Component({
  selector: 'app-search-game-form',
  styleUrl: './search-game-form.css',
  templateUrl: './search-game-form.html',
  imports: [ReactiveFormsModule, GsAutocomplete],
  providers: [GamesStore],
})
export class SearchGameForm {
  readonly searchInputId = 'navbar-game-search';

  private readonly formBuilder = inject(FormBuilder);
  readonly gamesStore = inject(GamesStore);

  readonly searchForm = this.formBuilder.group({
    query: ['', { nonNullable: true }],
  });

  readonly options = computed<SelectOption[]>(() =>
    this.gamesStore.searchResults().map((result) => ({
      value: String(result.externalId),
      label: `${result.name} (${result.firstReleaseDate?.getFullYear() ?? 'N/A'})`,
    })),
  );

  onSearch(query: string): void {
    this.gamesStore.searchGames({ query });
  }

  onSelected(option: SelectOption): void {
    console.log('Selected game:', option);
  }

  onSubmit(event: Event): void {
    event.preventDefault();
  }
}
