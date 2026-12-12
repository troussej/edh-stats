import '@angular/common/locales/global/fr';
import { LOCALE_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Commander, Game, GameResult } from 'app/models/game.model';
import { SettingsService } from 'app/services/settings.service';
import { StatsService } from 'app/services/stats.service';
import { YearRecap } from './year-recap';

describe('YearRecap', () => {
  const games = signal<Game[]>([]);
  const commanders = signal<Record<string, Commander>>({});

  function game(year: number, month: number, lieu: string, deck: string, resultat: GameResult): Game {
    return { year, date: new Date(year, month, 1), lieu, deck, resultat };
  }

  beforeEach(async () => {
    games.set([]);
    commanders.set({
      A: new Commander('A', '2'),
      B: new Commander('B', '3'),
    });
    await TestBed.configureTestingModule({
      imports: [YearRecap],
      providers: [
        { provide: LOCALE_ID, useValue: 'fr-FR' },
        provideRouter([]),
        {
          provide: StatsService,
          useValue: { games, commanders, calcStats: StatsService.prototype.calcStats },
        },
      ],
    }).compileComponents();
  });

  it('summarizes filtered games, tied habits and changes from the previous year', () => {
    games.set([
      game(2026, 0, 'Paris', 'A', GameResult.WIN),
      game(2026, 1, 'Lyon', 'A', GameResult.LOSS),
      game(2026, 1, 'Paris', 'A', GameResult.DNF),
      game(2026, 0, 'Lyon', 'A', GameResult.WIN),
      game(2026, 2, 'Paris', 'B', GameResult.LOSS),
      game(2025, 0, 'Paris', 'A', GameResult.WIN),
      game(2025, 0, 'Lyon', 'A', GameResult.WIN),
      game(2025, 0, 'Lyon', 'B', GameResult.LOSS),
    ]);
    const settings = TestBed.inject(SettingsService);
    settings.currentYear.set(2026);
    settings.commanderName.set('A');
    const fixture = TestBed.createComponent(YearRecap);
    fixture.detectChanges();

    expect(fixture.componentInstance.totals()).toEqual({
      games: 4, wins: 2, losses: 1, dnfs: 1, winrate: 2 / 3 * 100,
    });
    expect(fixture.componentInstance.previous()?.games).toBe(2);
    expect(fixture.componentInstance.busiestMonths()).toEqual([
      { name: 'janvier', count: 2 },
      { name: 'février', count: 2 },
    ]);
    expect(fixture.nativeElement.textContent.replace(/\s+/g, ' ')).toContain('janvier (2 parties), février (2 parties)');
    expect(fixture.nativeElement.textContent).not.toContain('[object Object]');
    expect(fixture.componentInstance.topLocations()).toEqual([
      { name: 'Lyon', count: 2 },
      { name: 'Paris', count: 2 },
    ]);
    expect(fixture.nativeElement.textContent.replace(/\s+/g, ' ')).toContain('Lyon (2 parties), Paris (2 parties)');
    const countLabels = (fixture.nativeElement as HTMLElement).querySelectorAll('dd span.text-muted-color');
    expect([...countLabels].map(label => label.textContent?.trim())).toEqual([
      '(2 parties)', '(2 parties)', '(2 parties)', '(2 parties)',
    ]);
    expect(fixture.nativeElement.textContent).toContain('67 %');
    expect(fixture.nativeElement.textContent).toContain('-33 points');
    expect(fixture.nativeElement.textContent).toContain('+2');

    settings.lieu.set(['Paris']);
    fixture.detectChanges();
    expect(fixture.componentInstance.totals().games).toBe(2);
    expect(fixture.componentInstance.previous()?.games).toBe(1);
    expect(fixture.componentInstance.topLocations()).toEqual([{ name: 'Paris', count: 2 }]);
    expect(fixture.nativeElement.textContent).toContain('janvier (1 partie)');
  });

  it('handles no completed games, missing habits and missing previous-year data', () => {
    games.set([game(2026, 0, '', 'A', GameResult.DNF)]);
    const settings = TestBed.inject(SettingsService);
    settings.currentYear.set(2026);
    const fixture = TestBed.createComponent(YearRecap);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Récapitulatif 2026');
    expect(fixture.nativeElement.textContent).not.toContain('En 2026');
    expect(fixture.componentInstance.totals().winrate).toBeNull();
    expect(fixture.componentInstance.topLocations()).toEqual([]);
    expect(fixture.componentInstance.previous()).toBeNull();
    expect(fixture.nativeElement.textContent).toContain("Données de l'année précédente indisponibles.");

    settings.currentYear.set(2027);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Récapitulatif 2027');
    expect(fixture.componentInstance.totals().games).toBe(0);
    expect(fixture.componentInstance.previous()?.games).toBe(1);
    expect(fixture.nativeElement.textContent).toContain('Aucune partie');
    expect(fixture.nativeElement.textContent).toContain('-1');
  });

  it('displays bracket games and winrates using the active filters', () => {
    commanders.set({
      A: new Commander('A', '2'),
      B: new Commander('B', '3'),
      C: new Commander('C', '3+'),
    });
    games.set([
      game(2026, 0, 'Paris', 'A', GameResult.WIN),
      game(2026, 1, 'Paris', 'A', GameResult.LOSS),
      game(2026, 2, 'Lyon', 'A', GameResult.DNF),
      game(2026, 0, 'Paris', 'B', GameResult.DNF),
      game(2026, 0, 'Lyon', 'C', GameResult.WIN),
      game(2025, 0, 'Paris', 'A', GameResult.WIN),
    ]);
    const settings = TestBed.inject(SettingsService);
    settings.currentYear.set(2026);
    const fixture = TestBed.createComponent(YearRecap);
    fixture.detectChanges();

    const stats = () => fixture.componentInstance.bracketTotals().map(({ games, winrate }) => [games, winrate]);
    expect(stats()).toEqual([[3, 50], [1, null], [1, 100], [0, null]]);
    const sections = (fixture.nativeElement as HTMLElement).querySelectorAll('section[aria-label^="Statistiques B"]');
    expect(sections.length).toBe(4);
    const displayedValues = (section: Element) => [...section.querySelectorAll('dd')]
      .map(value => value.textContent?.trim());
    expect(displayedValues(sections[0])).toEqual(['3', '50 %']);
    expect(displayedValues(sections[1])).toEqual(['1', 'Indisponible']);
    expect(displayedValues(sections[3])).toEqual(['0', 'Indisponible']);

    settings.lieu.set(['Paris']);
    settings.bracketFilter.set(['2', '3']);
    fixture.detectChanges();
    expect(stats()).toEqual([[2, 50], [1, null], [0, null], [0, null]]);
    settings.commanderName.set('B');
    fixture.detectChanges();
    expect(stats()).toEqual([[0, null], [1, null], [0, null], [0, null]]);
    settings.commanderName.set('');
    settings.currentYear.set(2025);
    fixture.detectChanges();
    expect(stats()).toEqual([[1, 100], [0, null], [0, null], [0, null]]);
  });

  it('distinguishes no matching previous games from an unavailable year', () => {
    const invalidDate = game(2026, 0, 'Paris', 'A', GameResult.WIN);
    invalidDate.date = new Date(NaN);
    games.set([invalidDate, game(2025, 0, 'Lyon', 'B', GameResult.WIN)]);
    const settings = TestBed.inject(SettingsService);
    settings.currentYear.set(2026);
    settings.bracketFilter.set(['2']);
    const fixture = TestBed.createComponent(YearRecap);
    fixture.detectChanges();

    expect(fixture.componentInstance.previous()?.games).toBe(0);
    expect(fixture.componentInstance.previous()?.winrate).toBeNull();
    expect(fixture.componentInstance.busiestMonths()).toEqual([]);
    expect(fixture.nativeElement.textContent).toContain('Paris (1 partie)');
    expect(fixture.nativeElement.textContent).toContain('+1');
    expect(fixture.nativeElement.textContent).toContain('Indisponible');
  });

  it('averages over elapsed months for the current year and all months for past years', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 2, 15));
    try {
      games.set([
        game(2026, 0, 'Paris', 'A', GameResult.WIN),
        game(2026, 1, 'Paris', 'A', GameResult.LOSS),
        game(2026, 2, 'Lyon', 'A', GameResult.WIN),
        game(2026, 2, 'Paris', 'A', GameResult.DNF),
        game(2025, 0, 'Paris', 'A', GameResult.WIN),
        game(2025, 1, 'Paris', 'A', GameResult.LOSS),
      ]);
      const settings = TestBed.inject(SettingsService);
      settings.currentYear.set(2026);
      const fixture = TestBed.createComponent(YearRecap);
      fixture.detectChanges();
      const averageText = () => [...(fixture.nativeElement as HTMLElement).querySelectorAll('dt')]
        .find(label => label.textContent?.trim() === 'Parties par mois')
        ?.nextElementSibling?.textContent?.trim();

      expect(fixture.componentInstance.averageGamesPerMonth()).toBe(4 / 3);
      expect(averageText()).toBe('1');
      games.update(current => [...current, game(2026, 2, 'Paris', 'A', GameResult.WIN)]);
      fixture.detectChanges();
      expect(averageText()).toBe('2');
      settings.lieu.set(['Lyon']);
      fixture.detectChanges();
      expect(fixture.componentInstance.averageGamesPerMonth()).toBe(1 / 3);
      expect(averageText()).toBe('0');

      settings.lieu.set([]);
      settings.currentYear.set(2025);
      fixture.detectChanges();
      expect(fixture.componentInstance.averageGamesPerMonth()).toBe(2 / 12);

      settings.currentYear.set(2024);
      fixture.detectChanges();
      expect(fixture.componentInstance.averageGamesPerMonth()).toBe(0);

      settings.currentYear.set(2027);
      fixture.detectChanges();
      expect(fixture.componentInstance.averageGamesPerMonth()).toBeNull();
    } finally {
      vi.useRealTimers();
    }
  });

  it('ranks filtered decks by games and winrate with a three-game minimum', () => {
    commanders.set({
      A: new Commander('A', '2'),
      B: new Commander('B', '2'),
      C: new Commander('C', '2'),
      D: new Commander('D', '2'),
    });
    games.set([
      game(2026, 0, 'Paris', 'A', GameResult.WIN),
      game(2026, 0, 'Paris', 'A', GameResult.LOSS),
      game(2026, 0, 'Paris', 'A', GameResult.LOSS),
      game(2026, 0, 'Paris', 'A', GameResult.DNF),
      game(2026, 1, 'Lyon', 'B', GameResult.WIN),
      game(2026, 1, 'Lyon', 'B', GameResult.WIN),
      game(2026, 1, 'Lyon', 'B', GameResult.DNF),
      game(2026, 2, 'Paris', 'C', GameResult.WIN),
      game(2026, 2, 'Paris', 'C', GameResult.WIN),
      game(2026, 3, 'Paris', 'D', GameResult.DNF),
      game(2026, 3, 'Paris', 'D', GameResult.DNF),
      game(2026, 3, 'Paris', 'D', GameResult.DNF),
      game(2025, 0, 'Paris', 'C', GameResult.WIN),
    ]);
    const settings = TestBed.inject(SettingsService);
    settings.currentYear.set(2026);
    const fixture = TestBed.createComponent(YearRecap);
    fixture.detectChanges();
    const values = (items: { deck: string; value: number }[]) =>
      items.map(item => [item.deck, item.value]);

    expect(values(fixture.componentInstance.mostPlayedDecks())).toEqual([
      ['A', 4], ['B', 3], ['D', 3], ['C', 2],
    ]);
    expect(values(fixture.componentInstance.bestWinrateDecks())).toEqual([
      ['B', 100], ['A', 1 / 3 * 100],
    ]);
    expect(fixture.nativeElement.querySelectorAll('app-podium').length).toBe(10);

    settings.lieu.set(['Paris']);
    fixture.detectChanges();
    expect(values(fixture.componentInstance.mostPlayedDecks())).toEqual([
      ['A', 4], ['D', 3], ['C', 2],
    ]);
    expect(values(fixture.componentInstance.bestWinrateDecks())).toEqual([['A', 1 / 3 * 100]]);
  });

  it('displays two filtered podiums for each bracket', () => {
    commanders.set({
      A: new Commander('A', '2'),
      B: new Commander('B', '3'),
      C: new Commander('C', '3+'),
      D: new Commander('D', '4'),
    });
    games.set([
      ...(['A', 'B', 'C', 'D'].flatMap(deck => [
        game(2026, 0, 'Paris', deck, GameResult.WIN),
        game(2026, 1, 'Paris', deck, GameResult.LOSS),
        game(2026, 2, 'Paris', deck, GameResult.DNF),
      ])),
      game(2025, 0, 'Paris', 'A', GameResult.WIN),
    ]);
    const settings = TestBed.inject(SettingsService);
    settings.currentYear.set(2026);
    const fixture = TestBed.createComponent(YearRecap);
    fixture.detectChanges();

    const brackets = fixture.componentInstance.bracketPodiums();
    expect(brackets.map(bracket => bracket.name)).toEqual(['B2', 'B3', 'B3+', 'B4']);
    expect(brackets.map(bracket => bracket.mostPlayed.map(deck => [deck.deck, deck.value]))).toEqual([
      [['A', 3]], [['B', 3]], [['C', 3]], [['D', 3]],
    ]);
    expect(brackets.map(bracket => bracket.bestWinrate.map(deck => [deck.deck, deck.value]))).toEqual([
      [['A', 50]], [['B', 50]], [['C', 50]], [['D', 50]],
    ]);
    const sections = (fixture.nativeElement as HTMLElement).querySelectorAll('section[aria-label^="Bracket "]');
    expect(sections.length).toBe(4);
    sections.forEach(section => expect(section.querySelectorAll('app-podium').length).toBe(2));
    expect([...fixture.nativeElement.querySelectorAll('h3')].some(heading => heading.textContent?.trim() === 'Decks')).toBe(true);

    const bracketFieldset = (fixture.nativeElement as HTMLElement)
      .querySelector('section[aria-label="Bracket B2"]')?.closest('p-fieldset');
    const toggle = bracketFieldset?.querySelector('[role="button"]') as HTMLButtonElement;
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    toggle.click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('true');

    settings.bracketFilter.set(['3+']);
    settings.lieu.set(['Paris']);
    fixture.detectChanges();
    expect(fixture.componentInstance.bracketPodiums().map(bracket => bracket.mostPlayed.length)).toEqual([0, 0, 1, 0]);
    settings.currentYear.set(2025);
    fixture.detectChanges();
    expect(fixture.componentInstance.bracketPodiums().map(bracket => bracket.bestWinrate.length)).toEqual([0, 0, 0, 0]);
  });

  it('includes B4 decks with fewer than three games only in the B4 winrate podium', () => {
    commanders.set({
      A: new Commander('A', '4'),
      B: new Commander('B', '4'),
      C: new Commander('C', '3'),
      D: new Commander('D', '4'),
    });
    games.set([
      game(2026, 0, 'Paris', 'A', GameResult.WIN),
      game(2026, 0, 'Paris', 'B', GameResult.WIN),
      game(2026, 0, 'Paris', 'B', GameResult.LOSS),
      game(2026, 0, 'Paris', 'C', GameResult.WIN),
      game(2026, 0, 'Paris', 'D', GameResult.DNF),
    ]);
    TestBed.inject(SettingsService).currentYear.set(2026);
    const fixture = TestBed.createComponent(YearRecap);
    fixture.detectChanges();

    const brackets = fixture.componentInstance.bracketPodiums();
    expect(brackets.find(bracket => bracket.value === '4')?.bestWinrate.map(deck => [deck.deck, deck.value]))
      .toEqual([['A', 100], ['B', 50]]);
    expect(brackets.find(bracket => bracket.value === '3')?.bestWinrate).toEqual([]);
    expect(fixture.componentInstance.bestWinrateDecks()).toEqual([]);
    const b4 = fixture.nativeElement.querySelector('section[aria-label="Bracket B4"]');
    expect(b4.textContent).toContain('Meilleur winrate');
    expect(b4.textContent).not.toContain('3 parties minimum');
  });
});
