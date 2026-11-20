import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { GameApiService } from '../../games/data-access/services/game-api.service';
import type { GameResponse } from '../../../shared/api/generated/model/gameResponse';
import type { GameSearchResponse } from '../../../shared/api/generated/model/gameSearchResponse';
import type { BacklogGameStatus } from '../domain/backlog-columns';
import { BacklogStore } from './backlog-store';

describe('BacklogStore', () => {
  let findAllCalls: Subject<GameResponse[]>[];
  let searchCalls: Subject<GameSearchResponse[]>[];
  let searchArgs: { query: string; limit?: number }[];
  let store: InstanceType<typeof BacklogStore>;

  beforeEach(() => {
    findAllCalls = [];
    searchCalls = [];
    searchArgs = [];

    const mockApi = {
      findAll: () => {
        const subject = new Subject<GameResponse[]>();
        findAllCalls.push(subject);
        return subject;
      },
      search: (query: string, limit?: number) => {
        searchArgs.push({ query, limit });
        const subject = new Subject<GameSearchResponse[]>();
        searchCalls.push(subject);
        return subject;
      },
    };

    TestBed.configureTestingModule({
      providers: [{ provide: GameApiService, useValue: mockApi }, BacklogStore],
    });

    store = TestBed.inject(BacklogStore);
  });

  const gameResponse = (id: number, title: string): GameResponse => ({
    id,
    title,
    description: '',
    coverImageUrl: '',
    releaseDate: '2020-01-01',
  });

  const gameSearchResponse = (externalId: number, name: string): GameSearchResponse => ({
    externalId,
    name,
  });

  const seed = (responses: GameResponse[]): void => {
    store.loadGames();
    const call = findAllCalls[findAllCalls.length - 1];
    call.next(responses);
    call.complete();
  };

  it('should expose an empty initial state', () => {
    expect(store.backlogItems()).toEqual([]);
    expect(store.isLoading()).toBe(false);
    expect(store.error()).toBeNull();
    expect(store.count()).toBe(0);
  });

  it('should load games and populate mapped backlog items', () => {
    store.loadGames();

    expect(store.isLoading()).toBe(true);
    expect(store.error()).toBeNull();

    findAllCalls[0].next([gameResponse(1, 'Hollow Knight'), gameResponse(2, 'Celeste')]);
    findAllCalls[0].complete();

    expect(store.isLoading()).toBe(false);
    expect(store.count()).toBe(2);
    expect(store.backlogItems()[0].game.title).toBe('Hollow Knight');
    expect(store.backlogItems()[0].status).toBe('backlog');
    expect(store.backlogItems()[0].position).toBe(0);
  });

  it('should set error and preserve items on load failure', () => {
    seed([gameResponse(1, 'Hollow Knight')]);
    expect(store.count()).toBe(1);

    store.loadGames();
    findAllCalls[1].error(new Error('network down'));

    expect(store.isLoading()).toBe(false);
    expect(store.error()).toBe('Could not load games.');
    expect(store.count()).toBe(1);
  });

  it('should keep loading true for the newest request when an earlier request is cancelled', () => {
    store.loadGames();
    store.loadGames();

    expect(store.isLoading()).toBe(true);

    findAllCalls[1].next([gameResponse(1, 'Hollow Knight')]);
    findAllCalls[1].complete();

    expect(store.isLoading()).toBe(false);
    expect(store.count()).toBe(1);
  });

  it('should expose games grouped by status', () => {
    seed([gameResponse(1, 'A'), gameResponse(2, 'B')]);

    const grouped = store.gamesByStatus();

    expect(Object.keys(grouped)).toEqual(['backlog', 'playing', 'on-hold', 'completed', 'dropped']);
    expect(grouped.backlog).toHaveLength(2);
    expect(grouped.playing).toEqual([]);
  });

  it('should reorder within the same column immutably', () => {
    seed([gameResponse(1, 'A'), gameResponse(2, 'B'), gameResponse(3, 'C')]);

    store.moveGame('3', 'backlog', 0);

    const backlog = store.gamesByStatus().backlog;
    expect(backlog.map((item) => item.id)).toEqual(['3', '1', '2']);
    expect(backlog.map((item) => item.position)).toEqual([0, 1, 2]);
  });

  it('should move between columns and renumber positions immutably', () => {
    seed([gameResponse(1, 'A'), gameResponse(2, 'B'), gameResponse(3, 'C')]);

    store.moveGame('2', 'playing', 0);

    const backlog = store.gamesByStatus().backlog;
    const playing = store.gamesByStatus().playing;

    expect(backlog.map((item) => item.id)).toEqual(['1', '3']);
    expect(backlog.map((item) => item.position)).toEqual([0, 1]);
    expect(playing.map((item) => item.id)).toEqual(['2']);
    expect(playing[0].status).toBe('playing');
    expect(playing[0].position).toBe(0);
  });

  it('should not mutate existing items and reuse unchanged references', () => {
    seed([gameResponse(1, 'A'), gameResponse(2, 'B'), gameResponse(3, 'C')]);
    const before = store.backlogItems();

    store.moveGame('2', 'playing', 0);

    const after = store.backlogItems();
    const item1 = after.find((item) => item.id === '1');
    const item2 = after.find((item) => item.id === '2');
    const item3 = after.find((item) => item.id === '3');

    // An unchanged item keeps its original reference.
    expect(item1).toBe(before.find((item) => item.id === '1'));

    // The moved item is a new object with the updated status.
    expect(item2).not.toBe(before.find((item) => item.id === '2'));
    expect(item2?.status).toBe('playing');

    // A repositioned item is a new object.
    expect(item3).not.toBe(before.find((item) => item.id === '3'));

    // The pre-move array was not mutated in place.
    expect(before.find((item) => item.id === '2')?.status).toBe('backlog');
  });

  it('should ignore moves with an unknown id', () => {
    seed([gameResponse(1, 'A')]);
    const before = store.backlogItems();

    store.moveGame('999', 'playing', 0);

    expect(store.backlogItems()).toEqual(before);
  });

  it('should ignore moves with a non-integer position', () => {
    seed([gameResponse(1, 'A'), gameResponse(2, 'B')]);
    const before = store.backlogItems();

    store.moveGame('1', 'playing', 1.5);

    expect(store.backlogItems()).toEqual(before);
  });

  it('should ignore moves to an unknown status', () => {
    seed([gameResponse(1, 'A')]);
    const before = store.backlogItems();

    store.moveGame('1', 'invalid' as BacklogGameStatus, 0);

    expect(store.backlogItems()).toEqual(before);
  });

  it('should ignore moves while loading', () => {
    seed([gameResponse(1, 'A'), gameResponse(2, 'B')]);

    store.loadGames();
    expect(store.isLoading()).toBe(true);
    const before = store.backlogItems();

    store.moveGame('1', 'playing', 0);

    expect(store.backlogItems()).toEqual(before);
  });

  it('should expose an empty initial search state', () => {
    expect(store.searchResults()).toEqual([]);
    expect(store.isSearching()).toBe(false);
    expect(store.searchError()).toBeNull();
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

  it('should allow moving while a search is pending', () => {
    seed([gameResponse(1, 'A'), gameResponse(2, 'B')]);

    store.searchGames({ query: 'hollow' });
    expect(store.isSearching()).toBe(true);

    store.moveGame('1', 'playing', 0);

    expect(store.gamesByStatus().playing.map((item) => item.id)).toEqual(['1']);
  });
});
