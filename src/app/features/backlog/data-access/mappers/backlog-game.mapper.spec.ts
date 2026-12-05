import { mapGamesToLocalBacklog } from './backlog-game.mapper';
import type { Game } from '../../../games/domain/game';

function makeGame(id: string, title: string): Game {
  return {
    id,
    title,
    description: '',
    coverImageUrl: '',
    releaseDate: new Date(0),
    platforms: [],
    genres: [],
    screenshotUrls: [],
  };
}

describe('mapGamesToLocalBacklog', () => {
  it('should return an empty array for empty input', () => {
    expect(mapGamesToLocalBacklog([])).toEqual([]);
  });

  it('should apply local defaults and positional order', () => {
    const items = mapGamesToLocalBacklog([makeGame('a', 'A'), makeGame('b', 'B')]);

    expect(items).toHaveLength(2);
    expect(items[0].id).toBe('a');
    expect(items[0].backlogId).toBe('local');
    expect(items[0].status).toBe('backlog');
    expect(items[0].priority).toBe('medium');
    expect(items[0].position).toBe(0);
    expect(items[1].position).toBe(1);
  });

  it('should use a single shared timestamp for createdAt and updatedAt', () => {
    const items = mapGamesToLocalBacklog([makeGame('a', 'A'), makeGame('b', 'B')]);

    expect(items[0].createdAt).toBe(items[0].updatedAt);
    expect(items[0].createdAt).toBe(items[1].createdAt);
  });

  it('should throw on duplicate ids', () => {
    expect(() => mapGamesToLocalBacklog([makeGame('a', 'A'), makeGame('a', 'B')])).toThrow(
      /Duplicate game id/,
    );
  });
});
