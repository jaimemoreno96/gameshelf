import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { GameApiService } from '../data-access/services/game-api.service';
import type { GameResponse } from '../../../shared/api/generated/model/gameResponse';
import type { GameSearchResponse } from '../../../shared/api/generated/model/gameSearchResponse';
import { GamesStore } from './games-store';

describe('GamesStore', () => {
  let findByIdCalls: Subject<GameResponse>[];
  let findByIdArgs: number[];
  let searchCalls: Subject<GameSearchResponse[]>[];
  let searchArgs: { query: string; limit?: number }[];
  let store: InstanceType<typeof GamesStore>;

  beforeEach(() => {
    findByIdCalls = [];
    findByIdArgs = [];
    searchCalls = [];
    searchArgs = [];

    const mockApi = {
      search: (query: string, limit?: number) => {
        searchArgs.push({ query, limit });
        const subject = new Subject<GameSearchResponse[]>();
        searchCalls.push(subject);
        return subject;
      },
      findById: (id: number) => {
        findByIdArgs.push(id);
        const subject = new Subject<GameResponse>();
        findByIdCalls.push(subject);
        return subject;
      },
    };

    TestBed.configureTestingModule({
      providers: [{ provide: GameApiService, useValue: mockApi }, GamesStore],
    });

    store = TestBed.inject(GamesStore);
  });

  const gameSearchResponse = (externalId: number, name: string): GameSearchResponse => ({
    externalId,
    name,
  });

  const gameResponse = (id: number, title: string): GameResponse => ({
    id,
    title,
    description: '',
    coverImageUrl: '',
    releaseDate: '2020-01-01',
  });

  it('should expose an empty initial state', () => {
    expect(store.searchResults()).toEqual([]);
    expect(store.isSearching()).toBe(false);
    expect(store.searchError()).toBeNull();
    expect(store.selectedGames()).toEqual([]);
    expect(store.isLoading()).toBe(false);
    expect(store.error()).toBeNull();
  });

  it('should search games, forwarding query and limit, and populate results', () => {
    store.searchGames({ query: 'hollow', limit: 5 });

    expect(store.isSearching()).toBe(true);
    expect(store.searchError()).toBeNull();
    expect(searchArgs).toEqual([{ query: 'hollow', limit: 5 }]);

    searchCalls[0].next([gameSearchResponse(10, 'Hollow Knight')]);
    searchCalls[0].complete();

    expect(store.isSearching()).toBe(false);
    expect(store.searchResults()).toHaveLength(1);
    expect(store.searchResults()[0].name).toBe('Hollow Knight');
    expect(store.searchResults()[0].externalId).toBe(10);
  });

  it('should keep previous results and set an error on search failure', () => {
    store.searchGames({ query: 'hollow' });
    searchCalls[0].next([gameSearchResponse(10, 'Hollow Knight')]);
    searchCalls[0].complete();
    expect(store.searchResults()).toHaveLength(1);

    store.searchGames({ query: 'celeste' });
    searchCalls[1].error(new Error('network down'));

    expect(store.isSearching()).toBe(false);
    expect(store.searchError()).toBe('Could not search games.');
    expect(store.searchResults()).toHaveLength(1);
    expect(store.searchResults()[0].name).toBe('Hollow Knight');
  });

  it('should recover after a failed search', () => {
    store.searchGames({ query: 'hollow' });
    searchCalls[0].error(new Error('network down'));
    expect(store.searchError()).toBe('Could not search games.');

    store.searchGames({ query: 'celeste' });
    searchCalls[1].next([gameSearchResponse(20, 'Celeste')]);
    searchCalls[1].complete();

    expect(store.searchError()).toBeNull();
    expect(store.searchResults()[0].name).toBe('Celeste');
  });

  it('should not let a cancelled search overwrite a newer search', () => {
    store.searchGames({ query: 'hollow' });
    store.searchGames({ query: 'celeste' });

    expect(store.isSearching()).toBe(true);

    // The first (cancelled) request emits after cancellation; it must be ignored.
    searchCalls[0].next([gameSearchResponse(10, 'Hollow Knight')]);
    searchCalls[0].complete();

    expect(store.isSearching()).toBe(true);
    expect(store.searchResults()).toEqual([]);

    searchCalls[1].next([gameSearchResponse(20, 'Celeste')]);
    searchCalls[1].complete();

    expect(store.isSearching()).toBe(false);
    expect(store.searchResults()[0].name).toBe('Celeste');
  });

  it('should replace results with an empty list on an empty successful search', () => {
    store.searchGames({ query: 'hollow' });
    searchCalls[0].next([gameSearchResponse(10, 'Hollow Knight')]);
    searchCalls[0].complete();
    expect(store.searchResults()).toHaveLength(1);

    store.searchGames({ query: 'zzzz' });
    searchCalls[1].next([]);
    searchCalls[1].complete();

    expect(store.searchResults()).toEqual([]);
  });

  it('should reset search state without calling the API for an empty or whitespace query', () => {
    store.searchGames({ query: '' });
    store.searchGames({ query: '   ' });

    expect(searchCalls).toHaveLength(0);
    expect(store.isSearching()).toBe(false);
    expect(store.searchError()).toBeNull();
    expect(store.searchResults()).toEqual([]);
  });

  it('should clear previous results when searching with an empty query', () => {
    store.searchGames({ query: 'hollow' });
    searchCalls[0].next([gameSearchResponse(10, 'Hollow Knight')]);
    searchCalls[0].complete();
    expect(store.searchResults()).toHaveLength(1);

    store.searchGames({ query: '' });

    expect(searchCalls).toHaveLength(1);
    expect(store.searchResults()).toEqual([]);
    expect(store.isSearching()).toBe(false);
  });

  it('should cancel a pending search when the query is emptied', () => {
    store.searchGames({ query: 'hollow' });
    expect(store.isSearching()).toBe(true);

    store.searchGames({ query: '' });

    expect(searchCalls).toHaveLength(1);
    expect(store.isSearching()).toBe(false);
    expect(store.searchResults()).toEqual([]);

    // The cancelled request must not repopulate results.
    searchCalls[0].next([gameSearchResponse(10, 'Hollow Knight')]);
    searchCalls[0].complete();
    expect(store.searchResults()).toEqual([]);
  });

  it('should clear a previous search error when the query is emptied', () => {
    store.searchGames({ query: 'hollow' });
    searchCalls[0].error(new Error('network down'));
    expect(store.searchError()).toBe('Could not search games.');

    store.searchGames({ query: '' });

    expect(store.searchError()).toBeNull();
    expect(store.isSearching()).toBe(false);
    expect(store.searchResults()).toEqual([]);
    expect(searchCalls).toHaveLength(1);
  });

  it('should fetch a game by id and add it to the selection', () => {
    store.findGameById({ id: 20 });

    expect(store.isLoading()).toBe(true);
    expect(findByIdArgs).toEqual([20]);

    findByIdCalls[0].next(gameResponse(20, 'Celeste'));
    findByIdCalls[0].complete();

    expect(store.isLoading()).toBe(false);
    expect(store.selectedGames()).toHaveLength(1);
    expect(store.selectedGames()[0].title).toBe('Celeste');
    expect(store.selectedGames()[0].id).toBe('20');
  });

  it('should not select the same game twice', () => {
    store.findGameById({ id: 20 });
    findByIdCalls[0].next(gameResponse(20, 'Celeste'));
    findByIdCalls[0].complete();

    store.findGameById({ id: 20 });
    findByIdCalls[1].next(gameResponse(20, 'Celeste'));
    findByIdCalls[1].complete();

    expect(store.selectedGames()).toHaveLength(1);
  });

  it('should set an error and preserve the selection when a game cannot be fetched', () => {
    store.findGameById({ id: 20 });
    findByIdCalls[0].next(gameResponse(20, 'Celeste'));
    findByIdCalls[0].complete();

    store.findGameById({ id: 99 });
    findByIdCalls[1].error(new Error('not found'));

    expect(store.isLoading()).toBe(false);
    expect(store.error()).toBe('Could not find game with id 99.');
    expect(store.selectedGames()).toHaveLength(1);
  });
});
