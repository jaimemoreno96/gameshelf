import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GameSearchResponse } from '../../../shared/api/generated/model/gameSearchResponse';
import { SearchGameForm } from './search-game-form';

describe('SearchGameForm', () => {
  let component: SearchGameForm;
  let fixture: ComponentFixture<SearchGameForm>;
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SearchGameForm],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(SearchGameForm);
    component = fixture.componentInstance;
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    httpTesting.verify();
  });

  function input(): HTMLInputElement {
    return fixture.nativeElement.querySelector(
      '#navbar-game-search',
    ) as HTMLInputElement;
  }

  function options(): HTMLLIElement[] {
    return Array.from(
      (fixture.nativeElement.querySelectorAll(
        'li[role="option"]',
      ) ?? []) as NodeListOf<HTMLLIElement>,
    );
  }

  function flush(): void {
    fixture.detectChanges();
    TestBed.flushEffects();
    fixture.detectChanges();
  }

  function search(query: string, results: GameSearchResponse[]): void {
    vi.useFakeTimers();
    fixture.detectChanges();

    const searchInput = input();
    searchInput.value = query;
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    vi.advanceTimersByTime(500);

    const request = httpTesting.expectOne('/api/v1/games/search?query=' + query);
    request.flush(results);
    flush();
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render an accessible label associated with the search input', () => {
    fixture.detectChanges();
    const label = fixture.nativeElement.querySelector('label') as HTMLLabelElement;

    expect(label?.getAttribute('for')).toBe('navbar-game-search');
    expect(label?.textContent?.trim()).toContain('Search games');
  });

  it('should search games and map the results to options', () => {
    search('cel', [
      { externalId: 20, name: 'Celeste', firstReleaseDate: '2018-01-25' },
      { externalId: 1, name: 'Myst' },
    ]);

    expect(options().map((option) => option.textContent?.trim())).toEqual([
      'Celeste (2018)',
      'Myst (N/A)',
    ]);
  });

  it('should log the selected game without fetching it', () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    search('cel', [{ externalId: 20, name: 'Celeste' }]);

    options()[0].click();
    fixture.detectChanges();

    expect(log).toHaveBeenCalledWith('Selected game:', {
      value: '20',
      label: 'Celeste (N/A)',
    });
    expect(component.searchForm.get('query')?.value).toBe('20');
    httpTesting.expectNone('/api/v1/games/20');
  });

  it('should surface a search error instead of results', () => {
    vi.useFakeTimers();
    fixture.detectChanges();

    input().value = 'cel';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    vi.advanceTimersByTime(500);

    httpTesting
      .expectOne('/api/v1/games/search?query=cel')
      .flush('boom', { status: 500, statusText: 'Server Error' });
    flush();

    const alert = fixture.nativeElement.querySelector(
      '[role="alert"]',
    ) as HTMLElement | null;

    expect(alert?.textContent?.trim()).toBe('Could not search games.');
    expect(options()).toHaveLength(0);
  });

  it('should hide previous results when a new search fails', () => {
    search('cel', [{ externalId: 20, name: 'Celeste' }]);
    expect(options()).toHaveLength(1);

    const searchInput = input();
    searchInput.value = 'halo';
    searchInput.dispatchEvent(new Event('input', { bubbles: true }));
    vi.advanceTimersByTime(500);

    httpTesting
      .expectOne('/api/v1/games/search?query=halo')
      .flush('boom', { status: 500, statusText: 'Server Error' });
    flush();

    const listbox = fixture.nativeElement.querySelector(
      'ul[role="listbox"]',
    ) as HTMLElement;
    const alert = fixture.nativeElement.querySelector(
      '[role="alert"]',
    ) as HTMLElement | null;

    expect(listbox.hidden).toBe(true);
    expect(alert?.textContent?.trim()).toBe('Could not search games.');
  });

  it('should prevent the form from submitting and navigating', () => {
    fixture.detectChanges();
    const form = fixture.nativeElement.querySelector('form') as HTMLFormElement;
    const submit = new Event('submit', { bubbles: true, cancelable: true });

    form.dispatchEvent(submit);

    expect(submit.defaultPrevented).toBe(true);
  });
});
