import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { DecimalPipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import _ from 'lodash';
import { ConfigService } from 'app/services/config.service';
import { StatsService } from 'app/services/stats.service';
import { CommanderTitle } from '../commander-title/commander-title';

export class PodiumData {
  constructor(public deck: string, public rank: number, public value: number, public ratio?: number, public colorClasses?: string) {

  }

}

@Component({
  imports: [DecimalPipe, RouterLink, CommanderTitle],
  selector: 'app-podium',
  styleUrl: './podium.css',
  templateUrl: './podium.html',
})
export class Podium {
  public config = inject(ConfigService).config;
  readonly commanders = inject(StatsService).commanders;
  public title = input<string>();
  public valueSuffix = input('');
  public roundValues = input(false);
  public podiumData = input.required<PodiumData[]>();
  public podiumSize = input(this.config.podiumSize);
  private readonly availableCount = computed(() => this.podiumData().length);
  public podiumSizeState = linkedSignal(() => Math.min(Math.max(1, this.podiumSize()), this.availableCount()));

  public increaseSize() {
    this.podiumSizeState.update(size => Math.min(size + 1, this.podiumData().length));
  }

  public decreaseSize() {
    this.podiumSizeState.update(size => Math.max(size - 1, Math.min(1, this.availableCount())));
  }

  public setMinimumSize() {
    this.podiumSizeState.set(Math.min(1, this.availableCount()));
  }

  public setMaximumSize() {
    this.podiumSizeState.set(this.podiumData().length);
  }

  public canDecrease = computed(() => this.podiumSizeState() > 1);

  public canIncrease = computed(() => this.podiumSizeState() < this.availableCount());

  public preparedData = computed(() => {
    const filtered = _.take(this.podiumData(), this.podiumSizeState());
    const isSmallPodium = this.podiumSizeState() <= 3;
    const columnWidth = Math.round(100 / (this.podiumSizeState() * 1.5));

    const res = _.chain(filtered)
      .map((data, index) => {
        // Calculate rank accounting for ties
        let displayRank = 1;
        for (let i = 0; i < index; i++) {
          if (filtered[i].value !== filtered[index].value) {
            displayRank++;
          }
        }

        let colorClasses: string;
        if (displayRank === 1) {
          colorClasses = 'from-yellow-800 to-yellow-400';
        } else if (displayRank === 2) {
          colorClasses = 'from-gray-800 to-gray-400';
        } else {
          const bronzeColors = ['to-amber-500', 'to-amber-600', 'to-amber-700', 'to-amber-800', 'to-amber-900'];
          colorClasses = `from-amber-800 ${bronzeColors[Math.min(displayRank - 3, bronzeColors.length - 1)]}`;
        }

        // Calculate ratio based on rank position
        const ratio = (filtered.length - (displayRank - 1)) / filtered.length * 100 * 0.6;
        return {
          ...data,
          ratio,
          colorClasses,
          displayRank,
          columnWidth
        };
      })
      .value();
    if (res.length > 2 && isSmallPodium) {
      //invert positions 0 and 1
      const temp = res[0];
      res[0] = res[1];
      res[1] = temp;
    }
    return res;
  });


}
