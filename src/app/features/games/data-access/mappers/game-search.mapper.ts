import type { GameSearchResponse } from '../../../../shared/api/generated/model/gameSearchResponse';
import type { GameSearchResult } from '../../domain/game-search-result';

function parseNullableDate(value: string | undefined): Date | null {
  if (value === undefined) {
    return null;
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/**
 * Maps a generated `GameSearchResponse` DTO to the frontend domain
 * `GameSearchResult`.
 *
 * @throws Error when the response lacks an `externalId` or a non-blank `name`.
 */
export function mapGameSearchResponseToSearchResult(
  response: GameSearchResponse,
): GameSearchResult {
  if (response.externalId === undefined) {
    throw new Error('Game search response is missing an externalId.');
  }

  if (response.name === undefined || response.name.trim() === '') {
    throw new Error(
      `Game search response with externalId ${response.externalId} is missing a name.`,
    );
  }

  return {
    externalId: response.externalId,
    name: response.name,
    summary: response.summary ?? '',
    coverUrl: response.coverUrl ?? '',
    firstReleaseDate: parseNullableDate(response.firstReleaseDate),
    rating: response.rating ?? null,
    platforms: response.platforms ?? [],
    genres: response.genres ?? [],
    screenshotUrls: response.screenshotUrls ?? [],
  };
}
