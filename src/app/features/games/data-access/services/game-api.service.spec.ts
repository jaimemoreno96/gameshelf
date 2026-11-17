import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { CreateGameRequest } from '../../../../shared/api/generated/model/createGameRequest';
import type { GameResponse } from '../../../../shared/api/generated/model/gameResponse';
import type { GameSearchResponse } from '../../../../shared/api/generated/model/gameSearchResponse';
import { GameApiService } from './game-api.service';

describe('GameApiService', () => {
  let service: GameApiService;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });

    service = TestBed.inject(GameApiService);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  it('should retrieve all games via GET /api/v1/games', () => {
    const expected: GameResponse[] = [{ id: 1, title: 'Hollow Knight' }];

    service.findAll().subscribe((games) => {
      expect(games).toEqual(expected);
    });

    const request = httpTesting.expectOne('/api/v1/games');
    expect(request.request.method).toBe('GET');
    request.flush(expected);
  });

  it('should create a game via POST /api/v1/games', () => {
    const body: CreateGameRequest = { title: 'Celeste', releaseDate: '2018-01-25' };
    const response: GameResponse = { id: 2, title: 'Celeste' };

    service.create(body).subscribe((game) => {
      expect(game).toEqual(response);
    });

    const request = httpTesting.expectOne('/api/v1/games');
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual(body);
    request.flush(response, { status: 201, statusText: 'Created' });
  });

  it('should retrieve a game by id via GET /api/v1/games/{id}', () => {
    const expected: GameResponse = { id: 3, title: 'Stardew Valley' };

    service.findById(3).subscribe((game) => {
      expect(game).toEqual(expected);
    });

    const request = httpTesting.expectOne('/api/v1/games/3');
    expect(request.request.method).toBe('GET');
    request.flush(expected);
  });

  it('should search games with a required query and no limit', () => {
    const expected: GameSearchResponse[] = [{ externalId: 10, name: 'Hollow Knight' }];

    service.search('hollow').subscribe((results) => {
      expect(results).toEqual(expected);
    });

    const request = httpTesting.expectOne('/api/v1/games/search?query=hollow');
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('query')).toBe('hollow');
    expect(request.request.params.get('limit')).toBeNull();
    request.flush(expected);
  });

  it('should search games with a limit when provided', () => {
    const expected: GameSearchResponse[] = [{ externalId: 10, name: 'Hollow Knight' }];

    service.search('hollow', 5).subscribe((results) => {
      expect(results).toEqual(expected);
    });

    const request = httpTesting.expectOne('/api/v1/games/search?query=hollow&limit=5');
    expect(request.request.method).toBe('GET');
    expect(request.request.params.get('query')).toBe('hollow');
    expect(request.request.params.get('limit')).toBe('5');
    request.flush(expected);
  });

  it('should propagate an error response to the subscriber', () => {
    let error: HttpErrorResponse | undefined;

    service.findAll().subscribe({
      error: (err: HttpErrorResponse) => {
        error = err;
      },
    });

    const request = httpTesting.expectOne('/api/v1/games');
    request.flush('Not found', { status: 404, statusText: 'Not Found' });

    expect(error?.status).toBe(404);
  });
});
