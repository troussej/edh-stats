import { DecimalPipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { Game, Stats } from 'app/models/game.model';
import { SettingsService } from 'app/services/settings.service';
import { StatsService } from 'app/services/stats.service';
import { DividerModule } from 'primeng/divider';
import { FieldsetModule } from 'primeng/fieldset';
import { DeckChanges } from '../deck-changes/deck-changes';
import { Podium, PodiumData } from '../podium/podium';

@Component({
  selector: 'app-year-recap',
  imports: [DecimalPipe, DividerModule, FieldsetModule, DeckChanges, Podium],
  templateUrl: './year-recap.html',
})
export class YearRecap {
  private readonly statsService = inject(StatsService);
  readonly settings = inject(SettingsService);

  private readonly matchingGames = computed(() => {
    const commanders = this.statsService.commanders();
    const matchesName = this.settings.filterCommandersByName();
    const matchesBracket = this.settings.filterCommandersByBracket();
    const matchesLieu = this.settings.filterByLieu();

    return this.statsService.games().filter(game => {
      const commander = commanders[game.deck];
      return commander && matchesName(commander) && matchesBracket(commander) && matchesLieu(game);
    });
  });

  readonly games = computed(() =>
    this.matchingGames().filter(game => game.year === this.settings.currentYear()),
  );

  readonly totals = computed(() => this.summarize(this.games()));

  readonly bracketTotals = computed(() => {
    const commanders = this.statsService.commanders();
    const games = this.games();
    return this.settings.brackets.map(bracket => ({
      ...bracket,
      ...this.summarize(games.filter(game => commanders[game.deck]?.bracket === bracket.value)),
    }));
  });

  private readonly deckStats = computed(() => {
    const groups = new Map<string, Game[]>();
    for (const game of this.games()) {
      const group = groups.get(game.deck) ?? [];
      group.push(game);
      groups.set(game.deck, group);
    }
    return [...groups.entries()].map(([deck, games]) => ({ deck, ...this.summarize(games) }));
  });

  readonly mostPlayedDecks = computed(() =>
    [...this.deckStats()]
      .sort((a, b) => b.games - a.games || (b.winrate ?? -1) - (a.winrate ?? -1) || a.deck.localeCompare(b.deck, 'fr'))
      .map((stats, index) => new PodiumData(stats.deck, index + 1, stats.games)),
  );

  private bestWinrateForMinimumGames(minimumGames: number): PodiumData[] {
    return this.deckStats()
      .filter((stats): stats is typeof stats & { winrate: number } => stats.games >= minimumGames && stats.winrate !== null)
      .sort((a, b) => b.winrate - a.winrate || b.games - a.games || a.deck.localeCompare(b.deck, 'fr'))
      .map((stats, index) => new PodiumData(stats.deck, index + 1, stats.winrate));
  }

  readonly bestWinrateDecks = computed(() => this.bestWinrateForMinimumGames(3));

  readonly bracketPodiums = computed(() => {
    const commanders = this.statsService.commanders();
    const forBracket = (decks: PodiumData[], bracket: string) =>
      decks
        .filter(deck => commanders[deck.deck]?.bracket === bracket)
        .map((deck, index) => new PodiumData(deck.deck, index + 1, deck.value));

    return this.settings.brackets.map(bracket => ({
      ...bracket,
      mostPlayed: forBracket(this.mostPlayedDecks(), bracket.value),
      bestWinrate: forBracket(bracket.value === '4' ? this.bestWinrateForMinimumGames(1) : this.bestWinrateDecks(), bracket.value),
    }));
  });

  readonly averageGamesPerMonth = computed(() => {
    const now = new Date();
    const year = this.settings.currentYear();
    const months = year < now.getFullYear() ? 12 : year === now.getFullYear() ? now.getMonth() + 1 : 0;
    return months > 0 ? this.games().length / months : null;
  });

  readonly previous = computed(() => {
    const year = this.settings.currentYear() - 1;
    if (!this.statsService.games().some(game => game.year === year)) {
      return null;
    }
    return this.summarize(this.matchingGames().filter(game => game.year === year));
  });

  readonly busiestMonths = computed(() => {
    const counts = new Map<number, number>();
    for (const game of this.games()) {
      const month = game.date.getMonth();
      if (!Number.isNaN(month)) {
        counts.set(month, (counts.get(month) ?? 0) + 1);
      }
    }
    const max = Math.max(0, ...counts.values());
    const format = new Intl.DateTimeFormat('fr-FR', { month: 'long' });
    return [...counts.entries()]
      .filter(([, count]) => count === max)
      .sort(([a], [b]) => a - b)
      .map(([month, count]) => ({ name: format.format(new Date(2020, month, 1)), count }));
  });

  readonly topLocations = computed(() => {
    const counts = new Map<string, number>();
    for (const game of this.games()) {
      const lieu = game.lieu.trim();
      if (lieu) {
        counts.set(lieu, (counts.get(lieu) ?? 0) + 1);
      }
    }
    const max = Math.max(0, ...counts.values());
    return [...counts.entries()]
      .filter(([, count]) => count === max)
      .sort(([a], [b]) => a.localeCompare(b, 'fr'))
      .map(([name, count]) => ({ name, count }));
  });

  private summarize(games: Game[]) {
    const stats = this.statsService.calcStats(new Stats(), games);
    const completed = stats.wins + stats.losses;
    return {
      games: stats.games,
      wins: stats.wins,
      losses: stats.losses,
      dnfs: stats.dnfs,
      winrate: completed ? stats.wins / completed * 100 : null,
    };
  }
}
