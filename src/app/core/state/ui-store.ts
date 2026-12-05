import { patchState, signalStore, withState, withMethods } from '@ngrx/signals';

interface UiState {
  sidebarOpen: boolean;
  openAddGameDialog: boolean;
  theme: 'light' | 'dark';
}

const initialState: UiState = {
  sidebarOpen: true,
  openAddGameDialog: false,
  theme: 'dark',
};

export const UiStore = signalStore(
  { providedIn: 'root' },
  withState(initialState),
  withMethods((store) => ({
    toggleSidebar(): void {
      patchState(store, {
        sidebarOpen: !store.sidebarOpen(),
      });
    },

    setTheme(theme: UiState['theme']): void {
      patchState(store, { theme });
    },

    toggleAddGameDialog(): void {
      patchState(store, {
        openAddGameDialog: !store.openAddGameDialog(),
      });
    }
  })),
);
