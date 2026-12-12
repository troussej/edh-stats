import { Component, computed, inject } from '@angular/core';
import { Commander } from 'app/models/game.model';
import { SettingsService } from 'app/services/settings.service';
import { StatsService } from 'app/services/stats.service';
import { DividerModule } from 'primeng/divider';
import { CommanderTitle } from '../commander-title/commander-title';

@Component({
  selector: 'app-deck-changes',
  imports: [CommanderTitle, DividerModule],
  templateUrl: './deck-changes.html',
})
export class DeckChanges {
  private readonly statsService = inject(StatsService);
  readonly settings = inject(SettingsService);

  private readonly matchingCommanders = computed(() => {
    const matchesBracket = this.settings.filterCommandersByBracket();
    const matchesName = this.settings.filterCommandersByName();

    return Object.values(this.statsService.commanders())
      .filter(commander => matchesBracket(commander) && matchesName(commander));
  });

  readonly createdDecks = computed(() => {
    const year = this.settings.currentYear();
    return this.matchingCommanders()
      .filter(commander => commander.debut === year)
      .sort((a, b) => a.commander.localeCompare(b.commander, 'fr'));
  });

  readonly deletedDecks = computed(() => {
    const year = this.settings.currentYear() - 1;
    return this.matchingCommanders()
      .filter(commander => commander.fin === year)
      .sort((a, b) => a.commander.localeCompare(b.commander, 'fr'));
  });
}
