import type { Game } from '../../domain/game';
import type { GameResponse } from '../../../../shared/api/generated/model/gameResponse';

function parseReleaseDate(value: string | undefined): Date {
  if (value === undefined) {
    return new Date(0);
  }

  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? new Date(0) : date;
}

/**
 * Maps a generated `GameResponse` DTO to the frontend domain `Game`.
 *
 * @throws Error when the response lacks a usable `id` or `title`.
 */
export function mapGameResponseToGame(response: GameResponse): Game {
  if (response.id === undefined) {
    throw new Error('Game response is missing an id.');
  }

  if (response.title === undefined || response.title.trim() === '') {
    throw new Error(`Game response with id ${response.id} is missing a title.`);
  }

  return {
    id: String(response.id),
    title: response.title,
    description: response.description ?? '',
    coverImageUrl: response.coverImageUrl ?? '',
    // `new Date(0)` denotes an unknown release date when the DTO omits it or
    // provides an invalid value.
    releaseDate: parseReleaseDate(response.releaseDate),
    platforms: response.platforms ?? [],
    genres: response.genres ?? [],
    screenshotUrls: response.screenshotUrls ?? [],
  };
}
