import { Component, input, signal } from '@angular/core';
import { AddGameForm } from '../../../features/games/ui/add-game-form/add-game-form';
import { GsDialog } from '../gs-dialog/gs-dialog';
import { SearchGameForm } from '../search-game-form/search-game-form';

@Component({
  selector: 'gs-navbar',
  styleUrl: './gs-navbar.css',
  templateUrl: './gs-navbar.html',
  imports: [AddGameForm, GsDialog, SearchGameForm],
})
export class GsNavbar {
  readonly userName = input('');
  readonly isAddGameDialogOpen = signal(false);

  openAddGameDialog(): void {
    this.isAddGameDialogOpen.set(true);
  }

  closeAddGameDialog(): void {
    this.isAddGameDialogOpen.set(false);
  }
}
