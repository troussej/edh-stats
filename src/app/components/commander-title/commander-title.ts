import { Component, input } from '@angular/core';
import { ExternalLink } from '@primeicons/angular/external-link';
import { Commander } from 'app/models/game.model';
import { AvatarModule } from 'primeng/avatar';
import { TooltipModule } from 'primeng/tooltip';
import { Mana } from '../mana/mana';

import { TagModule, TagSeverity } from 'primeng/tag';
import { RouterLink } from "@angular/router";
import { OverlayBadgeModule } from 'primeng/overlaybadge';

@Component({
  selector: 'app-commander-title',
  imports: [AvatarModule, ExternalLink, TooltipModule, Mana, TagModule, RouterLink, OverlayBadgeModule],
  templateUrl: './commander-title.html',
  styleUrl: './commander-title.css',
  host: { '[class.compact]': "mode() === 'small'" },
})
export class CommanderTitle {


  public commander = input.required<Commander>();

  public readonly mode = input<'small' | 'big'>('big');
  public readonly avatarSize = input('big');

  get avatarCss(): string {
    let res;
    switch (this.avatarSize()) {
      case 'responsive':
        res = "w-8! h-8! sm:w-10! sm:h-10! md:w-12! md:h-12! lg:w-16! lg:h-16!";
        break;
      case 'xs':
        res = "h-8! w-8!";
        break;
      case 'small':
        res = "h-12! w-12!";
        break;
      case 'medium':
        res = "h-16! w-16!";
        break;
      case 'big':
      default:
        res = "h-22! w-22!";
        break;
    }
    return res;
  }

  public bracketSeverity(bracket: string): TagSeverity {
    switch (bracket) {
      case ('1'):
        return 'contrast';
      case ('2'):
        return 'success';
      case ('3'):
      case ('3+'):
        return 'info';
      case ('4'):
        return 'warn';
      case ('5'):
        return 'danger';
      default:
        return 'contrast';
    }
  }

}
