import { computed, inject } from '@angular/core';
import {
  patchState,
  signalStore,
  withComputed,
  withMethods,
  withState,
} from '@ngrx/signals';
import { rxMethod } from '@ngrx/signals/rxjs-interop';
import { EMPTY, catchError, defer, finalize, map, pipe, switchMap, tap } from 'rxjs';
import { GameApiService } from '../../games/data-access/services/game-api.service';
import { mapGameResponseToGame } from '../../games/data-access/mappers/game.mapper';
import { mapGameSearchResponseToSearchResult } from '../../games/data-access/mappers/game-search.mapper';
import { mapGamesToLocalBacklog } from '../data-access/mappers/backlog-game.mapper';
import { BACKLOG_COLUMNS, type BacklogGameStatus } from '../domain/backlog-columns';
import type { BacklogGame } from '../domain/backlog-game';
import type { GameSearchResult } from '../../games/domain/game-search-result';

type BacklogState = {
  backlogItems: BacklogGame[];
  isLoading: boolean;
  error: string | null;
  searchResults: GameSearchResult[];
  isSearching: boolean;
  searchError: string | null;
};

const initialState: BacklogState = {
  backlogItems: [],
  isLoading: false,
  error: null,
  searchResults: [],
  isSearching: false,
  searchError: null,
};

export const BacklogStore = signalStore(
  withState(initialState),
  withComputed(({ backlogItems }) => ({
    gamesByStatus: computed<Record<BacklogGameStatus, BacklogGame[]>>(() => {
      const grouped: Record<BacklogGameStatus, BacklogGame[]> = {
        backlog: [],
        playing: [],
        'on-hold': [],
        completed: [],
        dropped: [],
      };

      for (const item of backlogItems()) {
        grouped[item.status].push(item);
      }

      for (const status of BACKLOG_COLUMNS) {
        grouped[status] = [...grouped[status]].sort((a, b) => a.position - b.position);
      }

      return grouped;
    }),
    count: computed(() => backlogItems().length),
  })),
  withMethods((store, gameApi = inject(GameApiService)) => ({
    /**
     * Loads the game catalog and turns it into local backlog items.
     *
     * NOTE: every successful load recreates the local board from the catalog,
     * discarding any local moves and resetting each item to the `backlog`
     * column with default priority, order, and timestamps. On failure it keeps
     * the current items and surfaces an error message.
     */
    loadGames: rxMethod<void>(
      pipe(
        switchMap(() => {
          patchState(store, { isLoading: true, error: null });

          return defer(() => gameApi.findAll()).pipe(
            map((responses) => responses.map(mapGameResponseToGame)),
            map((games) => mapGamesToLocalBacklog(games)),
            tap((backlogItems) => patchState(store, { backlogItems })),
            catchError(() => {
              patchState(store, { error: 'Could not load games.' });
              return EMPTY;
            }),
            finalize(() => patchState(store, { isLoading: false })),
          );
        }),
      ),
    ),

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

    /**
     * Moves a backlog item to a target column and position.
     *
     * This is a local, immutable update: the backend has no backlog or move
     * endpoint yet, so there is no persistence or rollback to perform. When a
     * backlog API exists, persistence and a concurrency-aware rollback strategy
     * should be added here.
     *
     * @param gameId The id of the backlog item to move.
     * @param targetStatus The destination column.
     * @param position The zero-based insertion index in the target column.
     */
    moveGame(gameId: string, targetStatus: BacklogGameStatus, position: number): void {
      if (store.isLoading()) {
        return;
      }

      if (!Number.isInteger(position)) {
        return;
      }

      if (!(BACKLOG_COLUMNS as readonly string[]).includes(targetStatus)) {
        return;
      }

      const items = store.backlogItems();
      const current = items.find((item) => item.id === gameId);

      if (!current) {
        return;
      }

      const sourceStatus = current.status;

      const grouped: Record<BacklogGameStatus, BacklogGame[]> = {
        backlog: [],
        playing: [],
        'on-hold': [],
        completed: [],
        dropped: [],
      };

      for (const item of items) {
        if (item.id === gameId) {
          continue;
        }
        grouped[item.status].push(item);
      }

      const targetList = grouped[targetStatus];
      const clamped = Math.min(Math.max(position, 0), targetList.length);
      const moved: BacklogGame = {
        ...current,
        status: targetStatus,
        position: clamped,
        updatedAt: new Date().toISOString(),
      };
      targetList.splice(clamped, 0, moved);

      const affected = new Set<BacklogGameStatus>([sourceStatus, targetStatus]);
      const next: BacklogGame[] = [];

      for (const status of BACKLOG_COLUMNS) {
        const list = grouped[status];

        if (affected.has(status)) {
          for (let index = 0; index < list.length; index++) {
            const item = list[index];
            next.push(item.position === index ? item : { ...item, position: index });
          }
        } else {
          next.push(...list);
        }
      }

      patchState(store, { backlogItems: next });
    },
  })),
);
