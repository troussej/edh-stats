import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter } from '@angular/router';
import { Commander } from 'app/models/game.model';
import { SettingsService } from 'app/services/settings.service';
import { StatsService } from 'app/services/stats.service';
import { DeckChanges } from './deck-changes';

describe('DeckChanges', () => {
  let fixture: ComponentFixture<DeckChanges>;
  const commanders = signal<Record<string, Commander>>({});
  const currentYear = signal(2026);

  beforeEach(async () => {
    commanders.set({
      Created: new Commander('Created', '2', '', ['Created theme'], '', 2026),
      Deleted: new Commander('Deleted', '3', '', ['Deleted theme'], '', 2020, 2025),
      DeletedThisYear: new Commander('Deleted this year', '2', '', [], '', 2020, 2026),
      CreatedLastYear: new Commander('Created last year', '2', '', [], '', 2025),
    });

    await TestBed.configureTestingModule({
      imports: [DeckChanges],
      providers: [
        provideRouter([]),
        { provide: StatsService, useValue: { commanders } },
        {
          provide: SettingsService,
          useValue: {
            currentYear,
            filterCommandersByBracket: () => () => true,
            filterCommandersByName: () => () => true,
          },
        },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(DeckChanges);
    fixture.detectChanges();
  });

  it('shows decks created this year and decks deleted the year before', () => {
    expect(fixture.componentInstance.createdDecks().map(commander => commander.commander))
      .toEqual(['Created']);
    expect(fixture.componentInstance.deletedDecks().map(commander => commander.commander))
      .toEqual(['Deleted']);
    const element = fixture.nativeElement as HTMLElement;
    expect(element.querySelector('#created-decks-title')?.textContent?.trim()).toBe('Nouveaux decks');
    expect(element.querySelector('#deleted-decks-title')?.textContent?.trim()).toBe('Decks supprimés');
    const sections = element.querySelectorAll('section');
    expect(sections[0].querySelector('app-commander-title')?.parentElement?.classList.contains('flex-row')).toBe(true);
    expect(sections[1].querySelector('app-commander-title')?.parentElement?.classList.contains('flex-row')).toBe(true);
    expect(sections[0].parentElement?.classList.contains('grid-cols-1')).toBe(true);
    expect(sections[0].parentElement?.classList.contains('lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]')).toBe(true);
    const divider = element.querySelector('p-divider');
    expect(divider?.getAttribute('layout')).toBe('vertical');
    expect(divider?.parentElement?.classList.contains('hidden')).toBe(true);
    expect(divider?.parentElement?.classList.contains('lg:flex')).toBe(true);
    const titles = (fixture.nativeElement as HTMLElement).querySelectorAll('app-commander-title');
    expect(titles.length).toBe(2);
    expect(titles[0].textContent).toContain('Created');
    expect(titles[1].textContent).toContain('Deleted');
    expect(titles[0].textContent).not.toContain('Created theme');
    expect(titles[1].textContent).not.toContain('Deleted theme');
  });
});
