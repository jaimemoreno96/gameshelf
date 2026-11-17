import { Component, inject } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule } from '@angular/forms';
import { GsAutocomplete } from '../gs-autocomplete/gs-autocomplete';
import { SelectOption } from '../gs-select/gs-select';

@Component({
  selector: 'app-add-game-form',
  standalone: true,
  imports: [GsAutocomplete, ReactiveFormsModule],
  styleUrl: './add-game-form.css',
  templateUrl: './add-game-form.html',
})
export class AddGameForm {
  private readonly formBuilder = inject(FormBuilder);

  readonly addGameForm = this.formBuilder.group({
    title: ['', { nonNullable: true }],
  });

  private readonly games: readonly SelectOption[] = [
    { value: 'hollow-knight', label: 'Hollow Knight' },
    { value: 'celeste', label: 'Celeste' },
    { value: 'stardew-valley', label: 'Stardew Valley' },
  ];

  readonly searchGames = (query: string): readonly SelectOption[] => {
    const normalizedQuery = query.trim().toLowerCase();

    return this.games.filter((game) => game.label.toLowerCase().includes(normalizedQuery));
  };

  readonly onGameSelected = (option: SelectOption) => {
    console.log(option.value);
    
  };
}
