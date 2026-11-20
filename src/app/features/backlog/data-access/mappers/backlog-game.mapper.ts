import type { Game } from '../../../games/domain/game';
import type { BacklogGame } from '../../domain/backlog-game';

/**
 * Maps a catalog of games into local backlog items.
 *
 * TEMPORARY: the games endpoint does not expose backlog membership, status,
 * ordering, or timestamps, so these items use local, catalog-derived defaults
 * and are not persisted backend backlog records.
 *
 * @throws Error when the input contains duplicate game ids.
 */
export function mapGamesToLocalBacklog(games: Game[]): BacklogGame[] {
  const seenIds = new Set<string>();
  const now = new Date().toISOString();

  return games.map((game, position) => {
    if (seenIds.has(game.id)) {
      throw new Error(`Duplicate game id: ${game.id}.`);
    }
    seenIds.add(game.id);

    return {
      id: game.id,
      backlogId: 'local',
      game,
      status: 'backlog',
      priority: 'medium',
      position,
      createdAt: now,
      updatedAt: now,
    };
  });
}
