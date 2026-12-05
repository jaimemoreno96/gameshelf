import { TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { GameApiService } from '../../games/data-access/services/game-api.service';
import type { GameResponse } from '../../../shared/api/generated/model/gameResponse';
import type { BacklogGameStatus } from '../domain/backlog-columns';
import { BacklogStore } from './backlog-store';

describe('BacklogStore', () => {
  let findAllCalls: Subject<GameResponse[]>[];
  let store: InstanceType<typeof BacklogStore>;

  beforeEach(() => {
    findAllCalls = [];

    const mockApi = {
      findAll: () => {
        const subject = new Subject<GameResponse[]>();
        findAllCalls.push(subject);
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

});
