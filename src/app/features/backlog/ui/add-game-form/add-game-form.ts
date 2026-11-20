import { Component, computed, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { GsAutocomplete } from '../../../../shared/ui/gs-autocomplete/gs-autocomplete';
import { BacklogStore } from '../../state/backlog-store';

@Component({
  selector: 'app-add-game-form',
  imports: [GsAutocomplete, ReactiveFormsModule],
  styleUrl: './add-game-form.css',
  templateUrl: './add-game-form.html',
  providers: [BacklogStore],
})
export class AddGameForm {
  private readonly formBuilder = inject(FormBuilder);
  readonly backlogStore = inject(BacklogStore);
  readonly addGameForm = this.formBuilder.group({
    externalId: ['', { nonNullable: true }],
  });

  readonly options = computed(() =>
    this.backlogStore.searchResults().map((result) => ({
      value: String(result.externalId),
      label: result.name,
    })),
  );

  onSearch(query: string): void {
    this.backlogStore.searchGames({ query });
  }

  onSelected(option: { value: string; label: string }): void {
    console.log('Selected option:', option);
  }
}
