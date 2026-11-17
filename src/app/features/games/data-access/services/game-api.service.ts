import { Service, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import type { Observable } from 'rxjs';
import type { CreateGameRequest } from '../../../../shared/api/generated/model/createGameRequest';
import type { GameResponse } from '../../../../shared/api/generated/model/gameResponse';
import type { GameSearchResponse } from '../../../../shared/api/generated/model/gameSearchResponse';

@Service()
export class GameApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = '/api/v1/games';

  /**
   * Retrieves all games.
   * Endpoint: GET /api/v1/games.
   * @returns An observable emitting the list of games.
   */
  findAll(): Observable<GameResponse[]> {
    return this.http.get<GameResponse[]>(this.baseUrl);
  }

  /**
   * Creates a new game.
   * Endpoint: POST /api/v1/games.
   * @param request The game data to create.
   * @returns An observable emitting the created game.
   */
  create(request: CreateGameRequest): Observable<GameResponse> {
    return this.http.post<GameResponse>(this.baseUrl, request);
  }

  /**
   * Retrieves a game by its id.
   * Endpoint: GET /api/v1/games/{id}.
   * @param id The id of the game to retrieve.
   * @returns An observable emitting the requested game.
   */
  findById(id: number): Observable<GameResponse> {
    return this.http.get<GameResponse>(`${this.baseUrl}/${id}`);
  }

  /**
   * Searches games by a query string.
   * Endpoint: GET /api/v1/games/search.
   * @param query The search term.
   * @param limit Optional maximum number of results; the backend defaults to 20 when omitted.
   * @returns An observable emitting the matching games.
   */
  search(query: string, limit?: number): Observable<GameSearchResponse[]> {
    let params = new HttpParams().set('query', query);

    if (limit !== undefined) {
      params = params.set('limit', limit);
    }

    return this.http.get<GameSearchResponse[]>(`${this.baseUrl}/search`, { params });
  }
}
