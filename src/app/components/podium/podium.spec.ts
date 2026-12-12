import { ComponentFixture, TestBed } from '@angular/core/testing';
import { signal } from '@angular/core';
import { provideRouter, Router } from '@angular/router';
import { Commander } from 'app/models/game.model';
import { StatsService } from 'app/services/stats.service';
import { Podium, PodiumData } from './podium';

describe('Podium', () => {
  let component: Podium;
  let fixture: ComponentFixture<Podium>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Podium],
      providers: [
        provideRouter([]),
        { provide: StatsService, useValue: { commanders: signal({
          'A / B': new Commander('A / B', '3', 'https://example.com/avatar.png', [], '', 2025, undefined, 'WU'),
          'No image': new Commander('No image', '2'),
        }) } },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(Podium);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('podiumData', []);
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('sets the podium size to its minimum and maximum', () => {
    fixture.componentRef.setInput('podiumData', [
      { deck: 'A', rank: 1, value: 10 },
      { deck: 'B', rank: 2, value: 8 },
      { deck: 'C', rank: 3, value: 6 },
    ]);

    component.setMaximumSize();
    expect(component.podiumSizeState()).toBe(3);

    component.setMinimumSize();
    expect(component.podiumSizeState()).toBe(1);
  });

  it('displays the deck and links to its commander details', () => {
    const deck = 'A / B';
    fixture.componentRef.setInput('podiumData', [new PodiumData(deck, 1, 10)]);
    fixture.detectChanges();

    const element = fixture.nativeElement as HTMLElement;
    const title = element.querySelector('app-commander-title');
    const link = [...element.querySelectorAll('a')].find(anchor => anchor.textContent?.trim() === deck);
    const router = TestBed.inject(Router);
    expect(title?.classList.contains('compact')).toBe(true);
    expect(link?.textContent?.trim()).toBe(deck);
    expect(link?.getAttribute('href')).toBe(router.serializeUrl(router.createUrlTree(['/commander', deck])));
    expect(title?.querySelector('p-avatar img')?.getAttribute('src')).toBe('https://example.com/avatar.png');
    expect(title?.querySelector('p-overlay-badge')?.textContent).toContain('3');
    expect(title?.querySelector('app-mana .ms-w')).not.toBeNull();
    const avatar = title?.querySelector('p-avatar');
    ['w-8!', 'h-8!', 'sm:w-10!', 'sm:h-10!', 'md:w-12!', 'md:h-12!', 'lg:w-16!', 'lg:h-16!']
      .forEach(className => expect(avatar?.classList.contains(className)).toBe(true));
  });

  it('keeps the deck link when no avatar is available', () => {
    fixture.componentRef.setInput('podiumData', [new PodiumData('No image', 1, 10)]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('a')?.textContent.trim()).toBe('No image');
    expect(fixture.nativeElement.querySelector('p-avatar')).toBeNull();
  });

  it('keeps the deck link when commander metadata is missing', () => {
    fixture.componentRef.setInput('podiumData', [new PodiumData('Unknown', 1, 10)]);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('a')?.textContent.trim()).toBe('Unknown');
    expect(fixture.nativeElement.querySelector('app-commander-title')).toBeNull();
  });

  it('keeps the displayed size within the available decks as data changes', () => {
    fixture.detectChanges();
    expect(component.podiumSizeState()).toBe(0);
    expect(component.canIncrease()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('Aucune donnée disponible.');

    fixture.componentRef.setInput('podiumData', [new PodiumData('A', 1, 67)]);
    fixture.componentRef.setInput('valueSuffix', ' %');
    fixture.detectChanges();
    expect(component.podiumSizeState()).toBe(1);
    expect(component.canIncrease()).toBe(false);
    expect(fixture.nativeElement.textContent).toContain('67 %');

    fixture.componentRef.setInput('podiumData', [
      new PodiumData('A', 1, 67),
      new PodiumData('B', 2, 50),
    ]);
    fixture.detectChanges();
    expect(component.podiumSizeState()).toBe(2);
    component.setMinimumSize();
    expect(component.canIncrease()).toBe(true);
    component.increaseSize();
    expect(component.podiumSizeState()).toBe(2);

    fixture.componentRef.setInput('podiumData', []);
    fixture.detectChanges();
    expect(component.podiumSizeState()).toBe(0);
    expect(component.canDecrease()).toBe(false);
    expect(component.canIncrease()).toBe(false);
  });

  it('ranks unrounded values even when the displayed values round equally', () => {
    fixture.componentRef.setInput('podiumData', [
      new PodiumData('A', 1, 66.8),
      new PodiumData('B', 2, 66.6),
      new PodiumData('C', 3, 60),
      new PodiumData('D', 4, 50),
    ]);
    fixture.componentRef.setInput('roundValues', true);
    fixture.componentRef.setInput('valueSuffix', ' %');
    component.setMaximumSize();
    fixture.detectChanges();

    expect(component.preparedData().map(item => item.displayRank)).toEqual([1, 2, 3, 4]);
    expect(component.preparedData()[3].colorClasses).toContain('to-amber-600');
    expect(fixture.nativeElement.textContent.match(/67\s*%/g)).toHaveLength(2);
  });
});
