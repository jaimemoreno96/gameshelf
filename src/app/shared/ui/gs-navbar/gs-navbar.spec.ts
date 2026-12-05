import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GsNavbar } from './gs-navbar';

describe('GsNavbar', () => {
  let component: GsNavbar;
  let fixture: ComponentFixture<GsNavbar>;
  let httpTesting: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GsNavbar],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    fixture = TestBed.createComponent(GsNavbar);
    component = fixture.componentInstance;
    httpTesting = TestBed.inject(HttpTestingController);
    fixture.componentRef.setInput('userName', 'player');
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function panel(): HTMLElement | null {
    return (fixture.nativeElement as HTMLElement).querySelector(
      'section[role="dialog"]',
    );
  }

  function button(text: string): HTMLButtonElement | undefined {
    return Array.from(
      (fixture.nativeElement.querySelectorAll('button') ??
        []) as NodeListOf<HTMLButtonElement>,
    ).find((candidate) => candidate.textContent?.trim() === text);
  }

  function openDialog(): void {
    button('+ Add game')?.click();
    fixture.detectChanges();
  }

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should render the GameShelf heading, welcome text and game search', () => {
    const element = fixture.nativeElement as HTMLElement;

    expect(element.querySelector('h1')?.textContent?.trim()).toBe('GameShelf');
    expect(element.textContent).toContain('Welcome, player!');
    expect(element.querySelector('app-search-game-form')).not.toBeNull();
    expect(element.querySelector('#navbar-game-search')).not.toBeNull();
  });

  it('should open the Add Game dialog with the add game form', () => {
    expect(panel()).toBeNull();

    openDialog();

    expect(panel()).not.toBeNull();
    expect(panel()?.textContent).toContain('Add Game');
    expect(panel()?.querySelector('app-add-game-form')).not.toBeNull();
  });

  it('should close the dialog when the form requests it from Cancel', () => {
    openDialog();
    const cancel = Array.from(
      (panel()?.querySelectorAll('[dialog-footer] button') ??
        []) as NodeListOf<HTMLButtonElement>,
    ).find((candidate) => candidate.textContent?.trim() === 'Cancel');

    cancel?.click();
    fixture.detectChanges();

    expect(component.isAddGameDialogOpen()).toBe(false);
    expect(panel()).toBeNull();
  });

  it('should close the dialog when the form requests it from Save', () => {
    openDialog();
    const save = Array.from(
      (panel()?.querySelectorAll('[dialog-footer] button') ??
        []) as NodeListOf<HTMLButtonElement>,
    ).find((candidate) => candidate.textContent?.trim() === 'Save');

    save?.click();
    fixture.detectChanges();

    expect(component.isAddGameDialogOpen()).toBe(false);
    expect(panel()).toBeNull();
  });

  it('should close the dialog on Escape', () => {
    openDialog();

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();

    expect(component.isAddGameDialogOpen()).toBe(false);
  });

  it('should keep the dialog open when Escape only closes the autocomplete list', () => {
    vi.useFakeTimers();
    openDialog();

    const searchInput = Array.from(
      fixture.nativeElement.querySelectorAll('input') as NodeListOf<HTMLInputElement>,
    ).find((candidate) => candidate.id === 'game-title');
    expect(searchInput).toBeDefined();

    searchInput!.value = 'cel';
    searchInput!.dispatchEvent(new Event('input', { bubbles: true }));
    vi.advanceTimersByTime(500);

    httpTesting
      .expectOne('/api/v1/games/search?query=cel')
      .flush([{ externalId: 20, name: 'Celeste' }]);
    fixture.detectChanges();
    TestBed.flushEffects();
    fixture.detectChanges();

    expect(searchInput!.getAttribute('aria-expanded')).toBe('true');

    const escape = new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    });
    searchInput!.dispatchEvent(escape);
    fixture.detectChanges();

    expect(escape.defaultPrevented).toBe(true);
    expect(component.isAddGameDialogOpen()).toBe(true);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();

    expect(component.isAddGameDialogOpen()).toBe(false);
  });
});
