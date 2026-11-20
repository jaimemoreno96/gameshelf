import { mapGameSearchResponseToSearchResult } from './game-search.mapper';
import type { GameSearchResponse } from '../../../../shared/api/generated/model/gameSearchResponse';

describe('mapGameSearchResponseToSearchResult', () => {
  it('should map a full valid response', () => {
    const response: GameSearchResponse = {
      externalId: 42,
      name: 'Hollow Knight',
      summary: 'A metroidvania',
      coverUrl: 'https://example.com/cover.jpg',
      firstReleaseDate: '2017-02-24',
      rating: 4.5,
      platforms: ['pc', 'switch'],
      genres: ['metroidvania'],
      screenshotUrls: ['https://example.com/1.jpg'],
    };

    expect(mapGameSearchResponseToSearchResult(response)).toEqual({
      externalId: 42,
      name: 'Hollow Knight',
      summary: 'A metroidvania',
      coverUrl: 'https://example.com/cover.jpg',
      firstReleaseDate: new Date('2017-02-24'),
      rating: 4.5,
      platforms: ['pc', 'switch'],
      genres: ['metroidvania'],
      screenshotUrls: ['https://example.com/1.jpg'],
    });
  });

  it('should throw when externalId is missing', () => {
    expect(() => mapGameSearchResponseToSearchResult({ name: 'Celeste' })).toThrow(
      /missing an externalId/,
    );
  });

  it('should allow an externalId of zero', () => {
    const result = mapGameSearchResponseToSearchResult({ externalId: 0, name: 'Celeste' });

    expect(result.externalId).toBe(0);
  });

  it('should throw when name is blank', () => {
    expect(() =>
      mapGameSearchResponseToSearchResult({ externalId: 1, name: '   ' }),
    ).toThrow(/missing a name/);
  });

  it('should map a missing firstReleaseDate to null', () => {
    const result = mapGameSearchResponseToSearchResult({ externalId: 1, name: 'Celeste' });

    expect(result.firstReleaseDate).toBeNull();
  });

  it('should map an invalid firstReleaseDate to null', () => {
    const result = mapGameSearchResponseToSearchResult({
      externalId: 1,
      name: 'Celeste',
      firstReleaseDate: 'not-a-date',
    });

    expect(result.firstReleaseDate).toBeNull();
  });

  it('should parse a valid firstReleaseDate', () => {
    const result = mapGameSearchResponseToSearchResult({
      externalId: 1,
      name: 'Celeste',
      firstReleaseDate: '2018-01-25',
    });

    expect(result.firstReleaseDate).toEqual(new Date('2018-01-25'));
  });

  it('should default missing strings and arrays', () => {
    const result = mapGameSearchResponseToSearchResult({ externalId: 1, name: 'Celeste' });

    expect(result.summary).toBe('');
    expect(result.coverUrl).toBe('');
    expect(result.platforms).toEqual([]);
    expect(result.genres).toEqual([]);
    expect(result.screenshotUrls).toEqual([]);
  });

  it('should default a missing rating to null', () => {
    const result = mapGameSearchResponseToSearchResult({ externalId: 1, name: 'Celeste' });

    expect(result.rating).toBeNull();
  });
});
