import { signalStore, withState } from '@ngrx/signals';
import { BacklogGameItem } from '../ui/backlog-game-item/backlog-game-item';

type BacklogState = {
  backlogItems: BacklogGameItem[];
  isLoading: boolean;
  error: string | null;
};

const initialState: BacklogState = {
  backlogItems: [],
  isLoading: false,
  error: null,
};

export const BacklogStore = signalStore(withState(initialState));
