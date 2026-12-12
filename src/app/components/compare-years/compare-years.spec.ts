import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { Commander, Game, GameResult } from 'app/models/game.model';
import { SettingsService } from 'app/services/settings.service';
import { StatsService } from 'app/services/stats.service';
import { provideCharts, withDefaultRegisterables } from 'ng2-charts';

import { CompareYears } from './compare-years';

describe('CompareYears', () => {
  let component: CompareYears;
  let fixture: ComponentFixture<CompareYears>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [CompareYears],
    }).compileComponents();

    fixture = TestBed.createComponent(CompareYears);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});

describe('CompareYears monthly recap', () => {
    it('shows only the selected year and follows filters without changing the timeline mode', () => {
      const games = signal<Game[]>([
        { year: 2026, date: new Date(2026, 0, 1), lieu: 'Paris', deck: 'A', resultat: GameResult.WIN },
        { year: 2026, date: new Date(2026, 0, 2), lieu: 'Paris', deck: 'A', resultat: GameResult.DNF },
        { year: 2026, date: new Date(2026, 1, 1), lieu: 'Lyon', deck: 'A', resultat: GameResult.LOSS },
        { year: 2026, date: new Date(2026, 2, 1), lieu: 'Paris', deck: 'A', resultat: GameResult.DNF },
        { year: 2025, date: new Date(2025, 0, 1), lieu: 'Paris', deck: 'A', resultat: GameResult.WIN },
      ]);
      TestBed.configureTestingModule({
        imports: [CompareYears],
        providers: [
          provideCharts(withDefaultRegisterables()),
          {
            provide: StatsService,
            useValue: { games, commanders: signal({ A: new Commander('A', '2') }) },
          },
        ],
      });
      const fixture = TestBed.createComponent(CompareYears);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelectorAll('canvas').length).toBe(4);
      expect(fixture.componentInstance.gamesChartData().datasets).toHaveLength(2);
      expect(fixture.componentInstance.showYearLegend()).toBe(true);
      const currentYear = fixture.componentInstance.data()['2026'];
      expect(currentYear.slice(0, 3).map(month => month.games)).toEqual([2, 1, 1]);
      expect(currentYear.slice(0, 3).map(month => month.accumulatedGames)).toEqual([2, 3, 4]);
      expect(currentYear.slice(0, 3).map(month => month.winrate)).toEqual([100, 0, 0]);
      expect(currentYear.slice(0, 3).map(month => month.accumulatedWinrate)).toEqual([100, 50, 50]);

      fixture.componentRef.setInput('monthlyYear', 2026);
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelectorAll('canvas').length).toBe(1);
      expect(fixture.componentInstance.gamesChartData().datasets[0].label).toBe('2026');
      expect(fixture.componentInstance.showYearLegend()).toBe(false);
      expect(fixture.componentInstance.gamesChartData().datasets[0].data.slice(0, 2)).toEqual([2, 1]);
      expect(fixture.nativeElement.querySelector('canvas').getAttribute('aria-label')).toContain('Jan : 2');

      TestBed.inject(SettingsService).lieu.set(['Paris']);
      fixture.detectChanges();
      expect(fixture.componentInstance.gamesChartData().datasets[0].data[1]).toBeUndefined();

      fixture.componentRef.setInput('monthlyYear', 2025);
      fixture.detectChanges();
      expect(fixture.componentInstance.gamesChartData().datasets[0].label).toBe('2025');

      fixture.componentRef.setInput('monthlyYear', 2024);
      fixture.detectChanges();
      expect(fixture.componentInstance.gamesChartData().datasets).toEqual([]);
      expect(fixture.componentInstance.showYearLegend()).toBe(false);
      expect(fixture.nativeElement.querySelector('canvas').getAttribute('aria-label')).toContain('aucune donnée');
    });
});
