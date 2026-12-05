import { mapGameResponseToGame } from './game.mapper';
import type { GameResponse } from '../../../../shared/api/generated/model/gameResponse';

describe('mapGameResponseToGame', () => {
  it('should map a full response', () => {
    const response: GameResponse = {
      id: 7,
      title: 'Hollow Knight',
      description: 'A metroidvania',
      coverImageUrl: 'https://example.com/cover.jpg',
      releaseDate: '2017-02-24',
      genres: ['Metroidvania'],
      screenshotUrls: ['https://example.com/screenshot.jpg'],
    };

    const game = mapGameResponseToGame(response);

    expect(game).toEqual({
      id: '7',
      title: 'Hollow Knight',
      description: 'A metroidvania',
      coverImageUrl: 'https://example.com/cover.jpg',
      releaseDate: new Date('2017-02-24'),
      platforms: [],
      genres: ['Metroidvania'],
      screenshotUrls: ['https://example.com/screenshot.jpg'],
    });
  });

  it('should throw when id is missing', () => {
    expect(() => mapGameResponseToGame({ title: 'Celeste' })).toThrow(/missing an id/);
  });

  it('should throw when title is missing', () => {
    expect(() => mapGameResponseToGame({ id: 1 })).toThrow(/missing a title/);
  });

  it('should throw when title is blank', () => {
    expect(() => mapGameResponseToGame({ id: 1, title: '   ' })).toThrow(/missing a title/);
  });

  it('should default missing description and cover to empty strings', () => {
    const game = mapGameResponseToGame({ id: 1, title: 'Celeste' });

    expect(game.description).toBe('');
    expect(game.coverImageUrl).toBe('');
  });

  it('should fall back to epoch for a missing release date', () => {
    const game = mapGameResponseToGame({ id: 1, title: 'Celeste' });

    expect(game.releaseDate).toEqual(new Date(0));
  });

  it('should fall back to epoch for an invalid release date', () => {
    const game = mapGameResponseToGame({ id: 1, title: 'Celeste', releaseDate: 'not-a-date' });

    expect(game.releaseDate).toEqual(new Date(0));
  });
});
