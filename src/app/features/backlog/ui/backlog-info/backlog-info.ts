import { Component, Input } from '@angular/core';
import { GsDialog } from '../../../../shared/ui/gs-dialog/gs-dialog';
import { AddGameForm } from '../../../games/ui/add-game-form/add-game-form';

@Component({
  selector: 'backlog-info',
  styleUrl: './backlog-info.css',
  templateUrl: './backlog-info.html',
  imports: [GsDialog, AddGameForm],
})
export class BacklogInfo {
  @Input() userName: string = '';
  @Input() isAddGameDialogOpen: boolean = false;
}
