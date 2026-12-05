import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Subject } from 'rxjs';
import { vi } from 'vitest';
import { GameApiService } from '../../data-access/services/game-api.service';
import type { GameResponse } from '../../../../shared/api/generated/model/gameResponse';
import type { GameSearchResponse } from '../../../../shared/api/generated/model/gameSearchResponse';
import { AddGameForm } from './add-game-form';

describe('AddGameForm', () => {
  let component: AddGameForm;
  let fixture: ComponentFixture<AddGameForm>;
  let searchCalls: Subject<GameSearchResponse[]>[];
  let searchArgs: { query: string; limit?: number }[];

  beforeEach(async () => {
    searchCalls = [];
    searchArgs = [];

    const mockApi = {
      findAll: () => new Subject<GameResponse[]>(),
      search: (query: string, limit?: number) => {
        searchArgs.push({ query, limit });
        const subject = new Subject<GameSearchResponse[]>();
        searchCalls.push(subject);
        return subject;
      },
    };

    await TestBed.configureTestingModule({
      imports: [AddGameForm],
      providers: [{ provide: GameApiService, useValue: mockApi }],
    }).compileComponents();

    fixture = TestBed.createComponent(AddGameForm);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const gameSearchResponse = (externalId: number, name: string): GameSearchResponse => ({
    externalId,
    name,
  });

  function input(): HTMLInputElement {
    const inputs = fixture.nativeElement.querySelectorAll('input') as NodeListOf<HTMLInputElement>;
    return Array.from(inputs).find((candidate) => candidate.id === 'game-title') as HTMLInputElement;
  }

  function options(): HTMLLIElement[] {
    return Array.from(
      (fixture.nativeElement.querySelectorAll('li[role="option"]') ?? []) as NodeListOf<HTMLLIElement>,
    );
  }

  function flush(): void {
    fixture.detectChanges();
    TestBed.flushEffects();
    fixture.detectChanges();
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should request closing when Cancel is clicked', () => {
    const closeRequested = vi.fn();
    component.closeRequested.subscribe(closeRequested);
    fixture.detectChanges();

    const cancel = Array.from(
      (fixture.nativeElement.querySelectorAll('[dialog-footer] button') ?? []) as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.trim() === 'Cancel');

    cancel?.click();

    expect(closeRequested).toHaveBeenCalledTimes(1);
  });

  it('should request closing when Save is clicked', () => {
    const closeRequested = vi.fn();
    component.closeRequested.subscribe(closeRequested);
    fixture.detectChanges();

    const save = Array.from(
      (fixture.nativeElement.querySelectorAll('[dialog-footer] button') ?? []) as NodeListOf<HTMLButtonElement>,
    ).find((button) => button.textContent?.trim() === 'Save');

    save?.click();

    expect(closeRequested).toHaveBeenCalledTimes(1);
  });

  it('should render the label associated with the autocomplete input', () => {
    fixture.detectChanges();
    const label = fixture.nativeElement.querySelector('label') as HTMLLabelElement;
    expect(label.getAttribute('for')).toBe('game-title');
    expect(label.textContent?.trim()).toContain('Search games');
  });

  it('should search games when typing and select a result by external id', () => {
    vi.useFakeTimers();
    fixture.detectChanges();

    input().value = 'cel';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    vi.advanceTimersByTime(500);

    expect(searchArgs).toHaveLength(1);
    expect(searchArgs[0].query).toBe('cel');

    searchCalls[0].next([gameSearchResponse(20, 'Celeste')]);
    searchCalls[0].complete();
    flush();

    const labels = options().map((option) => option.textContent?.trim());
    expect(labels).toEqual(['Celeste (N/A)']);

    options()[0].click();
    fixture.detectChanges();

    expect(component.addGameForm.get('externalId')?.value).toBe('20');
  });

  it('should clear results without calling the API when the input is emptied', () => {
    vi.useFakeTimers();
    fixture.detectChanges();

    input().value = 'cel';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    vi.advanceTimersByTime(500);
    searchCalls[0].next([gameSearchResponse(20, 'Celeste')]);
    searchCalls[0].complete();
    flush();
    expect(options()).toHaveLength(1);

    input().value = '';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    fixture.detectChanges();

    expect(searchCalls).toHaveLength(1);
    expect(options()).toHaveLength(0);
    expect(component.addGameForm.get('externalId')?.value).toBe('');
  });
});
