import { patchState, signalStore, withComputed, withMethods, withState } from '@ngrx/signals';
import { GameSearchResult } from '../domain/game-search-result';
import { GameApiService } from '../data-access/services/game-api.service';
import { inject } from '@angular/core';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { catchError, defer, EMPTY, finalize, map, pipe, switchMap, tap } from 'rxjs';
import { mapGameSearchResponseToSearchResult } from '../data-access/mappers/game-search.mapper';
import { Game } from '../domain/game';
import { mapGameResponseToGame } from '../data-access/mappers/game.mapper';

type GamesState = {
  isLoading: boolean;
  error: string | null;
  searchResults: GameSearchResult[];
  isSearching: boolean;
  searchError: string | null;
  selectedGames: Game[];
};

const initialState: GamesState = {
  isLoading: false,
  error: null,
  searchResults: [],
  isSearching: false,
  searchError: null,
  selectedGames: [],
};

export const GamesStore = signalStore(
  withState(initialState),
  withMethods((store, gameApi = inject(GameApiService)) => ({
    /**
     * Searches the game catalog for games matching a query.
     *
     * On failure it keeps the previous results and surfaces an error message.
     * A successful empty response replaces the results with an empty list.
     *
     * @param query The search term.
     * @param limit Optional maximum number of results; the backend defaults to
     * 20 when omitted.
     */
    searchGames: rxMethod<{ query: string; limit?: number }>(
      pipe(
        switchMap(({ query, limit }) => {
          if (query.trim() === '') {
            patchState(store, { searchResults: [], searchError: null, isSearching: false });
            return EMPTY;
          }

          patchState(store, { isSearching: true, searchError: null });

          return defer(() => gameApi.search(query, limit)).pipe(
            map((responses) => responses.map(mapGameSearchResponseToSearchResult)),
            tap((searchResults) => patchState(store, { searchResults })),
            catchError(() => {
              patchState(store, { searchError: 'Could not search games.' });
              return EMPTY;
            }),
            finalize(() => patchState(store, { isSearching: false })),
          );
        }),
      ),
    ),
    findGameById: rxMethod<{ id: number }>(
      pipe(
        switchMap(({ id }) => {
          patchState(store, { isLoading: true, error: null });

          return defer(() => gameApi.findById(id)).pipe(
            map((response) => mapGameResponseToGame(response)),
            tap((game) => {
              const selectedGames = store.selectedGames();
              if (!selectedGames.some((g) => g.id === game.id)) {
                patchState(store, { selectedGames: [...selectedGames, game] });
              }
            }),
            catchError(() => {
              patchState(store, { error: `Could not find game with id ${id}.` });
              return EMPTY;
            }),
            finalize(() => patchState(store, { isLoading: false })),
          );
        }),
      ),
    ),
  })),
);
